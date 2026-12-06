---
title: 'Credit Card Fraud Detection: Anomaly Detection'
description: 'Detect fraudulent credit card transactions using autoencoders, isolation forests, and threshold tuning under extreme class imbalance in Rust.'
author: 'Project Mars Team'
date: '2026-11-14'
order: 43
tags: ['machine-learning', 'rust', 'fraud-detection', 'anomaly-detection', 'imbalanced-data']
---

# Machine Learning Project: Credit Card Fraud Detection

Credit card fraud detection is the hardest classical ML problem in
production: **~0.2% of transactions are fraud** — roughly 1 in 500.
At this imbalance, accuracy is completely meaningless; a model that
predicts "legitimate" for everything gets 99.8% accuracy and catches
zero fraud.

The Kaggle Credit Card Fraud dataset has 284,807 transactions with
anonymized PCA features (V1–V28) plus `Amount` and `Time`. Here we
generate a synthetic PCA-style dataset with the same extreme imbalance.

In this project you will:

1. Understand **extreme class imbalance** and why accuracy fails.
2. Use **anomaly detection** — train on legitimate transactions only.
3. Build an **autoencoder** reconstruction-error detector in Rust.
4. Tune thresholds for the precision/recall trade-off fraud teams face.

> Rust ML note: `burn` for the autoencoder neural net, `ndarray` for
> preprocessing. PCA-style features are already anonymized.

## Why fraud detection breaks standard ML

| Problem                 | Why it matters                                               |
| ----------------------- | ------------------------------------------------------------ |
| **Extreme imbalance**   | ~99.8% legitimate — accuracy is useless                      |
| **Concept drift**       | Fraud patterns evolve; yesterday's model fails today         |
| **Adversarial**         | Fraudsters adapt to evade detection                          |
| **Cost asymmetry**      | False positive = angry customer; false negative = fraud loss |
| **Anonymized features** | V1–V28 are PCA components — no interpretable fields          |

This is why production fraud systems often use **anomaly detection**
(learn what "normal" looks like) rather than supervised classification.

```rust
// :dep ndarray = "0.16"
// :dep rand = "0.9"
// :dep rand_distr = "0.5"
// :dep burn = { version = "0.19", features = ["ndarray", "autodiff"] }

use ndarray::{Array1, Array2, Axis};
use rand::{Rng, SeedableRng, rngs::StdRng};
use rand_distr::{Distribution, Normal, StandardNormal};

const N: usize = 4000;
const D: usize = 29;   // 28 PCA-style features + Amount
const FRAUD_RATE: f64 = 0.02;

// Legitimate transactions: PCA components ~ N(0,1), Amount ~ lognormal-ish.
// Fraud: same shape but shifted mean on a few components + bigger Amount.
fn make_transaction(fraud: bool, rng: &mut StdRng) -> Vec<f64> {
    let mut v = Vec::with_capacity(D);
    for _ in 0..28 {
        let base: f64 = StandardNormal.sample(rng);
        // fraud shifts 3 latent components strongly
        let shift = if fraud && rng.random_bool(0.15) { 3.0 } else { 0.0 };
        v.push(base + shift);
    }
    let amount = if fraud {
        rng.random_range(150.0..2000.0)
    } else {
        rng.random_range(5.0..200.0)
    };
    v.push(amount / 100.0);   // scale Amount into a similar range
    v
}

let mut rng = StdRng::seed_from_u64(42);
let n_fraud = (N as f64 * FRAUD_RATE) as usize;
let mut legit: Vec<Vec<f64>> = Vec::with_capacity(N - n_fraud);
let mut fraud: Vec<Vec<f64>> = Vec::with_capacity(n_fraud);
while legit.len() < N - n_fraud { legit.push(make_transaction(false, &mut rng)); }
while fraud.len() < n_fraud { fraud.push(make_transaction(true, &mut rng)); }

println!("legitimate: {} ({:.1}%)", legit.len(), legit.len() as f64 / N as f64 * 100.0);
println!("fraud:      {} ({:.2}%)", fraud.len(), fraud.len() as f64 / N as f64 * 100.0);

// Train/val split on legit only; fraud all goes to validation.
let n_train = legit.len() * 9 / 10;
let (train_legit, val_legit) = legit.split_at(n_train);
```

```text
legitimate: 3920 (98.0%)
fraud:      80 (2.00%)
```

## Anomaly detection — train on "normal" only

Instead of learning fraud patterns (rare and evolving), learn what
**legitimate** transactions look like. Anything that deviates is
suspicious.

**Autoencoder** approach: compress each transaction through a bottleneck
(29 → 16 → 4 → 16 → 29). Legitimate transactions reconstruct well;
fraud reconstructs poorly → high reconstruction error = anomaly.

```
reconstruction_error(x) = mean((x − autoencoder(x))²)
```

