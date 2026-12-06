---
title: 'scikit-learn vs linfa: Classical ML in Python vs Rust'
description: "Compare Python's scikit-learn with Rust's linfa for classical machine learning algorithms and pipelines in notebook environments."
author: 'Project Mars Team'
date: '2026-11-14'
order: 24
tags: ['machine-learning', 'scikit-learn', 'linfa', 'rust', 'python', 'mars']
---

# scikit-learn vs linfa: Classical ML Compared

# scikit-learn vs linfa: Classical ML in Python vs Rust

**scikit-learn** is the standard machine learning library for Python — classifiers, regressors, clustering, preprocessing, and model selection behind one consistent `fit`/`predict` API. Rust's **`linfa`** is a workspace of crates that brings the same classical-ML ergonomics to native code.

Both sides run side by side in one `.mars` document: Python cells use scikit-learn, Rust cells use linfa on the same iris dataset.

## Example: scikit-learn

```python
from sklearn.datasets import load_iris
from sklearn.linear_model import LogisticRegression

X, y = load_iris(return_X_y=True)
model = LogisticRegression(max_iter=200).fit(X, y)
model.score(X, y)
```

```text
0.9733333333333334
```

```text
[stderr]
/opt/homebrew/lib/python3.13/site-packages/sklearn/linear_model/_logistic.py:451: OptimizeWarning: Unknown solver options: iprint
  opt_res = optimize.minimize(
```

## Example: Rust — linfa

Same iris dataset, same fit/predict/score workflow, in native Rust.

```rust
use linfa::dataset::Records;
use linfa::metrics::ToConfusionMatrix;
use linfa::traits::{Fit, Predict, Transformer};
use linfa_datasets::iris;
use linfa_logistic::MultiLogisticRegression;
use linfa_preprocessing::linear_scaling::LinearScaler;
use linfa_trees::DecisionTree;
use ndarray::s;

// linfa's iris dataset is built in — same 150 samples, 4 features, 3 classes.
let dataset = iris();
let model = MultiLogisticRegression::default().max_iterations(200).fit(&dataset).unwrap();
model.predict(dataset.records()).len()
```

```text
150
```

# scikit-learn basics

scikit-learn's API is deliberately uniform: every estimator implements `fit(X, y)` and `predict(X)`, and transformers implement `fit`/`transform`. Datasets, metrics, and model-selection helpers round out the toolbox.

```python
# Data in, model out: the canonical fit/predict loop.
from sklearn.datasets import load_iris
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split

X, y = load_iris(return_X_y=True)
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.3, random_state=42)

model = LogisticRegression(max_iter=200).fit(X_train, y_train)
print("train score:", model.score(X_train, y_train))
print("test score:", model.score(X_test, y_test))
```

```text
train score: 0.9619047619047619
test score: 1.0
```

```text
[stderr]
/opt/homebrew/lib/python3.13/site-packages/sklearn/linear_model/_logistic.py:451: OptimizeWarning: Unknown solver options: iprint
  opt_res = optimize.minimize(
```

```python
# Preprocessing: StandardScaler centers and scales features.
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline

pipe = make_pipeline(StandardScaler(), LogisticRegression(max_iter=200))
pipe.fit(X_train, y_train)
pipe.score(X_test, y_test)
```

```text
1.0
```

```text
[stderr]
/opt/homebrew/lib/python3.13/site-packages/sklearn/linear_model/_logistic.py:451: OptimizeWarning: Unknown solver options: iprint
  opt_res = optimize.minimize(
```

```python
# Model selection: cross-validation gives a robust score estimate.
from sklearn.model_selection import cross_val_score

scores = cross_val_score(LogisticRegression(max_iter=200), X, y, cv=5)
print("cv scores:", scores.round(3))
print("mean:", scores.mean().round(4))
```

```text
cv scores: [0.967 1.    0.933 0.967 1.   ]
mean: 0.9733
```

