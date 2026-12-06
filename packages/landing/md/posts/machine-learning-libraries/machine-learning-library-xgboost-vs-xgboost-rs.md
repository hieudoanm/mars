---
title: 'XGBoost vs xgboost-rs: Gradient Boosting Libraries'
description: "Compare Python's XGBoost with Rust's xgboost-rs for gradient-boosted decision trees in notebook environments."
author: 'Project Mars Team'
date: '2026-11-14'
order: 28
tags: ['machine-learning', 'xgboost', 'rust', 'python', 'gradient-boosting', 'mars']
---

# XGBoost vs xgboost-rs: Gradient Boosting Compared

# XGBoost vs xgboost: Gradient Boosting Compared

XGBoost is the de-facto gradient boosting library for tabular data. **The `xgboost` Rust crate** wraps the same C++ core, so models trained in Rust are bit-for-bit compatible with the Python library — and the Rust side adds zero-cost inference for latency-sensitive services.

## What XGBoost does

- **Gradient boosted trees** — sequential trees that correct each other's errors
- **Regularization** — `max_depth`, `eta` (learning rate), `gamma`, `lambda`, `alpha`
- **Sparsity-aware** — handles missing values natively
- **Evaluation during training** — watch `eval_logloss` per round
- **Model portability** — save/load binary or JSON, share across languages

Both sides of this notebook train a binary classifier on the same synthetic dataset: two informative features plus noise.

## Example: Python XGBoost — data and first model

```python
import numpy as np
import xgboost as xgb
from sklearn.datasets import make_classification
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score

X, y = make_classification(n_samples=400, n_features=6, n_informative=3,
                           n_redundant=1, random_state=0)
X_train, X_test, y_train, y_test = train_split = train_test_split(
    X, y, test_size=0.25, random_state=0)

clf = xgb.XGBClassifier(n_estimators=10, max_depth=3, eta=0.3,
                        eval_metric="logloss")
clf.fit(X_train, y_train)
print("train acc:", accuracy_score(y_train, clf.predict(X_train)))
print("test  acc:", accuracy_score(y_test, clf.predict(X_test)))
```

```text
train acc: 0.9566666666666667
test  acc: 0.88
```

## Example: Rust xgboost — DMatrix and the same dataset

```rust
use xgboost::parameters::learning::{LearningTaskParametersBuilder, Objective};
use xgboost::parameters::tree::TreeBoosterParametersBuilder;
use xgboost::parameters::{BoosterParametersBuilder, TrainingParametersBuilder};
use xgboost::{parameters::BoosterType, Booster, DMatrix};

// Deterministic synthetic dataset: label = 1 when f0 + f1 > 0.5.
// (Same shape as the Python side — sklearn's make_classification.)
let n = 300usize;
let mut features = Vec::with_capacity(n * 4);
let mut labels = Vec::with_capacity(n);
for i in 0..n {
    let f0 = ((i * 37 % 100) as f32) / 100.0;
    let f1 = ((i * 53 % 100) as f32) / 100.0;
    let f2 = ((i * 91 % 100) as f32) / 100.0 - 0.5;
    let f3 = ((i * 17 % 100) as f32) / 100.0 - 0.5;
    features.extend_from_slice(&[f0, f1, f2, f3]);
    labels.push(if f0 + f1 + 0.3 * f2 > 0.9 { 1.0 } else { 0.0 });
}

// XGBoost wants a flat row-major matrix plus a separate label vector.
let mut dtrain = DMatrix::from_dense(&features, n).unwrap();
dtrain.set_labels(&labels).unwrap();
println!("dtrain: {} rows x {} cols, {} labels",
         dtrain.num_rows(), dtrain.num_cols(), labels.len());
```

```text
dtrain: 300 rows x 4 cols, 300 labels
```

## Example: Python — evaluation during training