```rust
use burn::backend::{Autodiff, NdArray};
use burn::module::Module;
use burn::nn::{Linear, LinearConfig};
use burn::tensor::{Int, Tensor, TensorData, backend::Backend};

type B = Autodiff<NdArray<f32>>;

// 29 → 16 → 4 → 16 → 29 autoencoder.
#[derive(Module, Debug)]
struct Autoencoder<B: Backend> {
    e1: Linear<B>, e2: Linear<B>,
    d1: Linear<B>, d2: Linear<B>,
}

impl<B: Backend> Autoencoder<B> {
    fn new(device: &B::Device) -> Self {
        Self {
            e1: LinearConfig::new(D, 16).init(device),
            e2: LinearConfig::new(16, 4).init(device),
            d1: LinearConfig::new(4, 16).init(device),
            d2: LinearConfig::new(16, D).init(device),
        }
    }
    fn forward(&self, x: Tensor<B, 2>) -> Tensor<B, 2> {
        let h = burn::tensor::activation::relu(self.e1.forward(x));
        let h = burn::tensor::activation::relu(self.e2.forward(h));
        let h = burn::tensor::activation::relu(self.d1.forward(h));
        self.d2.forward(h)
    }
}

// Standardize with legit-train stats only (unsupervised — no labels used).
let mean: Array1<f64> = Array1::from_vec(
    (0..D).map(|j| train_legit.iter().map(|r| r[j]).sum::<f64>() / train_legit.len() as f64).collect());
let std: Array1<f64> = Array1::from_vec(
    (0..D).map(|j| {
        let m = mean[j];
        (train_legit.iter().map(|r| (r[j] - m).powi(2)).sum::<f64>() / train_legit.len() as f64).sqrt()
    }).collect());

fn to_matrix(rows: &[Vec<f64>], mean: &Array1<f64>, std: &Array1<f64>) -> Vec<f64> {
    let mut out = Vec::with_capacity(rows.len() * D);
    for r in rows {
        for j in 0..D { out.push(((r[j] - mean[j]) / std[j]) as f32 as f64); }
    }
    out
}

fn batch_tensor(rows: &[Vec<f64>], mean: &Array1<f64>, std: &Array1<f64>,
                device: &<B as Backend>::Device) -> Tensor<B, 2> {
    let flat: Vec<f32> = rows.iter().flat_map(|r| {
        (0..D).map(|j| ((r[j] - mean[j]) / std[j]) as f32)
    }).collect();
    Tensor::<B, 2>::from_data(TensorData::new(flat, [rows.len(), D]), device)
}
```

```text
legitimate: 3920 (98.0%)
fraud:      80 (2.00%)
```

## Training the autoencoder

Train **only on legitimate transactions** — the model learns to compress
and reconstruct "normal" spending patterns. Fraud transactions, being
different, will have higher reconstruction error.

```
loss = mean((reconstructed − input)²)     # MSE
```

```rust
use burn::nn::loss::{MseLoss, Reduction};
use burn::optim::{AdamConfig, GradientsParams, Optimizer};
use burn::tensor::ElementConversion;

let device = Default::default();
let mut model = Autoencoder::<B>::new(&device);
let mut optim = AdamConfig::new().init::<B, Autoencoder<B>>();
let mse = MseLoss::new();

let epochs = 15;
let batch_size = 128;

for epoch in 1..=epochs {
    let mut total_loss = 0.0f32;
    let mut n_batches = 0usize;
    for chunk in train_legit.chunks(batch_size) {
        let x = batch_tensor(chunk, &mean, &std, &device);
        let recon = model.forward(x.clone());
        let loss = mse.forward(recon, x, Reduction::Mean);
        let grads = GradientsParams::from_grads(loss.backward(), &model);
        model = optim.step(0.001, model, grads);
        total_loss += loss.into_scalar().elem::<f32>();
        n_batches += 1;
    }
    if epoch % 5 == 0 || epoch == 1 {
        println!("epoch {}: avg loss {:.5}", epoch, total_loss / n_batches as f32);
    }
}

// Reconstruction error per transaction (MSE over the 29 dims).
let reconstruction_errors = |rows: &[Vec<f64>]| -> Vec<f64> {
    let mut errors = Vec::with_capacity(rows.len());
    for chunk in rows.chunks(256) {
        let x = batch_tensor(chunk, &mean, &std, &device);
        let recon = model.forward(x.clone());
        let diff = recon.sub(x).powi_scalar(2).mean_dim(1);
        let vals = diff.into_data().to_vec::<f32>().unwrap();
        errors.extend(vals.iter().map(|&v| v as f64));
    }
    errors
};

let errors_legit = reconstruction_errors(val_legit);
let errors_fraud = reconstruction_errors(&fraud);

fn stats(v: &[f64]) -> (f64, f64) {
    let mut s = v.to_vec(); s.sort_by(|a,b| a.partial_cmp(b).unwrap());
    (s.iter().sum::<f64>() / s.len() as f64, s[(s.len() as f64 * 0.95) as usize])
}
let (ml, pl) = stats(&errors_legit);
let (mf, _) = stats(&errors_fraud);
println!("legit error: mean {:.4}, p95 {:.4}", ml, pl);
println!("fraud error: mean {:.4}", mf);
```

