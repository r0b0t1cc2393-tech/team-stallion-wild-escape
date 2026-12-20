"""
Wild Escape - Critical Habitat Detector
Team Stallion | Himalayan White House Pre-Hackathon | AI for Climate Change

Trains a decision-tree classifier (pure Python, no dependencies) that
predicts habitat status: SAFE / WARNING / CRITICAL.

Training data: data/habitat_scenarios.csv
  Rows are species x Nepal habitat x climate-scenario combinations built
  from the curated public habitat/species profiles in data/.
  This is a hackathon prototype dataset - see docs/DATA_SOURCES.md for
  sources, limits, and the production upgrade path (GBIF occurrences +
  WorldClim climate layers + Protected Planet boundaries).

Run:  python3 model/train_model.py
"""
import csv, json, math, os, random
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FEATURES = ["temp_rise_c", "rainfall_change_pct", "forest_loss_pct",
            "fire_risk", "flood_risk", "encroachment",
            "temp_stress", "rain_stress", "forest_stress", "water_stress",
            "elevation_stress"]

def load_csv(name):
    with open(os.path.join(ROOT, "data", name), newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))

def clamp(v, lo=0.0, hi=1.0):
    return max(lo, min(hi, v))

def stress_features(sp, hab, temp_rise, rain_change, forest_loss):
    """Ecological stress 0..1 per factor for one species in one habitat."""
    temp = float(hab["mean_temp_c"]) + temp_rise
    rain = float(hab["rainfall_mm"]) * (1 + rain_change / 100)
    forest = float(hab["forest_cover_pct"]) * (1 - forest_loss / 100)
    tmin, tmax = float(sp["temp_min_c"]), float(sp["temp_max_c"])
    # stress rises as mean temperature approaches the species limit, not only past it
    if temp > tmax:
        temp_stress = clamp(0.7 + (temp - tmax) / 8)
    elif temp < tmin:
        temp_stress = clamp(0.7 + (tmin - temp) / 8)
    else:
        temp_stress = max(clamp((temp - (tmax - 6)) / 6) * 0.7,
                          clamp(((tmin + 6) - temp) / 6) * 0.7)
    rain_stress = clamp((float(sp["rain_min_mm"]) - rain) / max(float(sp["rain_min_mm"]), 1))
    forest_stress = clamp((float(sp["forest_min_pct"]) - forest) / max(float(sp["forest_min_pct"]), 1)) \
        if float(sp["forest_min_pct"]) > 0 else 0.0
    water_stress = clamp((float(sp["water_need"]) - float(hab["water_score"])) / 100)
    emin, emax = float(sp["elev_min_m"]), float(sp["elev_max_m"])
    elev = float(hab["elevation_m"])
    elev_stress = clamp((emin - elev) / 1500) if elev < emin else clamp((elev - emax) / 1500)
    return temp_stress, rain_stress, forest_stress, water_stress, elev_stress

def risk_score(sp, hab, temp_rise, rain_change, forest_loss, fire, flood, encroach):
    ts, rs, fs, ws, es = stress_features(sp, hab, temp_rise, rain_change, forest_loss)
    heat_w = float(sp["heat_sensitivity"])
    score = 100 * (
        0.26 * heat_w * ts + 0.16 * rs + 0.18 * fs + 0.12 * ws + 0.16 * es
        + 0.05 * fire / 100 + 0.04 * flood / 100 + 0.05 * encroach / 100
    ) / (0.26 * heat_w + 0.16 + 0.18 + 0.12 + 0.16 + 0.05 + 0.04 + 0.05)
    # one extreme factor can make a habitat critical even if others are fine
    score = 100 * (0.7 * score / 100 + 0.3 * max(ts, rs, fs, ws, es))
    return round(min(100.0, score), 1)

def label(score):
    return "CRITICAL" if score >= 48 else ("WARNING" if score >= 25 else "SAFE")

