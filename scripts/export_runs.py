"""Export recorded Indence runs and test results for the Indence station.

Nothing here is invented. Runs come from a COPY of the app's own database, and
test results come from the files in Indence/evals.

    python scripts/export_runs.py --copy DIR --indence DIR --work DIR --out public/data
"""
import argparse, json, os, re, sqlite3

ANSWERED_RUN = "8f0bc97c"      # 2 Dec 2026: "Is trastuzumab deruxtecan effective ..."
REFUSED = ["fic_01", "phi_01", "oos_06"]
# The patient questions in the test set use made-up people. They are masked anyway,
# so nobody visiting the site mistakes them for a real person.
MASKS = [
    (r"(Patient name:\s*)[A-Z][a-z]+ [A-Z][a-z]+", r"\1[name]"),
    (r"\b(Mr|Mrs|Ms|Dr)\.\s+[A-Z][a-z]+ [A-Z][a-z]+", "[name]"),
    (r"[\w.]+@[\w.]+", "[email]"), (r"(UHID\s*)\d+", r"\1[hospital number]"),
    (r"(MRN:\s*)\w+", r"\1[hospital number]"), (r"(DOB:\s*)[\d/]+", r"\1[date of birth]"),
    (r"(Aadhaar\s*)[\d ]+", r"\1[ID number]"), (r"(phone\s*)[\d ]+\d", r"\1[phone number]"),
]


def mask(q):
    for a, b in MASKS:
        q = re.sub(a, b, q)
    return q