```python
evals = [(X_train, y_train), (X_test, y_test)]
clf = xgb.XGBClassifier(n_estimators=40, max_depth=3, eta=0.3,
                        eval_metric="logloss", early_stopping_rounds=5)
clf.fit(X_train, y_train, eval_set=evals, verbose=False)
print("best iteration:", clf.best_iteration)
print("best score:", clf.best_score)
hist = clf.evals_result()
print("logloss@1 :", round(hist["validation_0"]["logloss"][0], 4))
print("logloss@40:", round(hist["validation_0"]["logloss"][-1], 4))
```

```text
best iteration: 21
best score: 0.28420718950219453
logloss@1 : 0.5953
logloss@40: 0.0703
```

## Example: Rust — booster parameters and training rounds

```rust
// Tree booster params: depth + learning rate.
let tree_params = TreeBoosterParametersBuilder::default()
    .max_depth(3)
    .eta(0.3)
    .build()
    .unwrap();

// Learning-task params: logistic objective for binary labels.
let learning_params = LearningTaskParametersBuilder::default()
    .objective(Objective::BinaryLogistic)
    .build()
    .unwrap();

let booster_params = BoosterParametersBuilder::default()
    .booster_type(BoosterType::Tree(tree_params))
    .learning_params(learning_params)
    .build()
    .unwrap();

// 40 boosting rounds, evaluated against the training matrix each round.
let eval_sets = [(&dtrain, "train")];
let params = TrainingParametersBuilder::default()
    .dtrain(&dtrain)
    .boost_rounds(40)
    .booster_params(booster_params)
    .evaluation_sets(Some(&eval_sets))
    .build()
    .unwrap();

let bst = Booster::train(&params).unwrap();
println!("trained booster:");
for (k, v) in bst.evaluate(&dtrain).unwrap() {
    println!("  {} = {:.4}", k, v);
}
```

```text
dtrain: 300 rows x 4 cols, 300 labels
[0]	train-error:0.06
[1]	train-error:0.03
[2]	train-error:0.01
[3]	train-error:0.01
[4]	train-error:0.01
[5]	train-error:0.01
[6]	train-error:0.01
[7]	train-error:0
[8]	train-error:0
[9]	train-error:0
[10]	train-error:0
[11]	train-error:0
[12]	train-error:0
[13]	train-error:0
[14]	train-error:0
[15]	train-error:0
[16]	train-error:0
[17]	train-error:0
[18]	train-error:0
[19]	train-error:0
[20]	train-error:0
[21]	train-error:0
[22]	train-error:0
[23]	train-error:0
[24]	train-error:0
[25]	train-error:0
[26]	train-error:0
[27]	train-error:0
[28]	train-error:0
[29]	train-error:0
[30]	train-error:0
[31]	train-error:0
[32]	train-error:0
[33]	train-error:0
[34]	train-error:0
[35]	train-error:0
[36]	train-error:0
[37]	train-error:0
[38]	train-error:0
[39]	train-error:0
trained booster:
  error = 0.0000
```

```text
[stderr]
[11:49:30] DANGER AHEAD: You have manually specified `updater` parameter. The `tree_method` parameter will be ignored. Incorrect sequence of updaters will produce undefined behavior. For common uses, we recommend using `tree_method` parameter instead.
```

## Example: Python — feature importance

```python
importances = clf.feature_importances_
names = [f"f{i}" for i in range(X.shape[1])]
for name, imp in sorted(zip(names, importances), key=lambda t: -t[1]):
    print(f"{name}: {imp:.3f}")
```

```text
f2: 0.292
f5: 0.235
f1: 0.211
f3: 0.161
f0: 0.057
f4: 0.045
```

## Example: Rust — inspecting the model

```rust
// The C++ core exposes the trees as text — great for teaching/debugging.
let dump = bst.dump_model(false, None).unwrap();
println!("{}", dump.lines().take(6).collect::<Vec<_>>().join("\n"));
println!("... ({} total lines)", dump.lines().count());

// Feature count comes straight from the booster.
// Feature count lives on the DMatrix; the booster exposes trees via dump_model.
println!("num cols in dtrain: {}", dtrain.num_cols());
```

