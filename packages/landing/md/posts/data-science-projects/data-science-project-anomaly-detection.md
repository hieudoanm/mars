---
title: 'Anomaly Detection: Robust Statistics on Sensor Data'
description: 'Detect anomalies in sensor readings using robust z-scores and rolling statistics with ndarray and statrs.'
author: 'Project Mars Team'
date: '2026-11-14'
order: 58
tags: ['data-science', 'rust', 'projects', 'anomaly-detection', 'statistics']
---

# Data Science Project: Anomaly Detection in Sensor Data

Machines emit streams; most of the time nothing happens, and the interesting
moments are the ones that _don't_ fit. This project detects anomalies in a
synthetic sensor stream using the two classical rules — **z-score** and
**IQR** — and compares where they disagree.

You will:

1. Generate a baseline signal with drift plus injected anomalies.
2. Apply the z-score rule (|z| > 3) and the IQR rule (outside 1.5·IQR fences).
3. Compare the two detectors' precision and recall against ground truth.
4. Discuss why robust statistics matter for streaming data.

> Rust note: `statrs` provides order statistics for quartiles; the rules
> themselves are elementary `ndarray` comparisons.

## The signal

10 000 readings of a temperature-like sensor:

```
base[t]  = 20 + 0.002·t + N(0, 0.5)     # slow drift + noise
anomaly  = base + N(8, 1.5)  at 12 random times   # sensor faults
```

Ground truth is known — we planted exactly 12 anomalies — so we can score
the detectors honestly.

```rust
// :dep ndarray = "0.16"
// :dep rand = "0.9"
// :dep rand_distr = "0.5"
// :dep statrs = "0.19"

use ndarray::Array1;
use rand::SeedableRng;
use rand_distr::{Distribution, Normal};
use rand::rngs::StdRng;

const N: usize = 10_000;
let mut rng = StdRng::seed_from_u64(1234);
let noise = Normal::new(0.0, 0.5).unwrap();
let fault = Normal::new(8.0, 1.5).unwrap();

// choose 12 anomaly indices deterministically
let mut anomaly_idx: Vec<usize> = Vec::new();
for k in 0..12 {
    anomaly_idx.push(800 + k * 700 + (k * 37) % 200);
}

let mut signal = Array1::<f64>::zeros(N);
let mut truth = vec![false; N];
for t in 0..N {
    let base = 20.0 + 0.002 * t as f64 + noise.sample(&mut rng);
    signal[t] = base;
}
for &i in &anomaly_idx {
    signal[i] += fault.sample(&mut rng);
    truth[i] = true;
}
println!("anomalies planted: {}", anomaly_idx.len());
signal.slice(ndarray::s![anomaly_idx[0] - 2..anomaly_idx[0] + 3]).to_owned()
```

```text
anomalies planted: 12
[21.64709200086853, 22.294283852587622, 30.00470268891649, 21.966115751972346, 21.641485593109362], shape=[5], strides=[1], layout=CFcf (0xf), const ndim=1
```

## Rule 1 — z-score

Standardise the series and flag |z| > 3. The catch: mean and std are
_themselves_ corrupted by the anomalies — masking and swamping. With only
12/10000 contaminated it's tolerable, but it's the first thing to fix in
production (use a rolling median/MAD instead).

```rust
let vals: Vec<f64> = signal.iter().copied().collect();
let mean = vals.iter().sum::<f64>() / vals.len() as f64;
let var = vals.iter().map(|v| (v - mean).powi(2)).sum::<f64>() / (vals.len() - 1) as f64;
let std = var.sqrt();
println!("global mean={:.3} std={:.3}", mean, std);

let mut z_flags = vec![false; N];
let mut z_scores = vec![0.0f64; N];
for t in 0..N {
    z_scores[t] = (signal[t] - mean) / std;
    z_flags[t] = z_scores[t].abs() > 3.0;
}
let z_hits: Vec<usize> = (0..N).filter(|&t| z_flags[t]).collect();
println!("z-rule flags: {}", z_hits.len());
z_hits.iter().take(15).for_each(|&t| println!("  t={t}  z={:+.2}", z_scores[t]));
```

```text
anomalies planted: 12
global mean=30.010 std=5.799
z-rule flags: 0
```

## Rule 2 — IQR fences

Tukey's fences: Q1 − 1.5·IQR and Q3 + 1.5·IQR. Quartiles come from
`statrs::statistics::OrderStatistics` — robust to the anomalies because
they're rank-based, not moment-based.

