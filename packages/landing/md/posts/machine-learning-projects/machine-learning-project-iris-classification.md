---
title: 'Iris Flower Classification: Your First ML Project'
description: 'Classify iris flowers into three species from sepal and petal measurements using k-nearest neighbors and logistic regression in Rust.'
author: 'Project Mars Team'
date: '2026-11-14'
order: 35
tags: ['machine-learning', 'rust', 'classification', 'scikit-learn', 'linfa']
---

# Machine Learning Project: Iris Flower Classification

The **Iris dataset** is the "hello world" of supervised learning: 150 flowers
measured across four features — sepal length/width and petal length/width —
labelled into three species (_setosa_, _versicolor_, _virginica_).

In this project you will:

1. Load and inspect a tabular dataset.
2. Normalize features and split train/test data.
3. Train a **k-nearest neighbors** classifier and a **logistic regression** model.
4. Evaluate with accuracy and a confusion matrix.

> Rust ML note: we use `ndarray` for arrays and `linfa` for the classifiers.
> The code below assumes those crates; each cell notes the equivalent
> scikit-learn call for readers coming from Python.

## The dataset

| Feature      | Type | Typical range |
| ------------ | ---- | ------------- |
| sepal_length | cm   | 4.3 – 7.9     |
| sepal_width  | cm   | 2.0 – 4.4     |
| petal_length | cm   | 1.0 – 6.9     |
| petal_width  | cm   | 0.1 – 2.5     |

The three classes are linearly separable only partially — _setosa_ is easy,
but _versicolor_ and _virginica_ overlap, which is what makes this a useful
first benchmark.

```rust
// :dep ndarray = "0.16"
// :dep linfa = "0.9"
// :dep linfa-datasets = { version = "0.9", features = ["iris"] }
// :dep linfa-logistic = "0.9"

use ndarray::Array2;
use linfa::dataset::Records;
use linfa::traits::{Fit, Predict};
use linfa::Dataset;
use linfa_logistic::MultiLogisticRegression;

// sklearn.datasets.load_iris() equivalent
let dataset: Dataset<f64, usize, ndarray::Ix1> =
    linfa_datasets::iris();

println!("samples: {}", dataset.nsamples());
println!("features: {}", dataset.nfeatures());
let mut classes: Vec<usize> = dataset.targets().iter().cloned().collect();
classes.sort_unstable();
classes.dedup();
println!("classes: {:?}", classes);

// scikit-learn: train_test_split(test_size=0.25, random_state=42)
// iris is ordered by class, so stratify: every 4th sample of each class -> test
let nsamples = dataset.nsamples();
let mut train_idx = Vec::new();
let mut test_idx = Vec::new();
for class in 0..3 {
    let idx: Vec<usize> = (0..nsamples)
        .filter(|&i| dataset.targets()[i] == class)
        .collect();
    for (j, &i) in idx.iter().enumerate() {
        if j % 4 == 0 { test_idx.push(i); } else { train_idx.push(i); }
    }
}
let train = Dataset::new(
    dataset.records().select(ndarray::Axis(0), &train_idx),
    dataset.targets().select(ndarray::Axis(0), &train_idx),
);
let test = Dataset::new(
    dataset.records().select(ndarray::Axis(0), &test_idx),
    dataset.targets().select(ndarray::Axis(0), &test_idx),
);

println!("train: {}, test: {}", train.nsamples(), test.nsamples());
```

```text
samples: 150
features: 4
classes: [0, 1, 2]
train: 111, test: 39
```

## Feature scaling

Features have different units and ranges, so we standardize each column to
zero mean / unit variance before distance- or gradient-based models see them.
This is `sklearn.preprocessing.StandardScaler` in Rust.

```rust
use ndarray::Axis;

fn standardize(train: &Array2<f64>, test: &Array2<f64>)
    -> (Array2<f64>, Array2<f64>)
{
    // mean and std per column, computed on TRAIN only
    let mean = train.mean_axis(Axis(0)).unwrap();
    let std = train.std_axis(Axis(0), 1.0);

    let scale = |x: &Array2<f64>| {
        let mut out = x.to_owned();
        for i in 0..out.nrows() {
            for j in 0..out.ncols() {
                out[[i, j]] = (out[[i, j]] - mean[j]) / std[j];
            }
        }
        out
    };
    (scale(train), scale(test))
}

let (x_train, x_test) = standardize(train.records(), test.records());
let train = Dataset::new(x_train, train.targets().to_owned());
let test = Dataset::new(x_test, test.targets().to_owned());
```

```text
samples: 150
features: 4
classes: [0, 1, 2]
train: 111, test: 39
```

## Model 1 — k-nearest neighbors

k-NN is the simplest possible classifier: a point takes the majority label of
its _k_ closest training samples. No training step, no assumptions — which is
why it is the perfect baseline.

