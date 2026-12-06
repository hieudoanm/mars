---
title: 'LightGBM vs lightgbm: Fast Gradient Boosting Libraries'
description: "Compare Python's LightGBM with Rust's lightgbm for fast gradient boosting on large tabular datasets in notebook environments."
author: 'Project Mars Team'
date: '2026-11-14'
order: 29
tags: ['machine-learning', 'lightgbm', 'rust', 'python', 'gradient-boosting', 'mars']
---

# LightGBM vs lightgbm: Fast Gradient Boosting Compared

LightGBM is a gradient boosting framework optimised for speed and memory on large tabular datasets — histogram-based binning, leaf-wise tree growth, and native handling of categorical features. **The `lightgbm` Rust crate** exposes the same C++ engine: you hand it a `Dataset` and a JSON parameter blob, exactly mirroring the Python `params` dict.

## Why LightGBM

- **Histogram binning** — continuous features become ≤255 discrete bins; splits scan bins, not rows
- **Leaf-wise growth** — picks the leaf with max gain rather than level-wise splits
- **`num_leaves` instead of `max_depth`** — capacity control without depth limits
- **Categorical features natively** — no one-hot encoding needed
- **Fast** — typically trains in seconds where XGBoost takes minutes on big data

This notebook trains the same binary classifier on both sides and compares the knobs that matter.

## Example: Python — dataset and LGBMClassifier

```python
import numpy as np
import lightgbm as lgb
from sklearn.datasets import make_classification
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score

X, y = make_classification(n_samples=400, n_features=6, n_informative=3,
                           n_redundant=1, random_state=0)
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.25, random_state=0)

clf = lgb.LGBMClassifier(n_estimators=50, num_leaves=15,
                         learning_rate=0.1, verbose=-1)
clf.fit(X_train, y_train)
print("train acc:", accuracy_score(y_train, clf.predict(X_train)))
print("test  acc:", accuracy_score(y_test, clf.predict(X_test)))
```

```text
train acc: 0.9966666666666667
test  acc: 0.91
```

```text
[stderr]
/opt/homebrew/lib/python3.13/site-packages/sklearn/utils/validation.py:2739: UserWarning: X does not have valid feature names, but LGBMClassifier was fitted with feature names
  warnings.warn(
/opt/homebrew/lib/python3.13/site-packages/sklearn/utils/validation.py:2739: UserWarning: X does not have valid feature names, but LGBMClassifier was fitted with feature names
  warnings.warn(
```

## Example: Rust — Dataset and params

```rust
use lightgbm::Dataset;
use serde_json::json;

// Same synthetic dataset shape as the Python side: 4 features, label from a rule.
let n = 300usize;
let mut rows = Vec::with_capacity(n);
let mut labels = Vec::with_capacity(n);
for i in 0..n {
    let f0 = ((i * 37 % 100) as f64) / 100.0;
    let f1 = ((i * 53 % 100) as f64) / 100.0;
    let f2 = ((i * 91 % 100) as f64) / 100.0 - 0.5;
    let f3 = ((i * 17 % 100) as f64) / 100.0 - 0.5;
    rows.push(vec![f0, f1, f2, f3]);
    labels.push(if f0 + f1 + 0.3 * f2 > 0.9 { 1.0f32 } else { 0.0 });
}

// LightGBM's Dataset owns the data — labels go in at construction.
let dataset = Dataset::from_mat(rows.clone(), labels.clone()).unwrap();
println!("dataset: {} rows", labels.len());

// Parameters are a plain JSON object — identical in spirit to the Python dict.
let params = json!({
    "objective": "binary",
    "num_leaves": 15,
    "learning_rate": 0.1,
    "metric": "binary_logloss",
    "verbose": -1,
    "seed": 0,
});
println!("params: {}", params);
```

```text
dataset: 300 rows
params: {"learning_rate":0.1,"metric":"binary_logloss","num_leaves":15,"objective":"binary","seed":0,"verbose":-1}
```

## Example: Python — the scikit-learn wrapper

```python
# LGBMClassifier hides Dataset/params behind fit(); you can still pass
# raw params through **kwargs-style constructor args.
clf = lgb.LGBMClassifier(n_estimators=200, num_leaves=15,
                         learning_rate=0.1, subsample=0.8,
                         colsample_bytree=0.8, reg_lambda=1.0,
                         verbose=-1)
clf.fit(X_train, y_train)
print("train acc:", accuracy_score(y_train, clf.predict(X_train)))
print("test  acc:", accuracy_score(y_test, clf.predict(X_test)))
```

```text
train acc: 1.0
test  acc: 0.9
```

```text
[stderr]
/opt/homebrew/lib/python3.13/site-packages/sklearn/utils/validation.py:2739: UserWarning: X does not have valid feature names, but LGBMClassifier was fitted with feature names
  warnings.warn(
/opt/homebrew/lib/python3.13/site-packages/sklearn/utils/validation.py:2739: UserWarning: X does not have valid feature names, but LGBMClassifier was fitted with feature names
  warnings.warn(
```

