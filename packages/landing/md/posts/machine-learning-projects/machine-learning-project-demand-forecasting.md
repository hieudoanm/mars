---
title: "Sales title: "Machine Learning Project: Sales & Demand Forecasting" Demand Forecasting: Time Series Project"
description: "Forecast retail sales time series using moving averages, exponential smoothing, and ARIMA-style models in Rust."
author: "Project Mars Team"
date: "2026-11-14"
order: 41
tags: ["machine-learning", "rust", "time-series", "forecasting", "stats"]
---

# Machine Learning Project: Sales & Demand Forecasting

Demand forecasting answers: _how much of each product will we sell next
week?_ It's the ML problem behind inventory planning, staffing, and
pricing — and it looks deceptively simple until you meet real data with
seasonality, trends, and promotions.

We generate a synthetic daily retail series with the same structure as
production data: weekly seasonality, a slow trend, annual cycles,
promotions, and noise.

In this project you will:

1. Understand **time series components**: trend, seasonality, noise.
2. Build **moving averages** and **exponential smoothing** baselines.
3. Implement a simple **ARIMA-style** model (AR + I + MA).
4. Evaluate with RMSE and MASE — the honest time-series metrics.

> Rust ML note: pure `ndarray` — no time-series crate needed for the
> core ideas.

## Time series anatomy

Every sales series decomposes into:

```
sales(t) = trend(t) + seasonal(t) + residual(t)
```

- **Trend**: long-term growth or decline
- **Seasonality**: repeating weekly/yearly patterns (weekend spikes,
  holiday rushes)
- **Residual**: promotions, weather, one-off events — the unpredictable part

```rust
// :dep ndarray = "0.16"
// :dep rand = "0.9"
// :dep rand_distr = "0.5"

use ndarray::{s, Array1, Array2};
use rand::{Rng, SeedableRng, rngs::StdRng};
use rand_distr::{Distribution, Normal};

const DAYS: usize = 730;   // two years of daily sales

// Weekly pattern: Sat/Sun high, Mon low — index by day-of-week.
fn weekly_factor(dow: usize) -> f64 {
    match dow { 5 => 420.0, 6 => 380.0, 0 => -180.0, _ => 0.0 }
}

let mut rng = StdRng::seed_from_u64(42);
let noise = Normal::<f64>::new(0.0, 55.0).unwrap();
let mut y = Vec::with_capacity(DAYS);
for t in 0..DAYS {
    let trend = 0.35 * t as f64;               // slow growth
    let annual = 90.0 * (2.0 * std::f64::consts::PI * t as f64 / 365.0).sin();
    let mut promo = 0.0;
    if rng.random_bool(0.02) { promo = rng.random_range(500.0..1500.0); }  // promo days
    let v = 800.0 + trend + annual + weekly_factor(t % 7) + promo + noise.sample(&mut rng);
    y.push(v.max(0.0));
}
let y = Array1::from_vec(y);

println!("{} days, mean {:.0} units/day", y.len(), y.mean().unwrap());
println!("min {:.0}, max {:.0}", y.iter().cloned().fold(f64::INFINITY, f64::min),
         y.iter().cloned().fold(f64::NEG_INFINITY, f64::max));
```

```text
730 days, mean 1034 units/day
min 540, max 2626
```

## Visualize before modeling

Always plot the series first. Look for:

- **Trend**: is sales growing/declining over months?
- **Seasonality**: weekly dips (Mondays), annual peaks (December)?
- **Outliers**: promotion days, stockouts, data errors.

No plotting crate needed — an ASCII sparkline shows the shape.

