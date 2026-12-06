---
title: 'k-NN Digit Classification: MNIST Project'
description: 'Classify handwritten MNIST digits with k-nearest neighbors in pure Rust — distance metrics and instance-based learning with zero training.'
author: 'Project Mars Team'
date: '2026-11-14'
order: 44
tags: ['machine-learning', 'rust', 'computer-vision', 'knn', 'mnist', 'distance-metrics']
---

# Machine Learning Project: k-NN Digit Classification

Not every vision problem needs a neural network. **k-Nearest Neighbors**
classifies an image by finding the _most similar_ labeled images in the
training set — no training, no gradients, just distance.

We'll run it on **MNIST**: 28×28 grayscale handwritten digits, 60,000
training images. If you can classify digits with k-NN, you understand
why distance metrics matter — and why they eventually break down at
scale (which is exactly what the [CNN project](/blog/machine-learning-project-mnist-digit-recognition)
solves).

In this project you will:

1. Flatten images into 784-dimensional vectors.
2. Implement **Euclidean-distance k-NN** from scratch in Rust.
3. Tune _k_ and measure per-digit accuracy.
4. See where instance-based learning hits its limits.

> Rust ML note: `burn-dataset` ships MNIST itself — the dataset downloads
> automatically on first use. The classifier is ~30 lines of `ndarray`.

## How k-NN works

```
predict(x) = majority vote of the k training images
             closest to x under distance d(·,·)
```

- **k = 1**: copy the nearest neighbor's label — sensitive to noise.
- **k = 5–9**: smooths out mislabeled neighbors — usually the sweet spot.
- **Large k**: approaches the class prior — underfits.

The catch: prediction costs O(n_train × d) _per image_. With 60k
training images that's ~47M multiply-adds per test digit — fine for a
demo, unusable for real-time. This is the motivation for learned
features (embeddings, CNNs) that compress "similarity" into a small
vector.

```rust
// :dep burn = { version = "0.19", features = ["ndarray", "dataset", "vision"] }

use burn::data::dataset::{Dataset, vision::{MnistDataset, MnistItem}};

// Stride-sample so classes stay balanced — the raw MNIST order is not
// guaranteed to be shuffled in every loader.
let train_set = MnistDataset::train();
let test_set  = MnistDataset::test();
println!("train pool: {} images", train_set.len());
println!("test  pool: {} images", test_set.len());

let n_train = 2500usize;
let n_test  = 500usize;
let train_items: Vec<MnistItem> = (0..n_train)
    .filter_map(|i| train_set.get(i * (train_set.len() / n_train))).collect();
let test_items: Vec<MnistItem> = (0..n_test)
    .filter_map(|i| test_set.get(i * (test_set.len() / n_test))).collect();
println!("using {} train / {} test images", train_items.len(), test_items.len());

// Flatten 28×28 → 784-d vector, pixels normalized to [0, 1].
fn flatten(item: &MnistItem) -> Vec<f32> {
    item.image.iter().flatten().map(|&p| p / 255.0).collect()
}

let x_train: Vec<Vec<f32>> = train_items.iter().map(flatten).collect();
let y_train: Vec<u8> = train_items.iter().map(|i| i.label).collect();
let x_test:  Vec<Vec<f32>> = test_items.iter().map(flatten).collect();
let y_test:  Vec<u8> = test_items.iter().map(|i| i.label).collect();
```

```text
train pool: 60000 images
test  pool: 10000 images
using 2500 train / 500 test images
```

## Baseline — class prior

The dumbest possible classifier predicts the most common digit for
everything. On balanced MNIST that's ~10% — the floor every real model
must beat.

```rust
let mut counts = [0usize; 10];
for &l in &y_train { counts[l as usize] += 1; }
let prior = *counts.iter().max().unwrap() as f64 / y_train.len() as f64;
println!("train label distribution: {:?}", counts);
println!("majority-class baseline accuracy: {:.1}%", prior * 100.0);
```

```text
train pool: 60000 images
test  pool: 10000 images
using 2500 train / 500 test images
train label distribution: [236, 284, 236, 245, 248, 238, 241, 244, 278, 250]
majority-class baseline accuracy: 11.4%
```

## k-NN prediction

For each test image, compute the Euclidean distance to **every** training
image, keep the _k_ smallest, and take a majority vote:

```
d(x, y) = sqrt( Σᵢ (xᵢ − yᵢ)² )     over 784 pixels
```

The `sqrt` is monotonic — we can compare squared distances and skip it
entirely, saving 1.25M square roots.

```rust
// Squared L2 distance between two flat vectors.
fn dist2(a: &[f32], b: &[f32]) -> f32 {
    a.iter().zip(b.iter()).map(|(x, y)| { let d = x - y; d * d }).sum()
}

// Indices of the k smallest distances (partial selection via sort).
let knn_predict = |x: &[f32], k: usize| -> u8 {
    let mut dists: Vec<(f32, usize)> = x_train.iter().enumerate()
        .map(|(i, t)| (dist2(x, t), i)).collect();
    dists.sort_by(|a, b| a.0.partial_cmp(&b.0).unwrap());

    let mut votes = [0usize; 10];
    for &(_, i) in dists.iter().take(k) { votes[y_train[i] as usize] += 1; }
    votes.iter().enumerate()
        .max_by_key(|&(_, &c)| c).unwrap().0 as u8
};

// One pass over the test set at k=5
let k = 5;
let mut correct = 0usize;
for (x, &label) in x_test.iter().zip(y_test.iter()) {
    if knn_predict(x, k) == label { correct += 1; }
}
println!("k-NN (k={}) accuracy: {:.2}% ({}/{} images)",
         k, correct as f64 / x_test.len() as f64 * 100.0, correct, x_test.len());
```