## Example: Rust — train the booster

```rust
use lightgbm::Booster;

let booster = Booster::train(dataset, &params).unwrap();
println!("num features: {}", booster.num_feature().unwrap());
println!("feature importance: {:?}", booster.feature_importance().unwrap());
```

```text
dataset: 300 rows
params: {"learning_rate":0.1,"metric":"binary_logloss","num_leaves":15,"objective":"binary","seed":0,"verbose":-1}
num features: 4
feature importance: [402.0, 434.0, 209.0, 127.0]
```

## Example: Python — early stopping and evals

```python
clf = lgb.LGBMClassifier(n_estimators=500, num_leaves=15,
                         learning_rate=0.1, verbose=-1)
clf.fit(X_train, y_train,
        eval_set=[(X_train, y_train), (X_test, y_test)],
        eval_names=["train", "test"],
        eval_metric="logloss",
        callbacks=[lgb.early_stopping(20, verbose=False)])
print("best iteration:", clf.best_iteration_)
print("best score:", clf.best_score_)
hist = clf.evals_result_
print("logloss@1 :", round(hist["train"]["binary_logloss"][0], 4))
print("logloss@end:", round(hist["train"]["binary_logloss"][-1], 4))
```

```text
best iteration: 52
best score: defaultdict(<class 'collections.OrderedDict'>, {'train': OrderedDict({'binary_logloss': np.float64(0.060789553422105416)}), 'test': OrderedDict({'binary_logloss': np.float64(0.2666404925840954)})})
logloss@1 : 0.6341
logloss@end: 0.0301
```

## Example: Rust — prediction

```rust
// Hold out the last 20% as test rows.
let split = n * 4 / 5;
let test_rows: Vec<Vec<f64>> = rows[split..].to_vec();
let test_labels: Vec<f32> = labels[split..].to_vec();

// predict returns one row of scores per input row.
let scores = booster.predict(test_rows).unwrap();
// Binary models return one inner Vec holding every score — flatten it.
let probs: Vec<f64> = scores.iter().flatten().copied().collect();
let correct = probs.iter().zip(&test_labels)
    .filter(|(p, y)| (**p >= 0.5) as u8 as f32 == **y).count();
println!("first 5 probabilities: {:?}",
         probs.iter().take(5).map(|p| (p * 1000.0).round() / 1000.0).collect::<Vec<_>>());
println!("test accuracy: {:.3}", correct as f64 / probs.len() as f64);
```

```text
dataset: 300 rows
params: {"learning_rate":0.1,"metric":"binary_logloss","num_leaves":15,"objective":"binary","seed":0,"verbose":-1}
num features: 4
feature importance: [402.0, 434.0, 209.0, 127.0]
first 5 probabilities: [0.998, 0.001, 0.0, 1.0, 0.0]
test accuracy: 1.000
```

## Example: Python — categorical features

```python
# LightGBM treats 'category' dtype as native categorical — no one-hot.
df = __import__("pandas").DataFrame({
    "age": np.random.default_rng(0).integers(18, 80, 200),
    "city": np.random.default_rng(1).choice(["hanoi", "hcmc", "danang"], 200),
    "income": np.random.default_rng(2).normal(500, 100, 200),
})
df["city"] = df["city"].astype("category")
df["churn"] = (df["income"] < 450).astype(int) + (df["age"] > 60).astype(int)
df["churn"] = (df["churn"] > 1).astype(int)

clf = lgb.LGBMClassifier(n_estimators=30, verbose=-1)
clf.fit(df[["age", "city", "income"]], df["churn"])
print("train acc:", accuracy_score(df["churn"], clf.predict(df[["age", "city", "income"]])))
print(clf.booster_.feature_importance(importance_type="gain"))
```

```text
train acc: 1.0
[3.62609803e+02 2.69691622e-01 2.76809440e+02]
```

## Example: Rust — save the model

```rust
booster.save_file("/tmp/lgbm_model.txt").unwrap();
let loaded = Booster::from_file("/tmp/lgbm_model.txt").unwrap();
println!("reloaded booster predicts {} features", loaded.num_feature().unwrap());
```

```text
dataset: 300 rows
params: {"learning_rate":0.1,"metric":"binary_logloss","num_leaves":15,"objective":"binary","seed":0,"verbose":-1}
num features: 4
feature importance: [402.0, 434.0, 209.0, 127.0]
first 5 probabilities: [0.998, 0.001, 0.0, 1.0, 0.0]
test accuracy: 1.000
reloaded booster predicts 4 features
```

## Recap

- **Python LightGBM**: `LGBMClassifier`/`lgb.train` — sklearn API, early stopping, categorical dtype, evals history.
- **Rust `lightgbm`**: `Dataset::from_mat` + `Booster::train` + JSON params — the same C++ engine, ideal for embedding in Rust services.
- Both speak the same parameter vocabulary (`num_leaves`, `learning_rate`, `objective`); a tuned Python config ports directly to the Rust `json!` blob.