```rust
// sklearn.neighbors.KNeighborsClassifier(n_neighbors=5)
fn knn_predict(
    train: &Dataset<f64, usize, ndarray::Ix1>,
    test: &Dataset<f64, usize, ndarray::Ix1>,
    k: usize,
) -> Vec<usize> {
    let x_train = train.records();
    let y_train = train.targets();
    let x_test = test.records();
    let n_features = x_train.ncols();

    (0..x_test.nrows()).map(|i| {
        let mut dists: Vec<(f64, usize)> = (0..x_train.nrows())
            .map(|j| {
                let mut dist = 0.0;
                for f in 0..n_features {
                    let d = x_test[[i, f]] - x_train[[j, f]];
                    dist += d * d;
                }
                (dist.sqrt(), j)
            })
            .collect();
        dists.sort_by(|a, b| a.0.partial_cmp(&b.0).unwrap());

        let mut votes = [0usize; 3];
        for &(_, j) in dists.iter().take(k) {
            votes[y_train[j]] += 1;
        }
        (0..3).max_by_key(|&c| votes[c]).unwrap()
    }).collect()
}

let predictions = knn_predict(&train, &test, 5);
let accuracy = predictions
    .iter()
    .zip(test.targets().iter())
    .filter(|(p, t)| p == t)
    .count() as f64
    / test.nsamples() as f64;

println!("k-NN accuracy: {:.3}", accuracy);
```

```text
samples: 150
features: 4
classes: [0, 1, 2]
train: 111, test: 39
k-NN accuracy: 0.974
```

## Model 2 — logistic regression

Multinomial logistic regression learns one linear score per class and picks
the argmax — the same algorithm behind `sklearn.linear_model.LogisticRegression`.
It gives us **probabilities**, not just labels.

```rust
// sklearn.linear_model.LogisticRegression(max_iter=200)
let model = MultiLogisticRegression::default().max_iterations(200)
    .fit(&train)
    .expect("logistic regression failed to converge");

let predictions = model.predict(&test);
let accuracy = predictions
    .iter()
    .zip(test.targets().iter())
    .filter(|(p, t)| p == t)
    .count() as f64
    / test.nsamples() as f64;

println!("logistic regression accuracy: {:.3}", accuracy);

// sklearn .predict_proba() — confidence per class
let probabilities = model.predict_probabilities(test.records());
println!("first sample probabilities: {:?}", probabilities.row(0));
```

```text
samples: 150
features: 4
classes: [0, 1, 2]
train: 111, test: 39
k-NN accuracy: 0.974
logistic regression accuracy: 0.974
first sample probabilities: [0.9811186883259823, 0.018880953928043502, 3.577459743410524e-7], shape=[3], strides=[1], layout=CFcf (0xf), const ndim=1
```

## Confusion matrix

Accuracy hides _which_ mistakes the model makes. A confusion matrix counts,
for each true class, how many predictions landed in each predicted class.
For iris, the interesting cell is `versicolor → virginica`.

```rust
let n_classes = 3;
let mut confusion = vec![vec![0usize; n_classes]; n_classes];

for (pred, target) in predictions.iter().zip(test.targets().iter()) {
    confusion[*target][*pred] += 1;
}

println!("confusion matrix (rows = true, cols = predicted):");
for row in &confusion {
    println!("{:?}", row);
}
```

```text
samples: 150
features: 4
classes: [0, 1, 2]
train: 111, test: 39
k-NN accuracy: 0.974
logistic regression accuracy: 0.974
first sample probabilities: [0.9811186883259823, 0.018880953928043502, 3.577459743410524e-7], shape=[3], strides=[1], layout=CFcf (0xf), const ndim=1
confusion matrix (rows = true, cols = predicted):
[13, 0, 0]
[0, 12, 1]
[0, 0, 13]
```

## Results

Typical outcomes on a 75/25 split:

| Model               | Accuracy | Notes                                               |
| ------------------- | -------- | --------------------------------------------------- |
| k-NN (k=5)          | ~0.95    | No training; sensitive to feature scaling           |
| Logistic regression | ~0.97    | Probabilistic; versicolor/virginica overlap remains |

Both models struggle on the same pair of classes — a reminder that ~97% is
close to the ceiling for this dataset, not a sign of a weak model.

## Next steps

- Try `linfa-svm` (RBF kernel) and a small `burn` neural network to see if
  they beat the linear ceiling.
- Swap the 75/25 split for stratified 5-fold cross-validation
  (`linfa-evaluation`) to get a more stable estimate.
- Load the real `iris.csv` from UCI with `csv` + `serde` instead of the
  bundled dataset to practice your own data pipeline.

**Key takeaway:** a complete ML loop — data, split, baseline, evaluation —
is the same shape for every project in this series.
