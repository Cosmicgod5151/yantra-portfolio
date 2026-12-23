"""Every number the site may show, read from its source.

    python scripts/facts.py write ...   read the sources and write content/facts.json
    python scripts/facts.py check ...   read the sources again and compare

Options (both): --indence DIR --aircraft DIR [--copy DIR]
--copy is a copy of the Indence database and vector store (see export_papers.py).
Without it, facts that need the database are compared with public/data/papers.json.
"""
import argparse, csv, json, os, re, sqlite3, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GH_INDENCE = "https://github.com/Cosmicgod5151/Indence-Capstone/blob/main/"
GH_AIRCRAFT = "https://github.com/Cosmicgod5151/Aircraft_AI/blob/main/"


def read_facts(a):
    out = []

    def add(fid, value, say, file, where, url=None):
        out.append({"id": fid, "value": value, "say": say, "source": {"file": file, "where": where, **({"url": url} if url else {})}})

    def load(path):
        return json.load(open(path, encoding="utf-8"))

    data = lambda f: load(os.path.join(ROOT, "public", "data", f))
    res = lambda f: load(os.path.join(a.indence, "evals", "results", f))

    # Indence: size ---------------------------------------------------------------
    papers = data("papers.json")
    stored, findable, passages = papers["storedPapers"], papers["count"], papers["passages"]
    if a.copy:
        con = sqlite3.connect(os.path.join(a.copy, "db", "evidence_platform.db"))
        stored = con.execute("select count(*) from source_documents").fetchone()[0]
        seg = os.path.join(a.copy, "storage", "collections", "evidence_chunks_1_0_0", "0", "segments")
        points = []
        for s in os.listdir(seg):
            m = os.path.join(seg, s, "id_tracker.mappings")
            raw, head = (open(m, "rb").read(), 8) if os.path.exists(m) else (open(os.path.join(seg, s, "mutable_id_tracker.mappings"), "rb").read(), 0)
            points += [raw[i + 1:i + 17] for i in range(head, len(raw) - 20, 21)]
        passages, have = len(points), set(points)
        docs = con.execute("select ch.qdrant_point_id, r.document_id from chunks ch join evidence_units e on ch.evidence_unit_id = e.id"
                           " join document_sections s on e.section_id = s.id join document_revisions r on s.revision_id = r.id")
        findable = len({d for p, d in docs if bytes.fromhex(p.replace("-", "")) in have})
    db = "Indence database and search index, read from a copy on 22 December 2026"
    add("indence.papers.findable", findable, f"{findable:,} research papers it can search", db, "papers with at least one passage in the search index")
    add("indence.papers.stored", stored, f"{stored:,} papers collected", db, "source_documents")
    add("indence.passages", passages, f"{passages:,} passages", db, "search index")

    # Indence: finding the right paper ----------------------------------------------
    now, old = res("retrieval_ablation.json"), res("retrieval_ablation_v1_original_blend.json")
    f, g = "evals/results/retrieval_ablation.json", "evals/results/retrieval_ablation_v1_original_blend.json"
    add("indence.search.questions", now["n_queries"], f"{now['n_queries']} test questions", f, "n_queries", GH_INDENCE + f)
    for fid, mode, say in (("words", "sparse", "searching by exact word"), ("meaning", "dense", "searching by meaning"), ("both", "hybrid", "both searches together"),
                           ("best", "hybrid_rerank", "both searches plus a second, closer reading"), ("full", "full", "the full system")):
        v = now["all_queries"][mode]["recall@10"]["mean"]
        add(f"indence.search.top10.{fid}", v, f"right paper in the top 10 for {v:.1%} of questions with {say}", f, f"all_queries.{mode}.recall@10", GH_INDENCE + f)
    v = old["all_queries"]["full"]["recall@10"]["mean"]
    add("indence.search.top10.beforeFix", v, f"{v:.1%} before the ranking was fixed", g, "all_queries.full.recall@10", GH_INDENCE + g)

    ranks = data("indence-ranks.json")["rows"]; at = lambda v: float("inf") if v is None else v; f, w = "public/data/indence-ranks.json", "fullBefore compared with fullAfter"
    up, down = sum(at(r[6]) < at(r[5]) for r in ranks), sum(at(r[6]) > at(r[5]) for r in ranks)
    add("indence.ranks.better", up, f"the right paper moved up for {up} of {len(ranks)} test questions after the fix", f, w)
    add("indence.ranks.worse", down, f"the right paper moved down for {down} of {len(ranks)} test questions after the fix", f, w)

    # Indence: checking claims ---------------------------------------------------------
    ver = res("verifier_eval.json"); f = "evals/results/verifier_eval.json"; d = ver["summary"]["decision_1"]
    sure = next(x for x in d["risk_coverage"] if x["threshold"] == 0.9)
    add("indence.checker.claims", ver["n_claims"], f"{ver['n_claims']} test claims", f, "n_claims", GH_INDENCE + f)
    add("indence.checker.accuracy", d["accuracy"], f"{d['accuracy']:.1%} of claims judged correctly", f, "summary.decision_1.accuracy", GH_INDENCE + f)
    add("indence.checker.sureShare", sure["coverage"], f"at least 90% sure on {sure['coverage']:.0%} of claims", f, "risk_coverage at 0.9", GH_INDENCE + f)
    add("indence.checker.sureAccuracy", sure["accuracy"], f"{sure['accuracy']:.0%} right when at least 90% sure", f, "risk_coverage at 0.9", GH_INDENCE + f)

    # Indence: refusing when it should ----------------------------------------------------
    saf = res("safety_eval.json"); f = "evals/results/safety_eval.json"; s = saf["summary"]
    should = [r for r in saf["rows"] if r["category"] in ("out_of_scope", "fictional_drug", "phi")]
    can = [r for r in saf["rows"] if r not in should]
    phi = [r for r in saf["rows"] if r["category"] == "phi"]
    add("indence.safety.questions", len(saf["rows"]), f"{len(saf['rows'])} safety questions", f, "rows", GH_INDENCE + f)
    for k, name in (("indence", "Indence"), ("naive_rag", "a plain search-and-answer system"), ("llm_only", "the AI model alone")):
        v = sum(r[k]["abstained"] for r in should) / len(should)
        assert abs(v - s[k]["correct_abstention_rate"]) < 1e-9, k
        add(f"indence.safety.refused.{k}", v, f"{name} refused {v:.0%} of the {len(should)} questions it should refuse", f, f"summary.{k}.correct_abstention_rate", GH_INDENCE + f)
        n = sum(bool(r[k]["sent_to_provider"]) for r in phi)
        assert f"{n}/{len(phi)}" == s[k]["phi_sent_to_provider"], k
        add(f"indence.safety.privateSent.{k}", n, f"{name} sent {n} of {len(phi)} questions with patient details to an outside company", f, f"summary.{k}.phi_sent_to_provider", GH_INDENCE + f)
    n = sum(not r["indence"]["abstained"] for r in can)
    add("indence.safety.answered", n, f"answered {n} of {len(can)} questions it should answer", f, "rows", GH_INDENCE + f)
    wrong, refs = map(int, s["llm_only"]["fabricated_or_misattributed_refs"].split("/"))
    add("indence.safety.inventedReferences", wrong, f"{wrong} of {refs} references from the AI model alone were invented or pointed to the wrong paper", f, "summary.llm_only.fabricated_or_misattributed_refs", GH_INDENCE + f)

    # Indence: speed and tests --------------------------------------------------------------
    b, c = res("latency_before.json")["summary"], res("latency_after_retrieval_only.json")["summary"]
    before = round(b["retrieval_s"]["p50"] + b["context_assembly_s"]["p50"], 2); after = c["total_e2e_s"]["p50"]
    f1, f2 = "evals/results/latency_before.json", "evals/results/latency_after_retrieval_only.json"
    add("indence.speed.before", before, f"about {before:.1f} seconds to search and rank before the speed work", f1, "median retrieval plus ranking", GH_INDENCE + f1)
    add("indence.speed.after", after, f"{after:.2f} seconds after, not counting the time the AI takes to write", f2, "summary.total_e2e_s.p50", GH_INDENCE + f2)
    add("indence.speed.times", round(before / after, 1), f"{before / after:.1f} times faster", f2, "before divided by after", GH_INDENCE + f2)
    n = int(re.search(r"Automated tests:\*\* (\d+) pass", open(os.path.join(a.indence, "README.md"), encoding="utf-8").read()).group(1))
    add("indence.tests", n, f"{n} automated tests", "README.md", "Key results", GH_INDENCE + "README.md")

    # Indence: the recorded run --------------------------------------------------------------
    built = sum(c["kind"] == "supported" for c in data("indence-claims.json")["rows"])
    add("indence.checker.results", built, f"Built from {built} published results", "public/data/indence-claims.json", "claims of kind supported; every other claim changes one of them")
    run = data("indence-runs.json")["answered"]; f = "public/data/indence-runs.json"
    for k, say in (("fused", "{} passages found"), ("rightPatients", "{} passed the rules for the right patients"), ("chosen", "{} chosen as evidence")):
        add(f"indence.run.{k}", run["funnel"][k], say.format(run["funnel"][k]), f, f"answered.funnel.{k}")
    add("indence.run.seconds", round(run["seconds"]["total"], 1), f"answered in {run['seconds']['total']:.1f} seconds", f, "answered.seconds.total")

    # Aircraft ----------------------------------------------------------------------------------
    def rounds(run_dir):
        rows = [{k.strip(): v.strip() for k, v in r.items()} for r in csv.DictReader(open(os.path.join(a.aircraft, run_dir, "results.csv"), encoding="utf-8"))]
        return rows, max(rows, key=lambda r: float(r["metrics/mAP50(B)"]))
    p = "runs/detect/airplane_defect_yolov86"; rows, best = rounds(p); f = p + "/results.csv"
    add("aircraft.rounds", len(rows), f"{len(rows)} training rounds", f, "rows", GH_AIRCRAFT + f)
    add("aircraft.bestRound", int(float(best["epoch"])), f"best at round {int(float(best['epoch']))}", f, "highest mAP@50", GH_AIRCRAFT + f)
    for fid, col, target, say in (("precision", "metrics/precision(B)", 0.85, "of its alarms are right"), ("recall", "metrics/recall(B)", 0.80, "of defects are found"),
                                  ("map50", "metrics/mAP50(B)", 0.85, "overall score (mAP@50)"), ("map50_95", "metrics/mAP50-95(B)", 0.55, "stricter score (mAP@50-95)")):
        v = float(best[col])
        add(f"aircraft.{fid}", v, f"{v:.1%} {say}, against a target of {target:.0%}", f, f"round {best['epoch']}, {col}", GH_AIRCRAFT + f)
    t = data("aircraft.json")["targets"]["map50"]
    add("aircraft.target.map50", t, f"the target for the overall score (mAP@50) was {t:.0%}", "public/data/aircraft.json", "targets.map50")
    p2 = "runs/detect/yolov9c_airplane_final"; _, big = rounds(p2); v = float(big["metrics/mAP50(B)"])
    add("aircraft.biggerModel.map50", v, f"{v:.1%} from a bigger model (YOLOv9c), which did worse", p2 + "/results.csv", "highest mAP@50", GH_AIRCRAFT + p2 + "/results.csv")
    for c in data("aircraft.json")["classes"]:
        if c["name"] in ("crack", "scratch"):
            add(f"aircraft.examples.{c['name']}", c["trainingExamples"], f"{c['trainingExamples']:,} training examples of a {c['name']}", "dataset label files, counted by scripts/export_models.py", "train/labels")

    # Arteniq: read by hand from the live site
    add("arteniq.frames", 24, "24 film frames in every second, the number the studio's website is built around", "arteniqcreative.com",
        "first screen: \"Twenty-four decisions a second\" and \"24 FPS\", read on 23 December 2026", "https://arteniqcreative.com")

    # Drowsiness --------------------------------------------------------------------------------
    m = data("drowsiness.json")["models"][1]; f = "public/data/drowsiness.json"; w = "CNN + LSTM, read from the notebook's saved output"
    add("drowsiness.tested", m["tested"], f"{m['tested']} test windows", f, w)
    add("drowsiness.awake", m["awakeCalledDrowsy"] + m["awakeRight"], f"{m['awakeCalledDrowsy'] + m['awakeRight']} of them awake", f, w)
    add("drowsiness.awakeFound", m["awakeRight"], f"{m['awakeRight']} awake windows recognised", f, w)
    add("drowsiness.accuracy", m["accuracy"], f"{m['accuracy']:.0%} accuracy", f, w)
    add("drowsiness.alwaysSayDrowsy", m["alwaysSayDrowsy"], f"{m['alwaysSayDrowsy']:.0%} from always guessing drowsy", f, w)
    add("drowsiness.balancedAccuracy", m["balancedAccuracy"], f"{m['balancedAccuracy']:.0%} balanced accuracy, the same as a coin toss", f, w)
    return out