```rust
fn sparkline(values: &[f64], width: usize) -> String {
    let chars = ['▁','▂','▃','▄','▅','▆','▇','█'];
    let min = values.iter().cloned().fold(f64::INFINITY, f64::min);
    let max = values.iter().cloned().fold(f64::NEG_INFINITY, f64::max);
    let range = (max - min).max(1e-9);
    values.iter().take(width).map(|&v| {
        let idx = ((v - min) / range * 7.0) as usize;
        chars[idx.min(7)]
    }).collect()
}

// Resample to weekly totals
let weekly: Vec<f64> = y.to_vec().chunks(7).map(|w| w.iter().sum()).collect();
println!("weekly sales ({} weeks):", weekly.len());
println!("{}", sparkline(&weekly, 80));

// Day-of-week averages — the weekly seasonality in numbers
let mut dow_means = [0.0f64; 7];
let mut dow_counts = [0usize; 7];
for (i, &v) in y.iter().enumerate() {
    dow_means[i % 7] += v;
    dow_counts[i % 7] += 1;
}
for d in 0..7 {
    println!("dow {}: mean {:.0}", d, dow_means[d] / dow_counts[d] as f64);
}
```

```text
730 days, mean 1034 units/day
min 540, max 2626
weekly sales (105 weeks):
▄▅▅▅▅▅▅▅▅▅▆▅▆▅▅▅▅▅▅▅▅▅▅▅▆▅▅▆▄▄▄▄▄▄▄▄▅▅▄▄▅▅▄▅▄▅▅▆▅▅▅▅▅▅▅▅▅▅▅▆▆▆▆▆▆▆▆█▆▆▆▆▅▆▆▆▇▅▆▆
dow 0: mean 772
dow 1: mean 956
dow 2: mean 931
dow 3: mean 961
dow 4: mean 938
dow 5: mean 1357
dow 6: mean 1325
```

## Baseline 1 — moving average

The simplest forecaster: predict tomorrow = mean of last _k_ days.

- **SMA(7)**: smooths noise, lags on trends
- **EMA(α)**: exponentially weighted — recent days count more

These are your baselines. Any fancy model must beat them.

```rust
fn moving_average(y: &Array1<f64>, window: usize) -> Vec<f64> {
    (window..y.len()).map(|i| {
        y.slice(s![i-window..i]).mean().unwrap()
    }).collect()
}

fn ema(y: &Array1<f64>, alpha: f64) -> Vec<f64> {
    let mut out = vec![y[0]];
    for i in 1..y.len() {
        out.push(alpha * y[i] + (1.0 - alpha) * out[i-1]);
    }
    out[1..].to_vec()
}

// One-step-ahead predictions on the last 30 days
let test_start = y.len() - 30;
let actual: Vec<f64> = (test_start..y.len()).map(|i| y[i]).collect();

let sma_all = moving_average(&y, 7);
let sma_preds: Vec<f64> = (0..30).map(|i| sma_all[sma_all.len()-30+i]).collect();

let ema_all = ema(&y, 0.3);
let ema_preds: Vec<f64> = (0..30).map(|i| ema_all[ema_all.len()-30+i]).collect();

fn rmse(preds: &[f64], actual: &[f64]) -> f64 {
    (preds.iter().zip(actual).map(|(p,a)| (p-a).powi(2)).sum::<f64>()
     / actual.len() as f64).sqrt()
}
fn mae(preds: &[f64], actual: &[f64]) -> f64 {
    preds.iter().zip(actual).map(|(p,a)| (p-a).abs()).sum::<f64>()
     / actual.len() as f64
}
println!("SMA-7 RMSE: {:.1}  MAE: {:.1}", rmse(&sma_preds, &actual), mae(&sma_preds, &actual));
println!("EMA   RMSE: {:.1}  MAE: {:.1}", rmse(&ema_preds, &actual), mae(&ema_preds, &actual));
```

```text
730 days, mean 1034 units/day
min 540, max 2626
weekly sales (105 weeks):
▄▅▅▅▅▅▅▅▅▅▆▅▆▅▅▅▅▅▅▅▅▅▅▅▆▅▅▆▄▄▄▄▄▄▄▄▅▅▄▄▅▅▄▅▄▅▅▆▅▅▅▅▅▅▅▅▅▅▅▆▆▆▆▆▆▆▆█▆▆▆▆▅▆▆▆▇▅▆▆
dow 0: mean 772
dow 1: mean 956
dow 2: mean 931
dow 3: mean 961
dow 4: mean 938
dow 5: mean 1357
dow 6: mean 1325
SMA-7 RMSE: 228.7  MAE: 194.7
EMA   RMSE: 181.1  MAE: 144.7
```

