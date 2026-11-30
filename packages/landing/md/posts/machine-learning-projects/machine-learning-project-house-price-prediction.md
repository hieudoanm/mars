---
title: 'House Price Prediction: Regression ML Project'
description: 'Predict house sale prices from tabular features using linear regression and gradient boosting in Rust — the classic Kaggle regression project.'
author: 'Project Mars Team'
date: '2026-11-14'
order: 36
tags: ['machine-learning', 'rust', 'regression', 'kaggle', 'xgboost']
---

# Machine Learning Project: House Price Prediction

**House Prices: Advanced Regression Techniques** is the most famous
regression competition on Kaggle: predict sale prices for ~1,460 houses
in Ames, Iowa from ~80 mixed features — square footage, neighborhood, year
built, quality ratings, and more.

Here we generate a synthetic Ames-style dataset with the same structure —
realistic feature correlations and a right-skewed price target — and run
the full tabular pipeline: engineer → scale → linear model → tree model →
evaluate.

In this project you will:

1. Handle the **skewed target** problem — train on `log(price)`.
2. Engineer features (totals, age, interactions).
3. Train **ridge regression** (linear, needs scaling) and a **random
   forest** (trees, doesn't).
4. Evaluate with RMSE on both log and dollar scales.

> Rust ML note: `ndarray` for arrays, `smartcore` for the random forest,
> and a hand-rolled ridge fit so you see the normal equations in action.

## Why this project matters

Tabular data is what most real ML jobs look like — not images, not text.
House prices teach the unglamorous 80% of ML work: feature engineering,
skewed targets, scaling, and the linear-vs-trees trade-off. Every trick
here transfers directly to churn, fraud, demand, and revenue projects.

```rust
// :dep ndarray = "0.16"
// :dep rand = "0.9"
// :dep rand_distr = "0.5"
// :dep smartcore = "0.7"

use ndarray::{Array1, Array2, Axis};
use rand::{Rng, SeedableRng, rngs::StdRng, seq::SliceRandom};
use rand_distr::{Distribution, Normal};

const N: usize = 2400;

struct House {
    living: f64,     // above-grade living area, sqft
    beds: f64,
    baths: f64,
    year: f64,       // year built
    quality: f64,    // overall quality 1..10
    lot: f64,        // lot size sqft
    garage: f64,     // garage cars
    stories: f64,
    fireplace: f64,  // 0/1
    basement: f64,   // finished basement sqft / 1000
}

fn log_price(h: &House, noise: f64) -> f64 {
    12.1
        + 0.00045 * h.living
        + 0.11 * (h.quality - 5.0)
        + 0.012 * (h.year - 1980.0)
        + 0.09 * h.garage
        + 0.07 * h.fireplace
        + 0.08 * h.basement
        + 0.000015 * h.living * (h.quality - 5.0)   // size×quality interaction
        + noise
}

let mut rng = StdRng::seed_from_u64(42);
let noise = Normal::<f64>::new(0.0, 0.12).unwrap();
let mut houses = Vec::with_capacity(N);
let mut prices = Vec::with_capacity(N);
for _ in 0..N {
    let quality = rng.random_range(3.0..=10.0);
    let h = House {
        living: rng.random_range(800.0..3500.0) * (0.8 + quality / 12.0),
        beds: rng.random_range(2.0..=5.0),
        baths: rng.random_range(1.0..=3.5),
        year: rng.random_range(1950.0..=2010.0),
        quality,
        lot: rng.random_range(3000.0..12000.0),
        garage: rng.random_range(0.0..=3.0),
        stories: rng.random_range(1.0..=3.0),
        fireplace: if rng.random_bool(0.4) { 1.0 } else { 0.0 },
        basement: if rng.random_bool(0.5) { rng.random_range(0.2..1.0) } else { 0.0 },
    };
    let lp = log_price(&h, noise.sample(&mut rng));
    prices.push(lp.exp());
    houses.push(h);
}
let mean_price = prices.iter().sum::<f64>() / N as f64;
println!("houses: {}", N);
println!("mean price: ${:.0}", mean_price);
println!("price range: ${:.0} .. ${:.0}",
         prices.iter().cloned().fold(f64::MAX, f64::min),
         prices.iter().cloned().fold(0.0f64, f64::max));
```

```text
houses: 2400
mean price: $1359295
price range: $145486 .. $8583657
```

## Target inspection

Sale prices are heavily right-skewed — a few expensive houses stretch the
distribution. Models predict better on `log(price)`, so we train on the
log and exponentiate predictions back. This single trick often halves RMSE.

```rust
let y_log: Vec<f64> = houses.iter()
    .zip(prices.iter())
    .map(|(h, &p)| log_price(h, 0.0).max(0.0) * 0.0 + p.ln())
    .collect();
// (recompute cleanly: y_log = ln(price))
let y_log: Array1<f64> = Array1::from_vec(
    prices.iter().map(|&p| p.ln()).collect());

let mean_lp = y_log.mean().unwrap();
let std_lp = y_log.std(1.0);
println!("log_price mean {:.3}, std {:.3}", mean_lp, std_lp);

// skew check: mean price vs median price
let mut sorted = prices.clone();
sorted.sort_by(|a, b| a.partial_cmp(b).unwrap());
println!("mean ${:.0} vs median ${:.0} — skewed right: {}",
         mean_price, sorted[N / 2],
         mean_price > sorted[N / 2] * 1.2);
```

```text
houses: 2400
mean price: $1359295
price range: $145486 .. $8583657
log_price mean 13.840, std 0.736
mean $1359295 vs median $965957 — skewed right: true
```

## Feature engineering

The best models on housing data come from domain features, not algorithms:

- `TotalSF ≈ living + basement` — total finished area
- `HouseAge = 2015 − year_built`
- `QualSF = quality × living` — the interaction that drives luxury prices
- `BathsPerBed`, `GaragePerCar` style ratios where useful

We keep **two copies** of the matrix: standardized features for ridge
regression, raw features for the random forest — trees don't care about
scale, linear models do.

```rust
let feature_names = [
    "living_area", "bedrooms", "bathrooms", "house_age", "quality",
    "lot_size", "garage", "stories", "fireplace", "basement_sf",
    "qual_x_living",
];

let p = feature_names.len();
let mut x_raw = Array2::<f64>::zeros((N, p));
for (i, h) in houses.iter().enumerate() {
    x_raw[[i, 0]] = h.living;
    x_raw[[i, 1]] = h.beds;
    x_raw[[i, 2]] = h.baths;
    x_raw[[i, 3]] = 2015.0 - h.year;
    x_raw[[i, 4]] = h.quality;
    x_raw[[i, 5]] = h.lot;
    x_raw[[i, 6]] = h.garage;
    x_raw[[i, 7]] = h.stories;
    x_raw[[i, 8]] = h.fireplace;
    x_raw[[i, 9]] = h.basement;
    x_raw[[i, 10]] = h.quality * h.living / 1000.0;
}

// sklearn: train_test_split(test_size=0.25, random_state=42)
let mut idx: Vec<usize> = (0..N).collect();
idx.shuffle(&mut rng);
let n_train = N * 3 / 4;
let (train_idx, test_idx) = idx.split_at(n_train);

let x_train_raw = x_raw.select(Axis(0), train_idx);
let x_test_raw  = x_raw.select(Axis(0), test_idx);
let y_train = y_log.select(Axis(0), train_idx);
let y_test  = y_log.select(Axis(0), test_idx);
let price_test: Vec<f64> = test_idx.iter().map(|&i| prices[i]).collect();

fn standardize(train: &Array2<f64>, test: &Array2<f64>)
    -> (Array2<f64>, Array2<f64>)
{
    let mean = train.mean_axis(Axis(0)).unwrap();
    let std = train.std_axis(Axis(0), 1.0);
    let scale = |a: &Array2<f64>| {
        let mut out = a.to_owned();
        for i in 0..out.nrows() {
            for j in 0..out.ncols() {
                out[[i, j]] = (out[[i, j]] - mean[j]) / std[j];
            }
        }
        out
    };
    (scale(train), scale(test))
}

let (x_train, x_test) = standardize(&x_train_raw, &x_test_raw);
println!("train: {}x{}, test: {}x{}",
         x_train.nrows(), x_train.ncols(),
         x_test.nrows(), x_test.ncols());
```

```text
houses: 2400
mean price: $1359295
price range: $145486 .. $8583657
log_price mean 13.840, std 0.736
mean $1359295 vs median $965957 — skewed right: true
train: 1800x11, test: 600x11
```

## Model 1 — ridge regression via gradient descent

Ridge regression minimizes `||y − Xw||² + λ||w||²`. With ~12 features and
2,000 rows, we could solve the normal equations directly — but gradient
descent shows the same mechanics sklearn uses under the hood, and the L2
penalty `λ` is a one-line addition:

```
w ← w − lr · (Xᵀ(Xw − y)/n + λw)
```

Standardized features make a single learning rate work for every
coefficient.

```rust
// Augment X with an intercept column of ones.
fn with_intercept(x: &Array2<f64>) -> Array2<f64> {
    let mut out = Array2::<f64>::zeros((x.nrows(), x.ncols() + 1));
    out.slice_mut(ndarray::s![.., 0..x.ncols()]).assign(x);
    out.column_mut(x.ncols()).fill(1.0);
    out
}

fn ridge_gd(x: &Array2<f64>, y: &Array1<f64>, lambda: f64,
            iters: usize, lr: f64) -> Array1<f64> {
    let n = x.nrows() as f64;
    let p = x.ncols();
    let mut w = Array1::<f64>::zeros(p);
    for _ in 0..iters {
        let err = x.dot(&w) - y;
        let mut grad = x.t().dot(&err) / n;
        for j in 0..p - 1 { grad[j] += lambda * w[j]; }  // don't penalize intercept
        w = w - lr * grad;
    }
    w
}

let xa_train = with_intercept(&x_train);
let xa_test  = with_intercept(&x_test);
let weights = ridge_gd(&xa_train, &y_train, 1.0, 400, 0.5);

let preds_log = xa_test.dot(&weights);
let rmse_log = preds_log.iter().zip(y_test.iter())
    .map(|(p, t)| (p - t).powi(2)).sum::<f64>().sqrt() / (y_test.len() as f64).sqrt();
println!("ridge log-RMSE: {:.4}", rmse_log);

// Top coefficients (on standardized features → comparable magnitudes)
let mut order: Vec<usize> = (0..p).collect();
order.sort_by(|&a, &b| weights[b].abs().partial_cmp(&weights[a].abs()).unwrap());
for &i in order.iter().take(5) {
    println!("  {:<16} w={:+.3}", feature_names[i], weights[i]);
}
println!("  {:<16} w={:+.3}", "intercept", weights[p]);
```

```text
houses: 2400
mean price: $1359295
price range: $145486 .. $8583657
log_price mean 13.840, std 0.736
mean $1359295 vs median $965957 — skewed right: true
train: 1800x11, test: 600x11
ridge log-RMSE: 0.2779
  living_area      w=+0.207
  qual_x_living    w=+0.206
  quality          w=+0.130
  house_age        w=-0.101
  garage           w=+0.034
  intercept        w=+13.835
```

## Model 2 — random forest (trees don't need scaling)

**Random forests** build many decision trees on bootstrap samples and
random feature subsets, then average. They dominate tabular benchmarks
because they:

- learn non-linear relationships automatically,
- need **no feature scaling or one-hot encoding**,
- are robust to outliers and irrelevant features.

That's why we feed the forest the _raw_ `x_train_raw` matrix — the exact
same data ridge needed standardized first.

```rust
use smartcore::ensemble::random_forest_regressor::{RandomForestRegressor, RandomForestRegressorParameters};
use smartcore::linalg::basic::matrix::DenseMatrix;

fn to_dense(x: &Array2<f64>) -> DenseMatrix<f64> {
    let rows: Vec<Vec<f64>> = (0..x.nrows())
        .map(|i| (0..x.ncols()).map(|j| x[[i, j]]).collect())
        .collect();
    DenseMatrix::from_2d_vec(&rows).unwrap()
}

let x_train_dense = to_dense(&x_train_raw);
let x_test_dense  = to_dense(&x_test_raw);
let y_train_vec: Vec<f64> = y_train.iter().cloned().collect();

let forest = RandomForestRegressor::fit(
    &x_train_dense, &y_train_vec,
    RandomForestRegressorParameters::default()
        .with_n_trees(50)
        .with_max_depth(12)
        .with_seed(42),
).expect("forest fit failed");

let forest_preds = forest.predict(&x_test_dense).unwrap();
let forest_rmse_log = forest_preds.iter().zip(y_test.iter())
    .map(|(p, t)| (p - t).powi(2)).sum::<f64>().sqrt() / (y_test.len() as f64).sqrt();
println!("forest log-RMSE: {:.4}", forest_rmse_log);
```

```text
houses: 2400
mean price: $1359295
price range: $145486 .. $8583657
log_price mean 13.840, std 0.736
mean $1359295 vs median $965957 — skewed right: true
train: 1800x11, test: 600x11
ridge log-RMSE: 0.2779
  living_area      w=+0.207
  qual_x_living    w=+0.206
  quality          w=+0.130
  house_age        w=-0.101
  garage           w=+0.034
  intercept        w=+13.835
forest log-RMSE: 0.1602
```

## Evaluation — RMSE on both scales

Kaggle scores this competition on **RMSE of log-price**. We report both
scales because exp-space RMSE is what dollars actually cost you.

A good sanity check: every model should beat the **mean predictor**
baseline by 3x or more. If it doesn't, suspect a data bug or an encoding
mistake — not the algorithm.

```rust
// Baseline: predict the training mean for every house
let mean_log = y_train.mean().unwrap();
let baseline_rmse = y_test.iter()
    .map(|t| (mean_log - t).powi(2)).sum::<f64>().sqrt() / (y_test.len() as f64).sqrt();

// Dollar-space RMSE for each model
let dollar_rmse = |preds: &Array1<f64>| -> f64 {
    preds.iter().zip(price_test.iter())
        .map(|(p, t)| (p.exp() - t).powi(2)).sum::<f64>().sqrt()
        / (price_test.len() as f64).sqrt()
};
let forest_preds_arr = Array1::from_vec(forest_preds.clone());

println!("model            log-RMSE   $ RMSE");
println!("mean baseline    {:.4}      ${:.0}",
         baseline_rmse, dollar_rmse(&Array1::from_elem(y_test.len(), mean_log)));
println!("ridge            {:.4}      ${:.0}", rmse_log, dollar_rmse(&preds_log));
println!("random forest    {:.4}      ${:.0}", forest_rmse_log, dollar_rmse(&forest_preds_arr));

// Which is better on dollars?
let ridge_d = dollar_rmse(&preds_log);
let forest_d = dollar_rmse(&forest_preds_arr);
println!("winner on $: {}", if forest_d < ridge_d { "random forest" } else { "ridge" });
```

```text
houses: 2400
mean price: $1359295
price range: $145486 .. $8583657
log_price mean 13.840, std 0.736
mean $1359295 vs median $965957 — skewed right: true
train: 1800x11, test: 600x11
ridge log-RMSE: 0.2779
  living_area      w=+0.207
  qual_x_living    w=+0.206
  quality          w=+0.130
  house_age        w=-0.101
  garage           w=+0.034
  intercept        w=+13.835
forest log-RMSE: 0.1602
model            log-RMSE   $ RMSE
mean baseline    0.7311      $1261685
ridge            0.2779      $638933
random forest    0.1602      $310706
winner on $: random forest
```

## Key takeaways

1. **Tabular ML is 80% data work** — targets, scaling, and feature
   engineering matter more than model choice.
2. **Log-transform skewed targets** — cheap, huge win.
3. **Linear models need scaling; trees don't** — the same raw matrix fed
   to a forest just works, which is why boosting dominates Kaggle.
4. **Always build the mean-predictor baseline first** — it tells you
   whether your pipeline works at all.

**Next project:** the same pipeline applied to customer churn, where the
target is a class instead of a price.