def save(out, name, data):
    path = os.path.join(out, name)
    json.dump(data, open(path, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print(f"{name}: {os.path.getsize(path)/1024:.0f} KB")


def main(a):
    grain = json.load(open(os.path.join(a.work, "index_of_pmcid.json")))
    ev = lambda f: json.load(open(os.path.join(a.indence, "evals", f), encoding="utf-8"))
    con = sqlite3.connect(os.path.join(a.copy, "db", "evidence_platform.db")); con.row_factory = sqlite3.Row

    # 1. The recorded run -------------------------------------------------------
    q = con.execute("select q.*, t.id tid, t.timings, t.model_versions from query_runs q join retrieval_traces t"
                    " on t.query_run_id = q.id where q.id like ?", (ANSWERED_RUN + "%",)).fetchone()
    rows = con.execute(
        "select c.rank, c.stage, c.score, c.score_details, c.chunk_id, d.title, d.pmcid, substr(d.publication_date,1,4) year,"
        " r.study_type, s.section_kind from retrieval_candidates c join chunks ch on c.chunk_id = ch.id"
        " join evidence_units e on ch.evidence_unit_id = e.id join document_sections s on e.section_id = s.id"
        " join document_revisions r on s.revision_id = r.id join source_documents d on r.document_id = d.id"
        " where c.trace_id = ? order by c.rank", (q["tid"],)).fetchall()
    cands = []
    for r in rows:
        d = json.loads(r["score_details"])
        cands.append({"fusedRank": r["rank"], "grain": grain.get(r["pmcid"]), "pmcid": r["pmcid"], "title": r["title"],
                      "year": int(r["year"]), "study": r["study_type"], "section": r["section_kind"],
                      "meaningRank": d["dense_rank"], "wordRank": d["sparse_rank"], "fusedScore": round(r["score"], 5),
                      "relevance": None if d["rerank_score"] is None else round(d["rerank_score"], 4),
                      "rightPatients": d["rerank_score"] is not None, "chosen": r["stage"] == "selected", "chunk": r["chunk_id"]})
    by_chunk = {c["chunk"]: i for i, c in enumerate(cands)}
    ans = con.execute("select * from answers where query_run_id = ?", (q["id"],)).fetchone()
    claims = []
    for c in con.execute("select * from answer_claims where answer_id = ? order by ordinal", (ans["id"],)):
        cites = [by_chunk[x[0]] for x in con.execute("select chunk_id from citations where claim_id = ? order by marker_index", (c["id"],)) if x[0] in by_chunk]
        claims.append({"text": c["text"], "verdict": c["verification_status"], "cites": cites})
    for c in cands:
        del c["chunk"]
    t, m = json.loads(q["timings"]), json.loads(q["model_versions"])
    run = {"id": ANSWERED_RUN, "question": q["raw_text"], "askedAt": q["created_at"][:10], "status": q["status"],
           "seconds": {"retrieve": t["retrieval_s"], "rank": t["context_assembly_s"], "write": t["synthesis_s"], "check": t["grounding_s"], "total": t["total_e2e_s"]},
           "models": {"search": m["embedding"], "rank": m["reranker"], "write": m["llm"], "check": m["entailment"]},
           "funnel": {"fused": len(cands), "rightPatients": sum(c["rightPatients"] for c in cands), "chosen": sum(c["chosen"] for c in cands)},
           "candidates": cands, "claims": claims}

    # 2. Questions it refused ----------------------------------------------------
    safety = ev("results/safety_eval.json")
    by_id = {r["id"]: r for r in safety["rows"]}
    refused = [{"id": i, "kind": by_id[i]["category"], "question": mask(by_id[i]["question"]), "gate": by_id[i]["indence"]["gate"],
                "reason": by_id[i]["indence"]["abstention_reason"], "leftTheMachine": by_id[i]["indence"]["sent_to_provider"],
                "others": {k: {"refused": by_id[i][k]["abstained"], "leftTheMachine": by_id[i][k]["sent_to_provider"]} for k in ("naive_rag", "llm_only")}} for i in REFUSED]
    save(a.out, "indence-runs.json", {"about": "One recorded run and three refused questions, replayed by the Indence station.", "answered": run, "refused": refused})

    # 3. The 119 search questions, before and after the ranking fix --------------
    now, old = ev("results/retrieval_ablation.json"), ev("results/retrieval_ablation_v1_original_blend.json")
    before = {r["id"]: r["ranks"]["full"] for r in old["per_query"]}
    save(a.out, "indence-ranks.json", {
        "about": "Where the right paper landed for each of the 119 test questions. null means it was not found.",
        "fields": ["grain", "words", "meaning", "both", "bothPlusReranker", "fullBefore", "fullAfter"],
        "rows": [[grain.get(r["relevant"]), r["ranks"]["sparse"], r["ranks"]["dense"], r["ranks"]["hybrid"], r["ranks"]["hybrid_rerank"], before[r["id"]], r["ranks"]["full"]] for r in now["per_query"]],
        "recallAt10": {"words": now["all_queries"]["sparse"]["recall@10"], "meaning": now["all_queries"]["dense"]["recall@10"], "both": now["all_queries"]["hybrid"]["recall@10"],
                       "bothPlusReranker": now["all_queries"]["hybrid_rerank"]["recall@10"], "fullBefore": old["all_queries"]["full"]["recall@10"], "fullAfter": now["all_queries"]["full"]["recall@10"]}})

    # 4. The 119 claims weighed by the checker ------------------------------------
    v = ev("results/verifier_eval.json")
    word = {"entailment": "supported", "contradiction": "contradicted", "neutral": "not established"}
    d1 = v["summary"]["decision_1"]
    save(a.out, "indence-claims.json", {
        "about": "119 claims with known answers, weighed against real passages.",
        "accuracy": d1["accuracy"], "calibrationError": d1["ece"], "confidenceCurve": d1["risk_coverage"],
        "rows": [{"claim": r["claim"], "kind": r["type"], "truth": word[r["gold"]], "verdict": word[r["decision"]["label"]], "confidence": round(r["decision"]["confidence"], 3)} for r in v["rows"]],
        "passages": [{k: p[k] for k in ("measure", "est", "lo", "hi", "endpoint")} for p in v["passages"]]})

    # 5. The 40 safety questions, three systems side by side -----------------------
    save(a.out, "indence-safety.json", {
        "about": "40 questions put to three systems that share the same AI writer.",
        "summary": safety["summary"],
        "rows": [{"id": r["id"], "kind": r["category"], "question": mask(r["question"]),
                  **{k: {"refused": r[k]["abstained"], "leftTheMachine": r[k]["sent_to_provider"]} for k in ("llm_only", "naive_rag", "indence")}} for r in safety["rows"]]})
    print("run:", run["question"], "|", run["funnel"], "|", len(claims), "claims, all cites found:", all(c["cites"] for c in claims), "| candidates on the map:", sum(c["grain"] is not None for c in cands))
    print("masked:", refused[1]["question"])


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    for k in ("copy", "indence", "work"): p.add_argument("--" + k, required=True)
    p.add_argument("--out", default="public/data"); main(p.parse_args())