## Baseline 2 — seasonal naive

If your data has weekly seasonality, the best simple forecast is often
**"same day last week"**: predict Monday = last Monday's sales. This
captures the weekly pattern that moving averages smooth away.

```rust
// Seasonal naive: forecast t as y[t-7]
let seasonal_preds: Vec<f64> = (test_start..y.len())
    .map(|i| y[i - 7])
    .collect();

println!("seasonal-naive RMSE: {:.1}  MAE: {:.1}",
         rmse(&seasonal_preds, &actual), mae(&seasonal_preds, &actual));

// For daily retail data, seasonal-naive usually beats SMA/EMA
// because it preserves the day-of-week pattern — and it becomes the
// denominator of MASE below.
```

```text
730 days, mean 1034 units/day
min 540, max 2626
weekly sales (105 weeks):
▄▅▅▅▅▅▅▅▅▅▆▅▆▅▅▅▅▅▅▅▅▅▅▅▆▅▅▆▄▄▄▄▄▄▄▄▅▅▄▄▅▅▄▅▄▅▅▆▅▅▅▅▅▅▅▅▅▅▅▆▆▆▆▆▆▆▆█▆▆▆▆▅▆▆▆▇▅▆▆
dow 0: mean 772
dow 1: mean 956
dow 2: mean 931
dow 3: mean 961
dow 4: mean 938
dow 5: mean 1357
dow 6: mean 1325
SMA-7 RMSE: 228.7  MAE: 194.7
EMA   RMSE: 181.1  MAE: 144.7
seasonal-naive RMSE: 148.2  MAE: 74.0
```

## ARIMA-style model

**ARIMA(p,d,q)** decomposes forecasting into three parts:

- **AR(p)**: predict from _p_ past values — `y_t = c + φ₁y_{t-1} + ...`
- **I(d)**: integrate _d_ times to remove trend — work on differences
- **MA(q)**: model shocks from _q_ past forecast errors

A full ARIMA fit needs MLE. We'll use a simplified **AR(2) on
differenced, deseasonalized data** solved by least squares — no external
solver needed, just Gaussian elimination on the normal equations.

```rust
// Deseasonalize: subtract day-of-week means
let mut dow_means = [0.0f64; 7];
let mut dow_counts = [0usize; 7];
for (i, &v) in y.iter().enumerate() {
    dow_means[i % 7] += v;
    dow_counts[i % 7] += 1;
}
for d in 0..7 { dow_means[d] /= dow_counts[d] as f64; }
let deseasonalized: Vec<f64> = y.iter().enumerate()
    .map(|(i, &v)| v - dow_means[i % 7])
    .collect();

// Solve A x = b by Gauss-Jordan elimination (no linalg crate needed).
fn solve(a: &Array2<f64>, b: &Array1<f64>) -> Array1<f64> {
    let n = b.len();
    let mut m = Array2::<f64>::zeros((n, n + 1));
    m.slice_mut(s![.., 0..n]).assign(a);
    m.column_mut(n).assign(b);
    for col in 0..n {
        let mut piv = col;
        for r in col + 1..n {
            if m[[r, col]].abs() > m[[piv, col]].abs() { piv = r; }
        }
        if piv != col {
            for c in 0..=n { let t = m[[col, c]]; m[[col, c]] = m[[piv, c]]; m[[piv, c]] = t; }
        }
        let d = m[[col, col]];
        for r in 0..n {
            if r != col {
                let f = m[[r, col]] / d;
                for c in col..=n { m[[r, c]] -= f * m[[col, c]]; }
            }
        }
    }
    (0..n).map(|i| m[[i, n]] / m[[i, i]]).collect()
}

// AR(2) on differences: Δy_t = c + φ₁Δy_{t-1} + φ₂Δy_{t-2}
fn ar_fit(series: &[f64], p: usize) -> Vec<f64> {
    // row i predicts the diff ending at index base+p; base>=1 keeps
    // every lag index >= 0
    let n = series.len() - p - 1;
    let mut x = Array2::<f64>::zeros((n, p + 1));
    let mut target = Array1::<f64>::zeros(n);
    for i in 0..n {
        let base = i + 1;
        x[[i, 0]] = 1.0;
        for lag in 1..=p {
            x[[i, lag]] = series[base + p - lag] - series[base + p - lag - 1];
        }
        target[i] = series[base + p] - series[base + p - 1];
    }
    solve(&x.t().dot(&x), &x.t().dot(&target)).to_vec()
}

let coefs = ar_fit(&deseasonalized, 2);
println!("AR(2) coefficients: {:?}", coefs);
```

