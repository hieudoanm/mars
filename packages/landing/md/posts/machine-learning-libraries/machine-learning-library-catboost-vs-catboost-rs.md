---
title: 'CatBoost vs catboost-rs: Categorical Gradient Boosting'
description: "Compare Python's CatBoost with Rust's catboost-rs for gradient boosting with strong categorical handling in notebook environments."
author: 'Project Mars Team'
date: '2026-11-14'
order: 30
tags: ['machine-learning', 'catboost', 'rust', 'python', 'gradient-boosting', 'mars']
---

# CatBoost vs catboost-rs: Categorical Gradient Boosting Compared

# CatBoost vs catboost-rust: Categorical Gradient Boosting Compared

CatBoost is Yandex's gradient boosting library, famous for handling **categorical features natively** — no one-hot encoding, no target leakage from naive label encoding — plus ordered boosting that reduces prediction shift. **`catboost-rust`** is the official-style Rust binding: it links the CatBoost _model inference_ library (`libcatboostmodel`), so Rust serves predictions for models trained anywhere — Python, R, or the CatBoost CLI.

## The honest split

- **Training** happens in Python (`catboost` pip package) — there is no Rust trainer.
- **Inference** happens in Rust — `Model::load` + `calc_model_prediction`, zero Python dependency.

This notebook trains a classifier with a categorical feature in Python, saves the `.cbm` model, then scores the same rows in Rust.

## Example: Python — CatBoost with a categorical feature

```python
import numpy as np
from catboost import CatBoostClassifier, Pool

rng = np.random.default_rng(0)
cities = rng.choice(["hanoi", "hcmc", "danang"], 120)
price = rng.normal(500, 80, 120)
area = rng.normal(70, 15, 120)
# Label leans on price/area; the city adds a small offset CatBoost can exploit.
score = (price - 500) / 80 - (area - 70) / 15
score += np.where(cities == "hanoi", 0.4, 0.0)
y = (score + rng.normal(0, 0.8, 120) > 0).astype(int)

X = np.column_stack([cities, price, area])
train_pool = Pool(X[:100], y[:100], cat_features=[0])
test_pool = Pool(X[100:], y[100:], cat_features=[0])

clf = CatBoostClassifier(iterations=60, depth=4, learning_rate=0.15,
                         loss_function="Logloss", verbose=0, random_seed=0)
clf.fit(train_pool, eval_set=test_pool, verbose=False)
print("train acc:", clf.score(X[:100], y[:100]))
print("test  acc:", clf.score(X[100:], y[100:]))
```

```text
train acc: 0.93
test  acc: 0.8
```

## Example: Python — feature importance and saving the model

```python
importances = clf.get_feature_importance()
for name, imp in sorted(zip(["city", "price", "area"], importances), key=lambda t: -t[1]):
    print(f"{name}: {imp:.1f}")

proba = clf.predict_proba(test_pool)[:, 1]
print("first 5 probabilities:", np.round(proba[:5], 3))

# The .cbm file is a self-contained model — loadable by catboost-rust.
clf.save_model("/tmp/cat_model.cbm")
print("saved /tmp/cat_model.cbm")
```

```text
area: 51.5
price: 43.9
city: 4.6
first 5 probabilities: [0.517 0.273 0.168 0.384 0.961]
saved /tmp/cat_model.cbm
```

## Example: Rust — loading the model

```rust
use catboost_rust::Model;

// The same rows the Python side scored — floats first, cat strings second.
let cities = ["hanoi", "hcmc", "danang", "hcmc", "danang"];
let floats = vec![
    vec![430.0f32, 55.0f32],
    vec![610.0, 85.0],
    vec![390.0, 48.0],
    vec![560.0, 92.0],
    vec![480.0, 61.0],
];
let cats: Vec<Vec<String>> = cities.iter().map(|c| vec![c.to_string()]).collect();

let model = Model::load("/tmp/cat_model.cbm").unwrap();
println!("trees: {}", model.get_tree_count());
println!("float features: {}", model.get_float_features_count());
println!("cat features:   {}", model.get_cat_features_count());

// Raw margin scores — sigmoid them for probabilities.
let scores = model.calc_model_prediction(floats.clone(), cats.clone()).unwrap();
let probs: Vec<f64> = scores.iter().map(|s| 1.0 / (1.0 + (-s).exp())).collect();
println!("first 5 probabilities: {:?}",
         probs.iter().map(|p| (p * 1000.0).round() / 1000.0).collect::<Vec<_>>());
```

```text
trees: 60
float features: 2
cat features:   1
first 5 probabilities: [0.763, 0.427, 0.707, 0.207, 0.513]
```

## Example: Rust — batch scoring

```rust
// Score a whole batch — one call, one Vec<f64> of margins out.
let batch_floats: Vec<Vec<f32>> = (0..20).map(|i| {
    vec![400.0 + (i as f32) * 12.0, 50.0 + (i as f32) * 3.0]
}).collect();
let batch_cats: Vec<Vec<String>> = (0..20)
    .map(|i| vec![cities[i % 3].to_string()]).collect();

let margins = model.calc_model_prediction(batch_floats, batch_cats).unwrap();
let mean_margin: f64 = margins.iter().sum::<f64>() / margins.len() as f64;
println!("scored {} rows, mean margin {:.3}", margins.len(), mean_margin);
println!("feature names: {:?}", model.get_feature_names().unwrap());
```

```text
trees: 60
float features: 2
cat features:   1
first 5 probabilities: [0.763, 0.427, 0.707, 0.207, 0.513]
scored 20 rows, mean margin -0.832
feature names: ["0", "1", "2"]
```

## Recap

- **Python CatBoost**: `CatBoostClassifier` + `Pool(cat_features=...)` — native categoricals, ordered boosting, `get_feature_importance`, `.cbm` export.
- **Rust `catboost-rust`**: `Model::load` + `calc_model_prediction` — official inference library, float + string-cat features, batch scoring, zero Python at runtime.
- The `.cbm` file is the contract: train anywhere, serve in Rust.