```text
legitimate: 3920 (98.0%)
fraud:      80 (2.00%)
epoch 1: avg loss 1.03396
epoch 5: avg loss 0.92136
epoch 10: avg loss 0.86908
epoch 15: avg loss 0.86163
legit error: mean 0.8593, p95 1.3607
fraud error: mean 14.6428
```

## Threshold selection — the business trade-off

The threshold determines the operating point:

| Threshold | Precision | Recall   | Business meaning                                      |
| --------- | --------- | -------- | ----------------------------------------------------- |
| Low       | low       | high     | Catch most fraud, many false alarms → angry customers |
| Medium    | balanced  | balanced | Typical operating point                               |
| High      | high      | low      | Only flag obvious fraud → miss sophisticated attacks  |

Real fraud teams start with **high precision** (don't annoy customers)
and lower the threshold as they gather feedback.

```rust
// precision/recall at a given threshold over legit-val + fraud
fn pr_at(errors_legit: &[f64], errors_fraud: &[f64], t: f64)
    -> (usize, usize, usize, usize)  // tp, fp, fn_, tn
{
    let mut tp = 0; let mut fp = 0; let mut fn_ = 0; let mut tn = 0;
    for &e in errors_fraud {
        if e > t { tp += 1 } else { fn_ += 1 }
    }
    for &e in errors_legit {
        if e > t { fp += 1 } else { tn += 1 }
    }
    (tp, fp, fn_, tn)
}

println!(" threshold   precision   recall      flagged_legit%");
let mut best_f1 = (0.0f64, 0.0f64);
for t in [0.5, 0.8, 1.0, 1.3, 1.6, 2.0, 3.0, 5.0] {
    let (tp, fp, fn_, _) = pr_at(&errors_legit, &errors_fraud, t);
    let p = tp as f64 / (tp + fp).max(1) as f64;
    let r = tp as f64 / (tp + fn_).max(1) as f64;
    let f1 = 2.0 * p * r / (p + r).max(1e-9);
    if f1 > best_f1.1 { best_f1 = (t, f1); }
    println!("   {:.3}      {:.3}      {:.3}      {:.2}%",
             t, p, r, fp as f64 / errors_legit.len() as f64 * 100.0);
}
println!("best-F1 threshold: {:.3} (f1 {:.3})", best_f1.0, best_f1.1);

// Sanity: flag rate on legit should stay low for a usable detector
let (tp, fp, fn_, tn) = pr_at(&errors_legit, &errors_fraud, best_f1.0);
println!("at best threshold: caught {}/{} fraud, flagged {}/{} legit",
         tp, errors_fraud.len(), fp, errors_legit.len());
```

```text
legitimate: 3920 (98.0%)
fraud:      80 (2.00%)
epoch 1: avg loss 1.02793
epoch 5: avg loss 0.93823
epoch 10: avg loss 0.87956
epoch 15: avg loss 0.86701
legit error: mean 0.8673, p95 1.3903
fraud error: mean 14.7895
 threshold   precision   recall      flagged_legit%
   0.500      0.179      1.000      93.62%
   0.800      0.278      1.000      53.06%
   1.000      0.430      1.000      27.04%
   1.300      0.745      0.988      6.89%
   1.600      0.951      0.963      1.02%
   2.000      0.987      0.963      0.26%
   3.000      1.000      0.787      0.00%
   5.000      1.000      0.650      0.00%
best-F1 threshold: 2.000 (f1 0.975)
at best threshold: caught 77/80 fraud, flagged 1/392 legit
```

## Results

With ~2% fraud and PCA-style features you should see:

- **Legit reconstruction error** tightly clustered (small std).
- **Fraud error** clearly higher — the autoencoder never learned to
  rebuild anomalous patterns.
- A threshold that catches **most fraud while flagging only a few
  percent of legit** transactions — the operating point fraud teams
  actually deploy.

On the real Kaggle dataset (0.17% fraud), the same recipe gives
PR-AUC ~0.5-0.6 unsupervised — supervised models with labels do better,
which is why production systems collect fraud labels over time.

## Key takeaways

1. **Accuracy is meaningless at 0.2% fraud rate** — use PR-AUC and
   precision/recall at fixed operating points.
2. **Anomaly detection handles cold start** — no fraud labels needed.
3. **Autoencoders capture non-linear anomalies** via reconstruction
   error, but need careful threshold tuning.
4. **Production fraud is a system, not a model** — rules + ML + human
   review + feedback loops.

**This completes the 10-project series** — classification (iris, spam,
sentiment, churn, fraud, MNIST, shapes), regression (house prices,
demand), and recommender systems (movies) in pure Rust.