```text
730 days, mean 1034 units/day
min 540, max 2626
weekly sales (105 weeks):
▄▅▅▅▅▅▅▅▅▅▆▅▆▅▅▅▅▅▅▅▅▅▅▅▆▅▅▆▄▄▄▄▄▄▄▄▅▅▄▄▅▅▄▅▄▅▅▆▅▅▅▅▅▅▅▅▅▅▅▆▆▆▆▆▆▆▆█▆▆▆▆▅▆▆▆▇▅▆▆
dow 0: mean 772
dow 1: mean 956
dow 2: mean 931
dow 3: mean 961
dow 4: mean 938
dow 5: mean 1357
dow 6: mean 1325
SMA-7 RMSE: 228.7  MAE: 194.7
EMA   RMSE: 181.1  MAE: 144.7
seasonal-naive RMSE: 148.2  MAE: 74.0
AR(2) coefficients: [0.8251310206139196, -0.6867950226463638, -0.33496287917533857]
```

## Forecasting with the AR model

Once you have coefficients, forecast iteratively:

```
ŷ_{t+1} = ŷ_t + c + φ₁(ŷ_t − ŷ_{t−1}) + φ₂(ŷ_{t−1} − ŷ_{t−2})
```

Then **re-seasonalize**: add back the day-of-week component.
For multi-step forecasts, errors compound — that's why horizon matters.

```rust
fn ar_forecast(history: &[f64], coefs: &[f64], horizon: usize) -> Vec<f64> {
    let p = coefs.len() - 1;
    let mut buf = history.to_vec();
    let mut preds = Vec::with_capacity(horizon);
    for _ in 0..horizon {
        let n = buf.len();
        let mut pred = coefs[0];
        for lag in 1..=p {
            pred += coefs[lag] * (buf[n - lag] - buf[n - lag - 1]);
        }
        let next = buf[n - 1] + pred;
        preds.push(next);
        buf.push(next);
    }
    preds
}

// One-step AR forecasts over the test window for fair comparison
let hist_des: Vec<f64> = deseasonalized[..test_start].to_vec();
let mut ar_preds = Vec::with_capacity(30);
for i in test_start..y.len() {
    let h = &hist_des[..hist_des.len() - (y.len() - i)];
    let mut b = hist_des[..test_start].to_vec();
    for p in ar_preds.iter() { b.push(*p); }
    let c = ar_fit(&b, 2);
    let fc = ar_forecast(&b[b.len()-40..], &c, 1);
    ar_preds.push(fc[0]);
}
// reseasonalize: add dow mean for each forecast day
let ar_preds: Vec<f64> = ar_preds.iter().enumerate()
    .map(|(k, &v)| v + dow_means[(test_start + k) % 7])
    .collect();

println!("AR(2)      RMSE: {:.1}  MAE: {:.1}", rmse(&ar_preds, &actual), mae(&ar_preds, &actual));

// Multi-step: forecast next 7 days from the full series
let full: Vec<f64> = deseasonalized.clone();
let c_full = ar_fit(&full, 2);
let mut fc = ar_forecast(&full[full.len()-40..], &c_full, 7);
for (i, f) in fc.iter_mut().enumerate() {
    *f += dow_means[(full.len() + i) % 7];
}
println!("next-7-day forecast: {:?}",
         fc.iter().map(|v| format!("{:.0}", v)).collect::<Vec<_>>());
```