```text
[stderr]
/opt/homebrew/lib/python3.13/site-packages/sklearn/linear_model/_logistic.py:451: OptimizeWarning: Unknown solver options: iprint
  opt_res = optimize.minimize(
/opt/homebrew/lib/python3.13/site-packages/sklearn/linear_model/_logistic.py:451: OptimizeWarning: Unknown solver options: iprint
  opt_res = optimize.minimize(
/opt/homebrew/lib/python3.13/site-packages/sklearn/linear_model/_logistic.py:451: OptimizeWarning: Unknown solver options: iprint
  opt_res = optimize.minimize(
/opt/homebrew/lib/python3.13/site-packages/sklearn/linear_model/_logistic.py:451: OptimizeWarning: Unknown solver options: iprint
  opt_res = optimize.minimize(
/opt/homebrew/lib/python3.13/site-packages/sklearn/linear_model/_logistic.py:451: OptimizeWarning: Unknown solver options: iprint
  opt_res = optimize.minimize(
```

```python
# Metrics and inspection: confusion matrix + feature importances.
from sklearn.metrics import confusion_matrix, classification_report
import numpy as np

preds = model.predict(X_test)
print(confusion_matrix(y_test, preds))
print(classification_report(y_test, preds, zero_division=0))
```

```text
[[19  0  0]
 [ 0 13  0]
 [ 0  0 13]]
              precision    recall  f1-score   support

           0       1.00      1.00      1.00        19
           1       1.00      1.00      1.00        13
           2       1.00      1.00      1.00        13

    accuracy                           1.00        45
   macro avg       1.00      1.00      1.00        45
weighted avg       1.00      1.00      1.00        45
```

```python
# Other estimators share the same API: trees, SVMs, k-NN, clustering.
from sklearn.tree import DecisionTreeClassifier
from sklearn.svm import SVC
from sklearn.neighbors import KNeighborsClassifier
from sklearn.cluster import KMeans

for est in [DecisionTreeClassifier(random_state=0), SVC(), KNeighborsClassifier(5)]:
    est.fit(X_train, y_train)
    print(type(est).__name__, round(est.score(X_test, y_test), 3))

km = KMeans(n_clusters=3, n_init=10, random_state=0).fit(X)
print("cluster sizes:", np.bincount(km.labels_))
```

```text
DecisionTreeClassifier 1.0
SVC 1.0
KNeighborsClassifier 1.0
cluster sizes: [62 50 38]
```

# linfa basics

linfa is a workspace: `linfa` core defines `Dataset`, the `Fit`/`Predict`/`Transformer` traits, and metrics; companion crates (`linfa-linear`, `linfa-clustering`, `linfa-svm`, `linfa-trees`, …) implement algorithms against ndarray records.

```rust
// Datasets: linfa-datasets ships iris, wine, and diabetes — or build your own.

let dataset = iris();
println!("__MARS_RESULT__={:?}", (dataset.nsamples(), dataset.nfeatures(), dataset.target_names()));
```

```text
(150, 4, [])
```

```rust
// Fitting: Fit::fit(&dataset) returns a model implementing Predict.

let model = MultiLogisticRegression::default().max_iterations(200).fit(&iris()).unwrap();
let preds = { let ds = iris(); model.predict(ds.records()) };
println!("__MARS_RESULT__={:?}", preds.len());
```

```text
(150, 4, [])
150
```

```rust
// Scoring: confusion matrix gives accuracy and F1 directly.

let dataset = iris();
let preds = MultiLogisticRegression::default().max_iterations(200).fit(&dataset).unwrap().predict(dataset.records());
let cm = preds.confusion_matrix(&dataset).unwrap();
println!("__MARS_RESULT__={:?}", (cm.accuracy(), cm.f1_score()));
```

```text
(150, 4, [])
150
(0.97333336, 0.9733227)
```

```rust
// Preprocessing: linfa-preprocessing scales, imputes, and encodes.

let dataset = iris();
let scaler = LinearScaler::standard().fit(&dataset).unwrap();
let scaled = scaler.transform(dataset);
println!("__MARS_RESULT__={:?}", scaled.records().slice(s![..2, ..4]));
```

```text
(150, 4, [])
150
(0.97333336, 0.9733227)
[[-0.9006811702978091, 1.0320572244889552, -1.341272404759834, -1.3129767272601456],
 [-1.1430169111851105, -0.12495760117131033, -1.341272404759834, -1.3129767272601456]], shape=[2, 4], strides=[4, 1], layout=Cc (0x5), const ndim=2
```

```rust
// Other estimators: same trait surface across crates.

let dataset = iris();
let tree = DecisionTree::params().max_depth(Some(5)).fit(&dataset).unwrap();
println!("__MARS_RESULT__={:?}", tree.predict(dataset.records()).len());
```