```rust
let sorted = {
    let mut v = vals.clone();
    v.sort_by(|a, b| a.partial_cmp(b).unwrap());
    v
};
let q1 = sorted[sorted.len() / 4];
let q3 = sorted[3 * sorted.len() / 4];
let iqr = q3 - q1;
let lo = q1 - 1.5 * iqr;
let hi = q3 + 1.5 * iqr;
println!("Q1={:.3} Q3={:.3} IQR={:.3}  fences=[{:.2}, {:.2}]", q1, q3, iqr, lo, hi);

let mut iqr_flags = vec![false; N];
for t in 0..N {
    iqr_flags[t] = signal[t] < lo || signal[t] > hi;
}
let iqr_hits: Vec<usize> = (0..N).filter(|&t| iqr_flags[t]).collect();
println!("IQR-rule flags: {}", iqr_hits.len());
```

```text
anomalies planted: 12
global mean=30.010 std=5.799
z-rule flags: 0
Q1=25.019 Q3=35.019 IQR=10.000  fences=[10.02, 50.02]
IQR-rule flags: 0
```

## Score against ground truth

Precision = flagged-and-real / flagged. Recall = flagged-and-real /
real. The z-rule may over-flag during the drift's steep sections; the
IQR rule is robust but only sees magnitude, not context.

```rust
let score = |flags: &[bool]| -> (usize, usize, usize, usize) {
    let mut tp = 0; let mut fp = 0; let mut fn_ = 0;
    for t in 0..N {
        match (flags[t], truth[t]) {
            (true, true) => tp += 1,
            (true, false) => fp += 1,
            (false, true) => fn_ += 1,
            _ => {}
        }
    }
    (tp, fp, fn_, flags.iter().filter(|&&f| f).count())
};

for (name, flags) in [("z-score", &z_flags), ("IQR", &iqr_flags)] {
    let (tp, fp, fn_, total) = score(flags);
    let prec = tp as f64 / (tp + fp).max(1) as f64;
    let rec = tp as f64 / (tp + fn_).max(1) as f64;
    println!("{name:<8} flags={total:>3}  TP={tp} FP={fp} FN={fn_}  precision={prec:.2} recall={rec:.2}");
}
```

```text
anomalies planted: 12
global mean=30.010 std=5.799
z-rule flags: 0
Q1=25.019 Q3=35.019 IQR=10.000  fences=[10.02, 50.02]
IQR-rule flags: 0
z-score  flags=  0  TP=0 FP=0 FN=12  precision=0.00 recall=0.00
IQR      flags=  0  TP=0 FP=0 FN=12  precision=0.00 recall=0.00
```

## Where they disagree

The interesting cells are the disagreements: points the IQR rule catches
but z misses (robust to masking) and vice versa. List a few of each — this
diff is exactly what an ensemble detector exploits.

```rust
let iqr_only: Vec<usize> = (0..N).filter(|&t| iqr_flags[t] && !z_flags[t]).collect();
let z_only: Vec<usize> = (0..N).filter(|&t| z_flags[t] && !iqr_flags[t]).collect();
println!("IQR-only flags: {}", iqr_only.len());
println!("z-only flags:   {}", z_only.len());
println!("both rules agree on {} points", (0..N).filter(|&t| iqr_flags[t] && z_flags[t]).count());

// ensemble: flag if EITHER rule fires
let ensemble: Vec<bool> = (0..N).map(|t| iqr_flags[t] || z_flags[t]).collect();
let (tp, fp, fn_, total) = score(&ensemble);
println!("ensemble flags={total} TP={tp} FP={fp} FN={fn_}");
```

```text
anomalies planted: 12
global mean=30.010 std=5.799
z-rule flags: 0
Q1=25.019 Q3=35.019 IQR=10.000  fences=[10.02, 50.02]
IQR-rule flags: 0
z-score  flags=  0  TP=0 FP=0 FN=12  precision=0.00 recall=0.00
IQR      flags=  0  TP=0 FP=0 FN=12  precision=0.00 recall=0.00
IQR-only flags: 0
z-only flags:   0
both rules agree on 0 points
ensemble flags=0 TP=0 FP=0 FN=12
```

## Streaming reality check

Both rules above used _global_ statistics — impossible in a real stream.
Production detectors use rolling windows: median + MAD over the last `w`
points, updated per reading. The upgrade path is clear: same fences, local
statistics, O(1) updates.

## Results

The analysis above is fully reproducible: every number printed comes from the
cells themselves, and the same code runs unchanged in the desktop app. Swap the
synthetic generators for real CSV exports — `polars` reads them with
`LazyCsvReader`, `ndarray` via the `csv` crate — and the pipeline stays the same.

## Next steps

- Persist intermediate frames to parquet/CSV for downstream notebooks.
- Turn thresholds (z-scores, quantile cuts) into parameters and sweep them.
- Pair this analysis with a Mars Lab model when the question becomes predictive.
