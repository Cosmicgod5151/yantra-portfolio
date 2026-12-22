"""Turn Indence's stored vectors into the star map used across the site.

Every grain on the site is one real paper that Indence can find. Its position comes
from the paper's own passage vectors, weighted towards the introduction and conclusion
(what the paper is about) and away from tables and methods (how it was written up).

Works on a COPY of the Indence data (never the original):
    <copy>/db/evidence_platform.db
    <copy>/storage/collections/evidence_chunks_1_0_0/...

    python scripts/export_papers.py vectors --copy DIR --work DIR
    python scripts/export_papers.py layout  --work DIR --dims 2
    python scripts/export_papers.py layout  --work DIR --dims 3
    python scripts/export_papers.py write   --copy DIR --work DIR --out public/data

Run it with a Python that has numpy, scipy and scikit-learn.
"""
import argparse, json, os, re, sqlite3, time, uuid
from collections import Counter

import numpy as np

SEED = 20261222          # fixed, so the same paper is always the same grain
DIM = 1024
SHARD = 1000             # titles per file, loaded only when someone points at a star

TOPICS = [  # (id, plain name, words that mark it in the title or index terms)
    ("breast", "Breast", ["breast"]),
    ("lung", "Lung", ["lung", "nsclc", "sclc", "pulmonary nodule"]),
    ("bowel", "Bowel", ["colorectal", "colon", "rectal", "rectum"]),
    ("prostate", "Prostate", ["prostat"]),
    ("liver", "Liver and bile duct", ["hepatocellular", "liver", "hepatic", "cholangio", "biliary"]),
    ("stomach", "Stomach and gullet", ["gastric", "stomach", "esophag", "oesophag", "gastroesophageal"]),
    ("pancreas", "Pancreas", ["pancrea"]),
    ("gynae", "Ovary, womb and cervix", ["ovarian", "ovary", "cervical cancer", "cervical neoplasm", "endometri", "gynecolog", "gynaecolog", "uterine"]),
    ("blood", "Blood", ["leukemia", "leukaemia", "lymphoma", "myeloma", "hematolog", "haematolog", "myelodysplas"]),
    ("headneck", "Head and neck", ["head and neck", "oropharyn", "nasopharyn", "laryn", "oral cancer", "mouth neoplasm", "thyroid"]),
    ("skin", "Skin", ["melanoma", "skin neoplasm", "skin cancer", "basal cell", "keratinocyte"]),
    ("urinary", "Kidney and bladder", ["renal cell", "kidney", "bladder", "urothelial"]),
    ("brain", "Brain", ["glioma", "glioblastoma", "brain neoplasm", "brain metasta", "brain tumor", "brain tumour", "mening"]),
    ("other", "Other", []),
]
WEIGHT = {"introduction": 1.0, "conclusion": 1.5, "discussion": 0.6, "results": 0.25, "methods": 0.08, "table": 0.02}
STUDY = ["rct", "meta_analysis", "systematic_review", "guideline", "other"]


def segments(copy):
    base = os.path.join(copy, "storage", "collections", "evidence_chunks_1_0_0", "0", "segments")
    rec = np.dtype([("t", "u1"), ("u", "V16"), ("i", "<u4")])
    for name in sorted(os.listdir(base)):
        d = os.path.join(base, name)
        m = os.path.join(d, "id_tracker.mappings")
        if os.path.exists(m):                                   # sealed segment
            raw = open(m, "rb").read()
            n = int.from_bytes(raw[:8], "little")
            ids = np.frombuffer(raw[8:8 + n * 21], dtype=rec)
            vec = np.memmap(os.path.join(d, "vector_storage-dense", "matrix.dat"), dtype="<f4", mode="r", offset=4, shape=(n, DIM))
        else:                                                   # still-open segment
            raw = open(os.path.join(d, "mutable_id_tracker.mappings"), "rb").read()
            n = len(raw) // 21
            ids = np.frombuffer(raw, dtype=rec)
            vec = np.memmap(os.path.join(d, "vector_storage-dense", "vectors", "chunk_0.mmap"), dtype="<f4", mode="r", shape=(n, DIM))
        yield name, ids, vec