```text
(150, 4, [])
150
(0.97333336, 0.9733227)
[[-0.9006811702978091, 1.0320572244889552, -1.341272404759834, -1.3129767272601456],
 [-1.1430169111851105, -0.12495760117131033, -1.341272404759834, -1.3129767272601456]], shape=[2, 4], strides=[4, 1], layout=Cc (0x5), const ndim=2
150
```

```rust
// Inspect what the fitted multinomial model learned: one weight row per class.

let model = MultiLogisticRegression::default().max_iterations(200).fit(&iris()).unwrap();
println!("__MARS_RESULT__={:?}", model.params().dim());
```

```text
(150, 4, [])
150
(0.97333336, 0.9733227)
[[-0.9006811702978091, 1.0320572244889552, -1.341272404759834, -1.3129767272601456],
 [-1.1430169111851105, -0.12495760117131033, -1.341272404759834, -1.3129767272601456]], shape=[2, 4], strides=[4, 1], layout=Cc (0x5), const ndim=2
150
(4, 3)
```

## When to use each

- **scikit-learn** in Python when you need the broadest estimator catalogue, mature preprocessing pipelines, and the largest tutorial/StackOverflow corpus.
- **linfa** in Rust when you want classical ML (linear models, trees, SVMs, clustering, reduction) compiled into a native binary with ndarray data and no Python runtime.

## Try it in Project Mars

Both ecosystems share one `.mars` document: Python cells run scikit-learn in a persistent interpreter, Rust cells run linfa on the replay runtime — same iris dataset, same fit/predict/score workflow, one file.

```python
# scikit-learn side: iris logistic regression.
from sklearn.datasets import load_iris
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split

X, y = load_iris(return_X_y=True)
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.3, random_state=42)
model = LogisticRegression(max_iter=200).fit(X_train, y_train)
model.score(X_test, y_test)
```

```text
1.0
```

```text
[stderr]
/opt/homebrew/lib/python3.13/site-packages/sklearn/linear_model/_logistic.py:451: OptimizeWarning: Unknown solver options: iprint
  opt_res = optimize.minimize(
```

```rust
// linfa side: same dataset, same workflow.

let dataset = iris();
let model = MultiLogisticRegression::default().max_iterations(200).fit(&dataset).unwrap();
let preds = model.predict(dataset.records());
let correct = preds.iter().zip(dataset.targets().iter()).filter(|(p, t)| p == t).count();
println!("__MARS_RESULT__={:?}", correct as f64 / dataset.nsamples() as f64);
```

```text
(150, 4, [])
150
(0.97333336, 0.9733227)
[[-0.9006811702978091, 1.0320572244889552, -1.341272404759834, -1.3129767272601456],
 [-1.1430169111851105, -0.12495760117131033, -1.341272404759834, -1.3129767272601456]], shape=[2, 4], strides=[4, 1], layout=Cc (0x5), const ndim=2
150
(4, 3)
0.9733333333333334
```

## How Project Mars supports both

Project Mars runs Python cells through a persistent CPython driver and Rust cells through its replay compiler with Cargo dependencies, so a notebook can train with scikit-learn, retrain the same model in linfa for a native deployment, and compare metrics side by side.

```python
# Recap: the sklearn way — pipeline, split, score.
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

pipe = make_pipeline(StandardScaler(), LogisticRegression(max_iter=200))
pipe.fit(X_train, y_train)
pipe.score(X_test, y_test)
```

```text
1.0
```

```text
[stderr]
/opt/homebrew/lib/python3.13/site-packages/sklearn/linear_model/_logistic.py:451: OptimizeWarning: Unknown solver options: iprint
  opt_res = optimize.minimize(
```

```rust
// Recap: the linfa way — dataset, fit, predict, confusion matrix.

let dataset = iris();
let preds = MultiLogisticRegression::default().max_iterations(200).fit(&dataset).unwrap().predict(dataset.records());
let acc = preds.confusion_matrix(&dataset).unwrap().accuracy();
println!("__MARS_RESULT__={:?}", acc);
```

```text
(150, 4, [])
150
(0.97333336, 0.9733227)
[[-0.9006811702978091, 1.0320572244889552, -1.341272404759834, -1.3129767272601456],
 [-1.1430169111851105, -0.12495760117131033, -1.341272404759834, -1.3129767272601456]], shape=[2, 4], strides=[4, 1], layout=Cc (0x5), const ndim=2
150
(4, 3)
0.9733333333333334
0.97333336
```
