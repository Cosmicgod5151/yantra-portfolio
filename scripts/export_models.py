"""Export the aircraft training history and the drowsiness test results.

    python scripts/export_models.py --aircraft DIR --dataset DIR --drowsiness ZIP --out public/data
"""
import argparse, csv, json, os, re, zipfile
from collections import Counter
from concurrent.futures import ThreadPoolExecutor

RUN = "runs/detect/airplane_defect_yolov86"
BIGGER = "runs/detect/yolov9c_airplane_final"
TARGETS = {"precision": 0.85, "recall": 0.80, "map50": 0.85, "map50_95": 0.55}      # from the resume
# Read by eye from confusion_matrix.png (rows: predicted, columns: true, last = background).
CONFUSION = [[398, 0, 1, 1, 0, 232], [0, 358, 0, 0, 0, 214], [0, 0, 41, 0, 0, 8], [0, 1, 0, 22, 0, 14], [1, 0, 0, 1, 9, 2], [208, 195, 12, 10, 7, 0]]


def epochs(path):
    out = []
    for r in csv.DictReader(open(path, encoding="utf-8")):
        r = {k.strip(): v.strip() for k, v in r.items()}
        out.append({"round": int(float(r["epoch"])), "precision": float(r["metrics/precision(B)"]), "recall": float(r["metrics/recall(B)"]),
                    "map50": float(r["metrics/mAP50(B)"]), "map50_95": float(r["metrics/mAP50-95(B)"]), "boxLoss": float(r["val/box_loss"]), "classLoss": float(r["val/cls_loss"])})
    return out


def count_labels(folder):
    def one(f):
        with open(f, encoding="utf-8") as h:
            return [int(line.split()[0]) for line in h if line.strip()]
    files = [e.path for e in os.scandir(folder) if e.name.endswith(".txt")]
    c = Counter()
    with ThreadPoolExecutor(16) as pool:
        for ids in pool.map(one, files, chunksize=64):
            c.update(ids)
    return len(files), c


def main(a):
    run, big = epochs(os.path.join(a.aircraft, RUN, "results.csv")), epochs(os.path.join(a.aircraft, BIGGER, "results.csv"))
    best, best_big = max(run, key=lambda r: r["map50"]), max(big, key=lambda r: r["map50"])
    names = ["crack", "dent", "missing rivet head", "paint off", "scratch"]
    images, c = count_labels(os.path.join(a.dataset, "train", "labels"))
    found = [CONFUSION[i][i] / sum(row[i] for row in CONFUSION) for i in range(5)]
    json.dump({"about": "Real training history of the aircraft defect detector (YOLOv8n, 50 rounds).", "rounds": run, "best": best, "targets": TARGETS,
               "biggerModel": {"name": "YOLOv9c", "best": best_big, "rounds": len(big)},
               "classes": [{"name": n, "trainingExamples": c[i], "foundShare": round(found[i], 3)} for i, n in enumerate(names)],
               "trainingImages": images, "confusion": {"order": names + ["background"], "rowsArePredictions": CONFUSION},
               "dataset": {"name": "Innovation Hangar v2", "url": "https://universe.roboflow.com/innovation-hangar/innovation-hangar-v2", "licence": "CC BY 4.0"}},
              open(os.path.join(a.out, "aircraft.json"), "w", encoding="utf-8"), indent=1)
    print(f"aircraft: best round {best['round']} of {len(run)}: {best} | YOLOv9c best {best_big['map50']:.3f} | labels {dict(sorted(c.items()))} in {images} images | found {[round(f, 2) for f in found]}")

    z = zipfile.ZipFile(a.drowsiness)
    nb = json.loads(z.read(next(n for n in z.namelist() if n.endswith(".ipynb"))).decode("utf-8"))
    models = []
    for cell in nb["cells"]:
        text = "".join("".join(o.get("text", [])) for o in cell.get("outputs", []))
        m = re.search(r"Confusion Matrix:\s*\[\[\s*(\d+)\s+(\d+)\]\s*\[\s*(\d+)\s+(\d+)\]\]", text)
        if not m:
            continue
        aa, ad, da, dd = map(int, m.groups())
        n = aa + ad + da + dd
        models.append({"name": "CNN + LSTM" if "LSTM(" in "".join(cell["source"]) else "CNN", "awakeRight": aa, "awakeCalledDrowsy": ad, "drowsyCalledAwake": da, "drowsyRight": dd,
                       "tested": n, "accuracy": round((aa + dd) / n, 4), "alwaysSayDrowsy": round((da + dd) / n, 4), "balancedAccuracy": round((aa / (aa + ad) + dd / (da + dd)) / 2, 4),
                       "windows": int(re.search(r"(?:Loaded|Total windows:)\s*(\d+)", text).group(1))})
    random_demo = any("random.random()" in "".join(c["source"]) for c in nb["cells"])
    json.dump({"about": "What the drowsiness notebook really shows. Labels came from sleep stages (asleep or awake), not from driving.", "windowSeconds": 30, "models": models, "demoUsedRandomNumbers": random_demo},
              open(os.path.join(a.out, "drowsiness.json"), "w", encoding="utf-8"), indent=1)
    print("drowsiness:", models, "| random demo:", random_demo)


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    for k in ("aircraft", "dataset", "drowsiness"): p.add_argument("--" + k, required=True)
    p.add_argument("--out", default="public/data"); main(p.parse_args())