```text
730 days, mean 1034 units/day
min 540, max 2626
weekly sales (105 weeks):
▄▅▅▅▅▅▅▅▅▅▆▅▆▅▅▅▅▅▅▅▅▅▅▅▆▅▅▆▄▄▄▄▄▄▄▄▅▅▄▄▅▅▄▅▄▅▅▆▅▅▅▅▅▅▅▅▅▅▅▆▆▆▆▆▆▆▆█▆▆▆▆▅▆▆▆▇▅▆▆
dow 0: mean 772
dow 1: mean 956
dow 2: mean 931
dow 3: mean 961
dow 4: mean 938
dow 5: mean 1357
dow 6: mean 1325
SMA-7 RMSE: 228.7  MAE: 194.7
EMA   RMSE: 181.1  MAE: 144.7
seasonal-naive RMSE: 148.2  MAE: 74.0
AR(2) coefficients: [0.8251310206139196, -0.6867950226463638, -0.33496287917533857]
AR(2)      RMSE: 124.4  MAE: 75.1
next-7-day forecast: ["1063", "1123", "1082", "1505", "1477", "921", "1106"]
```

## Evaluation — MASE, not just RMSE

For intermittent demand (many zeros), RMSE can be misleading. **MASE**
(Mean Absolute Scaled Error) compares your model to the seasonal-naive
baseline:

```
MASE = MAE(model) / MAE(seasonal_naive)
```

- MASE < 1 → your model beats the baseline
- MASE > 1 → the baseline was better; don't deploy

This is the honest metric for time series — it answers "is my model
actually adding value?"

```rust
let mase = |preds: &[f64]| mae(preds, &actual) / mae(&seasonal_preds, &actual);
println!("MASE  SMA-7:        {:.3}", mase(&sma_preds));
println!("MASE  EMA:          {:.3}", mase(&ema_preds));
println!("MASE  seasonal-naive {:.3} (by definition)", mase(&seasonal_preds));
println!("MASE  AR(2):        {:.3}", mase(&ar_preds));
```

```text
730 days, mean 1034 units/day
min 540, max 2626
weekly sales (105 weeks):
▄▅▅▅▅▅▅▅▅▅▆▅▆▅▅▅▅▅▅▅▅▅▅▅▆▅▅▆▄▄▄▄▄▄▄▄▅▅▄▄▅▅▄▅▄▅▅▆▅▅▅▅▅▅▅▅▅▅▅▆▆▆▆▆▆▆▆█▆▆▆▆▅▆▆▆▇▅▆▆
dow 0: mean 772
dow 1: mean 956
dow 2: mean 931
dow 3: mean 961
dow 4: mean 938
dow 5: mean 1357
dow 6: mean 1325
SMA-7 RMSE: 228.7  MAE: 194.7
EMA   RMSE: 181.1  MAE: 144.7
seasonal-naive RMSE: 148.2  MAE: 74.0
AR(2) coefficients: [0.8251310206139196, -0.6867950226463638, -0.33496287917533857]
AR(2)      RMSE: 124.4  MAE: 75.1
next-7-day forecast: ["1063", "1123", "1082", "1505", "1477", "921", "1106"]
MASE  SMA-7:        2.630
MASE  EMA:          1.954
MASE  seasonal-naive 1.000 (by definition)
MASE  AR(2):        1.014
```

## Key takeaways

1. **Plot first, model second** — seasonality and outliers change everything.
2. **Baselines are mandatory**: seasonal-naive, SMA, EMA — beat them or
   don't ship.
3. **ARIMA is interpretable** but production forecasting often uses
   gradient boosting on lag features (LightGBM) or deep models (N-BEATS,
   TFT) for accuracy.
4. **MASE > RMSE** for comparing forecasters across series.

**Next project:** movie recommendation — collaborative filtering where
the "features" are other users' opinions.