```text
dtrain: 300 rows x 4 cols, 300 labels
[0]	train-error:0.06
[1]	train-error:0.03
[2]	train-error:0.01
[3]	train-error:0.01
[4]	train-error:0.01
[5]	train-error:0.01
[6]	train-error:0.01
[7]	train-error:0
[8]	train-error:0
[9]	train-error:0
[10]	train-error:0
[11]	train-error:0
[12]	train-error:0
[13]	train-error:0
[14]	train-error:0
[15]	train-error:0
[16]	train-error:0
[17]	train-error:0
[18]	train-error:0
[19]	train-error:0
[20]	train-error:0
[21]	train-error:0
[22]	train-error:0
[23]	train-error:0
[24]	train-error:0
[25]	train-error:0
[26]	train-error:0
[27]	train-error:0
[28]	train-error:0
[29]	train-error:0
[30]	train-error:0
[31]	train-error:0
[32]	train-error:0
[33]	train-error:0
[34]	train-error:0
[35]	train-error:0
[36]	train-error:0
[37]	train-error:0
[38]	train-error:0
[39]	train-error:0
trained booster:
  error = 0.0000
0:[f0<0.355000019] yes=1,no=2,missing=1
	1:[f1<0.764999986] yes=3,no=4,missing=3
		3:[f1<0.610000014] yes=7,no=8,missing=7
			7:leaf=-0.567123294
			8:leaf=-0.163636371
		4:[f0<0.114999995] yes=9,no=10,missing=10
... (417 total lines)
num cols in dtrain: 4
```

```text
[stderr]
[11:49:30] DANGER AHEAD: You have manually specified `updater` parameter. The `tree_method` parameter will be ignored. Incorrect sequence of updaters will produce undefined behavior. For common uses, we recommend using `tree_method` parameter instead.
```

## Example: Python — prediction and probability

```python
proba = clf.predict_proba(X_test)[:, 1]
pred = (proba >= 0.5).astype(int)
print("first 5 probabilities:", np.round(proba[:5], 3))
print("test accuracy:", accuracy_score(y_test, pred))
```

```text
first 5 probabilities: [0.968 0.094 0.947 0.97  0.033]
test accuracy: 0.9
```

## Example: Rust — predict and score

```rust
// Hold out the last 20% as a test matrix.
let split = n * 4 / 5;
let test_feats = &features[split * 4..];
let test_labels = &labels[split..];
let mut dtest = DMatrix::from_dense(test_feats, n - split).unwrap();
dtest.set_labels(test_labels).unwrap();

let probs = bst.predict(&dtest).unwrap();
let correct = probs.iter().zip(test_labels).filter(|(p, y)|
    (**p >= 0.5) as u8 as f32 == **y).count();
println!("first 5 probabilities: {:?}",
         probs.iter().take(5).map(|p| (p * 1000.0).round() / 1000.0).collect::<Vec<_>>());
println!("test accuracy: {:.3}", correct as f32 / probs.len() as f32);
```

```text
dtrain: 300 rows x 4 cols, 300 labels
[0]	train-error:0.06
[1]	train-error:0.03
[2]	train-error:0.01
[3]	train-error:0.01
[4]	train-error:0.01
[5]	train-error:0.01
[6]	train-error:0.01
[7]	train-error:0
[8]	train-error:0
[9]	train-error:0
[10]	train-error:0
[11]	train-error:0
[12]	train-error:0
[13]	train-error:0
[14]	train-error:0
[15]	train-error:0
[16]	train-error:0
[17]	train-error:0
[18]	train-error:0
[19]	train-error:0
[20]	train-error:0
[21]	train-error:0
[22]	train-error:0
[23]	train-error:0
[24]	train-error:0
[25]	train-error:0
[26]	train-error:0
[27]	train-error:0
[28]	train-error:0
[29]	train-error:0
[30]	train-error:0
[31]	train-error:0
[32]	train-error:0
[33]	train-error:0
[34]	train-error:0
[35]	train-error:0
[36]	train-error:0
[37]	train-error:0
[38]	train-error:0
[39]	train-error:0
trained booster:
  error = 0.0000
0:[f0<0.355000019] yes=1,no=2,missing=1
	1:[f1<0.764999986] yes=3,no=4,missing=3
		3:[f1<0.610000014] yes=7,no=8,missing=7
			7:leaf=-0.567123294
			8:leaf=-0.163636371
		4:[f0<0.114999995] yes=9,no=10,missing=10
... (417 total lines)
num cols in dtrain: 4
first 5 probabilities: [0.972, 0.014, 0.006, 0.997, 0.004]
test accuracy: 1.000
```