def stage_vectors(a):
    from scipy.sparse import csr_matrix
    from sklearn.decomposition import PCA
    from sklearn.neighbors import NearestNeighbors
    t0 = time.time()
    con = sqlite3.connect(os.path.join(a.copy, "db", "evidence_platform.db"))
    info, docs = {}, {}
    for point, doc, kind in con.execute(
        "select ch.qdrant_point_id, r.document_id, s.section_kind from chunks ch"
        " join evidence_units e on ch.evidence_unit_id = e.id"
        " join document_sections s on e.section_id = s.id"
        " join document_revisions r on s.revision_id = r.id"):
        info[uuid.UUID(point).bytes] = (docs.setdefault(doc, len(docs)), WEIGHT.get(kind, 0.3))
    n = len(docs)
    print(f"{len(info):,} passages belong to {n:,} papers ({time.time()-t0:.0f}s)")
    plain, about = np.zeros((n, DIM), np.float32), np.zeros((n, DIM), np.float32)
    count, seen = np.zeros(n, np.int64), 0
    for _, ids, vec in segments(a.copy):
        pairs = [info[bytes(u)] for u in ids["u"]]                # a vector without a passage would stop here
        rows, w = np.array([p[0] for p in pairs]), np.array([p[1] for p in pairs], np.float32)
        x = np.asarray(vec); at = (rows, ids["i"])
        plain += csr_matrix((np.ones_like(w), at), shape=(n, len(x))) @ x
        about += csr_matrix((w, at), shape=(n, len(x))) @ x
        count += np.bincount(rows, minlength=n); seen += len(rows)
    keep = count > 0
    names = np.array(list(docs))[keep]
    text = {r[0]: topic_of(r[1] or "", r[2] or "") for r in con.execute("select id, title, mesh_terms from source_documents")}
    topic = np.array([text[i] for i in names]); known = topic != "other"

    def prepare(m):
        m = m[keep] / np.linalg.norm(m[keep], axis=1, keepdims=True)
        m -= m.mean(axis=0)                                       # drop what every paper shares
        m /= np.linalg.norm(m, axis=1, keepdims=True)
        y = PCA(50, random_state=SEED).fit_transform(m).astype(np.float32)
        near = NearestNeighbors(n_neighbors=11, n_jobs=6).fit(y).kneighbors(y[known], return_distance=False)[:, 1:]
        return y, float((topic[near] == topic[known][:, None]).mean())

    (y0, s0), (y1, s1) = prepare(plain), prepare(about)
    print(f"{seen:,} vectors, {keep.sum():,} papers. Nearest papers about the same cancer: all passages {s0:.0%}, weighted {s1:.0%} ({time.time()-t0:.0f}s)")
    np.savez(os.path.join(a.work, "papers.npz"), ids=names, count=count[keep], pca=y1 if s1 >= s0 else y0)


def stage_layout(a):
    from sklearn.manifold import TSNE
    t0 = time.time()
    x = np.load(os.path.join(a.work, "papers.npz"))["pca"]
    y = TSNE(a.dims, perplexity=35, init="pca", learning_rate="auto", max_iter=a.iters, random_state=SEED, n_jobs=6).fit_transform(x)
    np.save(os.path.join(a.work, f"layout{a.dims}.npy"), y.astype(np.float32))
    print(f"{a.dims}D layout of {len(y):,} papers in {time.time()-t0:.0f}s")


def topic_of(title, terms):
    title, terms = title.lower(), terms.lower()
    best, score = "other", 0
    for tid, _, words in TOPICS:
        s = sum(3 * (w in title) + min(terms.count(w), 3) for w in words)
        if s > score:
            best, score = tid, s
    return best