def build_dataset(seed=42):
    random.seed(seed)
    species = load_csv("species_profiles.csv")
    habitats = load_csv("nepal_habitats.csv")
    rows = []
    for sp in species:
        for hab in habitats:
            # only plausible habitats for this species (known or potential range)
            if stress_features(sp, hab, 0, 0, 0)[4] > 0.25:
                continue
            for _ in range(60):
                temp_rise = round(random.uniform(0, 4), 2)
                rain_change = round(random.uniform(-50, 30), 1)
                forest_loss = round(random.uniform(0, 60), 1)
                fire = min(100, max(0, float(hab["fire_risk"]) + random.uniform(-10, 35)))
                flood = min(100, max(0, float(hab["flood_risk"]) + random.uniform(-10, 30)))
                encroach = min(100, max(0, float(hab["encroachment"]) + random.uniform(-10, 30)))
                ts, rs, fs, ws, es = stress_features(sp, hab, temp_rise, rain_change, forest_loss)
                score = risk_score(sp, hab, temp_rise, rain_change, forest_loss, fire, flood, encroach)
                rows.append({
                    "species": sp["species"], "habitat": hab["habitat"],
                    "temp_rise_c": temp_rise, "rainfall_change_pct": rain_change,
                    "forest_loss_pct": forest_loss, "fire_risk": round(fire, 1),
                    "flood_risk": round(flood, 1), "encroachment": round(encroach, 1),
                    "temp_stress": round(ts, 3), "rain_stress": round(rs, 3),
                    "forest_stress": round(fs, 3), "water_stress": round(ws, 3),
                    "elevation_stress": round(es, 3),
                    "risk_score": score, "status": label(score),
                })
    return rows

# --- small decision tree (CART, Gini) so the repo runs anywhere ---
class Node:
    __slots__ = ("feature", "threshold", "left", "right", "prediction")
    def __init__(self, prediction):
        self.feature = self.threshold = self.left = self.right = None
        self.prediction = prediction

def gini(labels):
    n = len(labels)
    return 1 - sum((c / n) ** 2 for c in Counter(labels).values()) if n else 0

def majority(labels):
    return Counter(labels).most_common(1)[0][0]

def build_tree(X, y, depth=0, max_depth=7, min_leaf=12):
    node = Node(majority(y))
    if depth >= max_depth or len(set(y)) == 1 or len(y) < 2 * min_leaf:
        return node
    best = None
    base = gini(y)
    for fi in range(len(FEATURES)):
        values = sorted(set(x[fi] for x in X))
        for a, b in zip(values[::max(1, len(values)//24)], values[1::max(1, len(values)//24)]):
            thr = (a + b) / 2
            left = [i for i, x in enumerate(X) if x[fi] <= thr]
            if len(left) < min_leaf or len(X) - len(left) < min_leaf:
                continue
            left_set=set(left); right = [i for i in range(len(X)) if i not in left_set]
            gain = base - (len(left) * gini([y[i] for i in left])
                           + len(right) * gini([y[i] for i in right])) / len(X)
            if best is None or gain > best[0]:
                best = (gain, fi, thr, left, right)
    if not best or best[0] <= 0.001:
        return node
    _, fi, thr, left, right = best
    node.feature, node.threshold = fi, thr
    node.left = build_tree([X[i] for i in left], [y[i] for i in left], depth + 1, max_depth, min_leaf)
    node.right = build_tree([X[i] for i in right], [y[i] for i in right], depth + 1, max_depth, min_leaf)
    return node

def predict(node, x):
    while node.feature is not None:
        node = node.left if x[node.feature] <= node.threshold else node.right
    return node.prediction

def main():
    rows = build_dataset()
    out = os.path.join(ROOT, "data", "habitat_scenarios.csv")
    with open(out, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0].keys())); w.writeheader(); w.writerows(rows)

    random.seed(7); random.shuffle(rows)
    split = int(len(rows) * 0.8)
    train, test = rows[:split], rows[split:]
    X = [[float(r[f]) for f in FEATURES] for r in train]; y = [r["status"] for r in train]
    tree = build_tree(X, y)
    correct = sum(predict(tree, [float(r[f]) for f in FEATURES]) == r["status"] for r in test)
    accuracy = round(correct / len(test), 4)
    metrics = {
        "model": "DecisionTreeClassifier (CART, Gini, max_depth=7, pure Python)",
        "rows": len(rows), "train_rows": len(train), "test_rows": len(test),
        "test_accuracy": accuracy,
        "label_counts": dict(Counter(r["status"] for r in rows)),
        "features": FEATURES,
        "note": "Prototype scenario dataset from curated public profiles; see docs/DATA_SOURCES.md",
    }
    with open(os.path.join(ROOT, "model", "model_metrics.json"), "w", encoding="utf-8") as f:
        json.dump(metrics, f, indent=2)
    print(json.dumps(metrics, indent=2))
    print("\nDemo predictions:")
    for name, feats in {
        "Red panda, Langtang, +3C, -30% rain, 40% forest loss": [3, -30, 40, 55, 30, 60, .9, .45, .6, .1, 0],
        "Tiger, Chitwan, +1C, normal rain, 5% forest loss": [1, 0, 5, 35, 70, 55, 0, 0, 0, 0, 0],
        "Snow leopard, Annapurna, +4C, -20% rain": [4, -20, 10, 40, 35, 55, .85, 0, 0, .15, 0],
    }.items():
        print(f"  {name} -> {predict(tree, feats)}")

if __name__ == "__main__":
    main()