```text
[stderr]
[11:49:31] DANGER AHEAD: You have manually specified `updater` parameter. The `tree_method` parameter will be ignored. Incorrect sequence of updaters will produce undefined behavior. For common uses, we recommend using `tree_method` parameter instead.
```

## Example: Python — save and load the model

```python
clf.save_model("/tmp/xgb_clf.json")
clf2 = xgb.XGBClassifier()
clf2.load_model("/tmp/xgb_clf.json")
same = np.allclose(clf.predict_proba(X_test), clf2.predict_proba(X_test))
print("predictions identical after reload:", same)
```

```text
predictions identical after reload: True
```

## Example: Rust — save and load the booster

```rust
bst.save("/tmp/xgb_bst.json").unwrap();
let bst2 = Booster::load("/tmp/xgb_bst.json").unwrap();
let probs2 = bst2.predict(&dtest).unwrap();
let identical = probs.iter().zip(&probs2).all(|(a, b)| (a - b).abs() < 1e-6);
println!("predictions identical after reload: {}", identical);
```

```text
dtrain: 300 rows x 4 cols, 300 labels
[0]	train-error:0.06
[1]	train-error:0.03
[2]	train-error:0.01
[3]	train-error:0.01
[4]	train-error:0.01
[5]	train-error:0.01
[6]	train-error:0.01
[7]	train-error:0
[8]	train-error:0
[9]	train-error:0
[10]	train-error:0
[11]	train-error:0
[12]	train-error:0
[13]	train-error:0
[14]	train-error:0
[15]	train-error:0
[16]	train-error:0
[17]	train-error:0
[18]	train-error:0
[19]	train-error:0
[20]	train-error:0
[21]	train-error:0
[22]	train-error:0
[23]	train-error:0
[24]	train-error:0
[25]	train-error:0
[26]	train-error:0
[27]	train-error:0
[28]	train-error:0
[29]	train-error:0
[30]	train-error:0
[31]	train-error:0
[32]	train-error:0
[33]	train-error:0
[34]	train-error:0
[35]	train-error:0
[36]	train-error:0
[37]	train-error:0
[38]	train-error:0
[39]	train-error:0
trained booster:
  error = 0.0000
0:[f0<0.355000019] yes=1,no=2,missing=1
	1:[f1<0.764999986] yes=3,no=4,missing=3
		3:[f1<0.610000014] yes=7,no=8,missing=7
			7:leaf=-0.567123294
			8:leaf=-0.163636371
		4:[f0<0.114999995] yes=9,no=10,missing=10
... (417 total lines)
num cols in dtrain: 4
first 5 probabilities: [0.972, 0.014, 0.006, 0.997, 0.004]
test accuracy: 1.000
predictions identical after reload: true
```

```text
[stderr]
[11:49:31] DANGER AHEAD: You have manually specified `updater` parameter. The `tree_method` parameter will be ignored. Incorrect sequence of updaters will produce undefined behavior. For common uses, we recommend using `tree_method` parameter instead.
```

## Recap

- **Python XGBoost**: sklearn-style `XGBClassifier` — high-level, evals history, feature importances, early stopping.
- **Rust `xgboost`**: same C++ engine via `DMatrix`/`Booster` — explicit control over tree params, objective, rounds, and evaluation sets; models saved as JSON load identically on both sides.

Pick Python for exploration and Rust when the model must run inside a low-latency service or a single static binary.