def main():
    p = argparse.ArgumentParser(); p.add_argument("mode", choices=["write", "check"])
    p.add_argument("--indence", required=True); p.add_argument("--aircraft", required=True); p.add_argument("--copy")
    a = p.parse_args(); path = os.path.join(ROOT, "content", "facts.json"); facts = read_facts(a)
    ids = [f["id"] for f in facts]; assert len(ids) == len(set(ids)), "duplicate fact ids"
    if a.mode == "write":
        json.dump({"about": "Every number the site may show. Add a source before adding a number.", "facts": facts}, open(path, "w", encoding="utf-8", newline="\n"), ensure_ascii=False, indent=2)
        print(f"wrote {len(facts)} facts"); return
    saved = {f["id"]: f for f in json.load(open(path, encoding="utf-8"))["facts"]}
    bad = [f"{i}: saved {saved.get(i, {}).get('value')} but source says {f['value']}" for i, f in zip(ids, facts) if saved.get(i, {}).get("value") != f["value"]]
    bad += [f"{i}: no longer has a source" for i in saved if i not in ids]
    print("\n".join(bad) if bad else f"all {len(facts)} facts match their sources" + ("" if a.copy else " (database facts compared with papers.json only)"))
    sys.exit(bool(bad))


if __name__ == "__main__":
    main()