def unit(y):
    """Centre and scale to -1..1, easing the far outliers in so they never line up at an edge."""
    y = y - np.median(y, axis=0)
    r = np.linalg.norm(y, axis=1, keepdims=True)
    r1 = r / np.percentile(r, 97)
    eased = np.where(r1 <= 1, r1, 1 + 0.2 * np.tanh((r1 - 1) / 0.2))
    return y / np.maximum(r, 1e-9) * eased / 1.2


def stage_write(a):
    z = np.load(os.path.join(a.work, "papers.npz"))
    cloud, sky = (unit(np.load(os.path.join(a.work, f"layout{d}.npy"))) for d in (3, 2))
    con = sqlite3.connect(os.path.join(a.copy, "db", "evidence_platform.db"))
    meta = {r[0]: r[1:] for r in con.execute(
        "select d.id, d.title, d.pmcid, d.publication_date, d.mesh_terms, r.study_type"
        " from source_documents d join document_revisions r on r.document_id = d.id")}
    order = np.random.default_rng(SEED).permutation(len(z["ids"]))   # any first N papers is a fair sample
    tid = {t[0]: i for i, t in enumerate(TOPICS)}
    year, topic, study, titles = [], [], [], []
    for i in order:
        title, pmcid, date, terms, st = meta[str(z["ids"][i])]
        title = re.sub(r"<[^>]+>|\s+", " ", title or "").strip()
        title = re.sub(r"\s{2,}", " ", title)
        year.append(int((date or "0")[:4] or 0)); topic.append(tid[topic_of(title, terms or "")])
        study.append(STUDY.index(st) if st in STUDY else STUDY.index("other")); titles.append([title, pmcid])
    n = len(order)
    parts = [("cloud", (cloud[order] * 32767).astype("<i2")), ("sky", (sky[order] * 32767).astype("<i2")),
             ("year", np.array(year, "<u2")), ("topic", np.array(topic, "u1")), ("study", np.array(study, "u1"))]
    layout, off, blob = {}, 0, b""
    for name, arr in parts:
        b = arr.tobytes()
        layout[name] = {"offset": off, "type": str(arr.dtype), "perPaper": 1 if arr.ndim == 1 else arr.shape[1]}
        off += len(b); blob += b
    os.makedirs(os.path.join(a.out, "titles"), exist_ok=True)
    open(os.path.join(a.out, "papers.bin"), "wb").write(blob)
    for s in range(0, n, SHARD):
        json.dump(titles[s:s + SHARD], open(os.path.join(a.out, "titles", f"{s // SHARD:02d}.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    c = Counter(topic)
    json.dump({
        "about": "One grain per paper that Indence can search. Position comes from the paper's own passage vectors, weighted to its introduction and conclusion, laid out with t-SNE.",
        "count": n, "passages": int(z["count"].sum()), "storedPapers": len(meta), "seed": SEED,
        "layout": layout, "scale": 32767,
        "topics": [{"id": t[0], "name": t[1], "count": c[i]} for i, t in enumerate(TOPICS)],
        "studyTypes": STUDY, "titlesPerFile": SHARD, "paperUrl": "https://pmc.ncbi.nlm.nih.gov/articles/{pmcid}/",
    }, open(os.path.join(a.out, "papers.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    json.dump({t[1]: i for i, t in enumerate(titles)}, open(os.path.join(a.work, "index_of_pmcid.json"), "w"))
    print(f"{n:,} grains, {len(blob)/1024:.0f} KB, {-(-n // SHARD)} title files; topics: " + ", ".join(f"{TOPICS[i][1]} {k}" for i, k in c.most_common()))


if __name__ == "__main__":
    p = argparse.ArgumentParser(); p.add_argument("stage", choices=["vectors", "layout", "write"])
    p.add_argument("--copy"); p.add_argument("--work", required=True); p.add_argument("--out", default="public/data")
    p.add_argument("--dims", type=int, default=2); p.add_argument("--iters", type=int, default=600)
    a = p.parse_args()
    {"vectors": stage_vectors, "layout": stage_layout, "write": stage_write}[a.stage](a)