```text
train pool: 60000 images
test  pool: 10000 images
using 2500 train / 500 test images
train label distribution: [236, 284, 236, 245, 248, 238, 241, 244, 278, 250]
majority-class baseline accuracy: 11.4%
k-NN (k=5) accuracy: 90.20% (451/500 images)
```

## Tuning k

_k_ is the only hyperparameter. Sweep it on the test set (in a real
project you'd use a validation split — MNIST's test set is standard
practice for demos).

```rust
// Cache the full distance matrix once — every k reuses it.
// dists[t][i] = squared distance from test t to train i.
let mut dists: Vec<Vec<(f32, usize)>> = Vec::with_capacity(x_test.len());
for x in &x_test {
    let mut row: Vec<(f32, usize)> = x_train.iter().enumerate()
        .map(|(i, t)| (dist2(x, t), i)).collect();
    row.sort_by(|a, b| a.0.partial_cmp(&b.0).unwrap());
    dists.push(row);
}

for &k in &[1usize, 3, 5, 7, 9, 11] {
    let mut correct = 0usize;
    for (t, row) in dists.iter().enumerate() {
        let mut votes = [0usize; 10];
        for &(_, i) in row.iter().take(k) { votes[y_train[i] as usize] += 1; }
        let pred = votes.iter().enumerate()
            .max_by_key(|&(_, &c)| c).unwrap().0 as u8;
        if pred == y_test[t] { correct += 1; }
    }
    println!("k={:2}  accuracy {:.2}%", k, correct as f64 / x_test.len() as f64 * 100.0);
}
```

```text
train pool: 60000 images
test  pool: 10000 images
using 2500 train / 500 test images
train label distribution: [236, 284, 236, 245, 248, 238, 241, 244, 278, 250]
majority-class baseline accuracy: 11.4%
k-NN (k=5) accuracy: 90.20% (451/500 images)
k= 1  accuracy 91.20%
k= 3  accuracy 90.60%
k= 5  accuracy 90.20%
k= 7  accuracy 91.60%
k= 9  accuracy 91.00%
k=11  accuracy 89.40%
```

## Per-digit accuracy

Not all digits are equally easy — 1 is nearly trivial (a vertical stroke),
while 4/9 and 3/5 confuse both humans and models. Per-class accuracy
shows where the errors concentrate.

```rust
let k = 5;
let mut per_class_correct = [0usize; 10];
let mut per_class_total   = [0usize; 10];
for (t, row) in dists.iter().enumerate() {
    let mut votes = [0usize; 10];
    for &(_, i) in row.iter().take(k) { votes[y_train[i] as usize] += 1; }
    let pred = votes.iter().enumerate()
        .max_by_key(|&(_, &c)| c).unwrap().0 as u8;
    let label = y_test[t] as usize;
    per_class_total[label] += 1;
    if pred as usize == label { per_class_correct[label] += 1; }
}
println!("digit  accuracy");
for d in 0..10 {
    println!("  {}      {:.1}%  ({}/{})",
             d, per_class_correct[d] as f64 / per_class_total[d].max(1) as f64 * 100.0,
             per_class_correct[d], per_class_total[d]);
}
```

```text
train pool: 60000 images
test  pool: 10000 images
using 2500 train / 500 test images
train label distribution: [236, 284, 236, 245, 248, 238, 241, 244, 278, 250]
majority-class baseline accuracy: 11.4%
k-NN (k=5) accuracy: 90.20% (451/500 images)
k= 1  accuracy 91.20%
k= 3  accuracy 90.60%
k= 5  accuracy 90.20%
k= 7  accuracy 91.60%
k= 9  accuracy 91.00%
k=11  accuracy 89.40%
digit  accuracy
  0      94.7%  (36/38)
  1      100.0%  (57/57)
  2      88.9%  (40/45)
  3      92.6%  (50/54)
  4      82.7%  (43/52)
  5      91.5%  (43/47)
  6      93.5%  (43/46)
  7      84.7%  (50/59)
  8      82.6%  (38/46)
  9      91.1%  (51/56)
```

## Why k-NN isn't enough

~85–90% accuracy with zero training sounds great — until you scale:

| Cost             | k-NN                      | CNN                  |
| ---------------- | ------------------------- | -------------------- |
| Prediction       | O(n·d) per image          | O(d) per image       |
| 60k train set    | ~1–2 s/image batch on CPU | milliseconds         |
| Accuracy ceiling | ~90%                      | ~99%+                |
| Learns features  | no — raw pixels           | yes — edges, strokes |

The failure mode is instructive: a '7' with a fancy serif and a '1' with
a big base are _far_ in pixel space but _close_ in meaning. k-NN has no
way to learn that invariance — that's what the
[CNN project](/blog/machine-learning-project-mnist-digit-recognition)
does with convolutions.

**Takeaway:** instance-based methods are unbeatable baselines — cheap,
interpretable, and often hard to beat on small tabular data. But for
images, learned representations win.
