---
title: 'A/B Test Analysis: Hypothesis Testing for Experiments'
description: 'Run the full experimentation workflow — design, simulate, two-proportion z-test, confidence interval, and power check — with ndarray and statrs.'
author: 'Project Mars Team'
date: '2026-11-14'
order: 57
tags: ['data-science', 'rust', 'projects', 'ab-testing', 'statistics']
---

# Data Science Project: A/B Test Analysis

The most common statistical question in industry: _did variant B actually
beat variant A, or is the difference noise?_ This project runs the full
hypothesis-testing workflow — design, simulate, test, and interpret — using
`ndarray` and `statrs`' normal distribution.

You will:

1. Define the test: conversion rates, MDE, power.
2. Simulate binomial outcomes for control and treatment.
3. Run a two-proportion z-test with pooled standard error.
4. Report the p-value, confidence interval, and required sample size.

> Rust note: `statrs` ships the `Normal` distribution (inverse CDF for
> critical values); the test itself is a dozen lines of `ndarray` arithmetic.

## Test design

- **Metric:** signup conversion rate
- **Control:** p₀ = 10.0%
- **Treatment:** p₁ = 11.5% (a +1.5pp lift — the MDE we care about)
- **α = 0.05** two-sided, **power = 80%**

First question analysts ask: _how many users per arm do we need?_

```rust
use statrs::distribution::{Normal, ContinuousCDF};

let alpha = 0.05;
let power = 0.80;
let p0: f64 = 0.10;
let p1: f64 = 0.115;
let z_alpha = Normal::new(0.0, 1.0).unwrap().inverse_cdf(1.0 - alpha / 2.0);
let z_beta = Normal::new(0.0, 1.0).unwrap().inverse_cdf(power);

// n per arm for a two-proportion z-test (normal approximation)
let p_bar = (p0 + p1) / 2.0;
let n = ((z_alpha * (2.0 * p_bar * (1.0 - p_bar)).sqrt()
        + z_beta * (p0 * (1.0 - p0) + p1 * (1.0 - p1)).sqrt())
        / (p1 - p0)).powi(2);
println!("required n per arm ≈ {:.0}", n.ceil());
println!("z_α/2 = {:.3}, z_β = {:.3}", z_alpha, z_beta);
```

```text
required n per arm ≈ 6693
z_α/2 = 1.960, z_β = 0.842
```

## Simulate the experiment

With `n = 4000` per arm (comfortably above the requirement), simulate
binomial conversions. `rand`'s Bernoulli gives one flip at a time; for speed
we approximate the count via the normal — fine at these rates, and honest
about it in the write-up.

```rust
// :dep ndarray = "0.16"
// :dep rand = "0.9"
// :dep rand_distr = "0.5"
// :dep statrs = "0.19"

use ndarray::Array1;
use rand::SeedableRng;
use rand_distr::{Distribution, Bernoulli};
use rand::rngs::StdRng;

const N_ARM: usize = 4000;
let mut rng = StdRng::seed_from_u64(99);

// exact binomial via Bernoulli draws — 8000 flips is instant
let ctrl_dist = Bernoulli::new(p0).unwrap();
let trt_dist = Bernoulli::new(p1).unwrap();
let control: Vec<u8> = (0..N_ARM).map(|_| ctrl_dist.sample(&mut rng) as u8).collect();
let treatment: Vec<u8> = (0..N_ARM).map(|_| trt_dist.sample(&mut rng) as u8).collect();

let conv = |v: &[u8]| -> f64 { v.iter().map(|&b| b as f64).sum::<f64>() / v.len() as f64 };
let (c_rate, t_rate) = (conv(&control), conv(&treatment));
println!("control:   {:.4} ({})", c_rate, control.iter().map(|&b| b as usize).sum::<usize>());
println!("treatment: {:.4} ({})", t_rate, treatment.iter().map(|&b| b as usize).sum::<usize>());
(t_rate - c_rate)
```

```text
required n per arm ≈ 6693
z_α/2 = 1.960, z_β = 0.842
control:   0.1003 (401)
treatment: 0.1128 (451)
0.012499999999999997
```

## The z-test

Two-proportion z-test with **pooled** standard error under H₀ (p₁ = p₀):

```
p_pool = (x_c + x_t) / (n_c + n_t)
SE     = √( p_pool(1−p_pool) · (1/n_c + 1/n_t) )
z      = (p̂_t − p̂_c) / SE
```

Large |z| → small two-sided p-value → reject H₀.

```rust
use statrs::statistics::Statistics;

let x_c: f64 = control.iter().map(|&b| b as f64).sum();
let x_t: f64 = treatment.iter().map(|&b| b as f64).sum();
let n = N_ARM as f64;

let p_pool = (x_c + x_t) / (2.0 * n);
let se = (p_pool * (1.0 - p_pool) * (2.0 / n)).sqrt();
let z = (t_rate - c_rate) / se;
let p_value = 2.0 * (1.0 - Normal::new(0.0, 1.0).unwrap().cdf(z.abs()));

println!("pooled p̂ = {:.4}", p_pool);
println!("SE = {:.5}", se);
println!("z = {:+.3}", z);
println!("p-value = {:.5}", p_value);
p_value < alpha
```

```text
required n per arm ≈ 6693
z_α/2 = 1.960, z_β = 0.842
control:   0.1003 (401)
treatment: 0.1128 (451)
pooled p̂ = 0.1065
SE = 0.00690
z = +1.812
p-value = 0.06996
false
```

## Confidence interval for the lift

The z-test answers "is it different?"; the interval answers "by how much?".
Unpooled SE for the difference, ±1.96·SE around the observed lift —
report it in _percentage points_, the unit stakeholders think in.

```rust
let se_diff = ((c_rate * (1.0 - c_rate) / n) + (t_rate * (1.0 - t_rate) / n)).sqrt();
let lift = t_rate - c_rate;
let ci = 1.96 * se_diff;
println!("lift = {:+.4}  95% CI = [{:+.4}, {:+.4}]", lift, lift - ci, lift + ci);
println!("relative lift = {:+.1}%", 100.0 * lift / c_rate);
// does the CI exclude zero?
(lift - ci > 0.0) || (lift + ci < 0.0)
```

```text
required n per arm ≈ 6693
z_α/2 = 1.960, z_β = 0.842
control:   0.1003 (401)
treatment: 0.1128 (451)
pooled p̂ = 0.1065
SE = 0.00690
z = +1.812
p-value = 0.06996
lift = +0.0125  95% CI = [-0.0010, +0.0260]
relative lift = +12.5%
false
```

## Power check

A non-significant result isn't proof of no effect — it's proof we can't
detect one _this size_. Post-hoc power: given the observed rates and n,
what's the smallest lift we could have detected at 80% power?

```rust
// MDE at current n: solve for δ in the sample-size formula
let mde = (z_alpha * (2.0 * p_pool * (1.0 - p_pool)).sqrt()
         + z_beta * (c_rate * (1.0 - c_rate) + (c_rate + lift) * (1.0 - (c_rate + lift))).sqrt())
         / n.sqrt();
println!("minimum detectable effect ≈ {:.4} ({:.2}pp)", mde, 100.0 * mde);
if p_value >= alpha {
    println!("underpowered or truly null — do not ship on this evidence");
} else {
    println!("statistically significant at α=0.05 — still check guardrail metrics");
}
```

```text
required n per arm ≈ 6693
z_α/2 = 1.960, z_β = 0.842
control:   0.1003 (401)
treatment: 0.1128 (451)
pooled p̂ = 0.1065
SE = 0.00690
z = +1.812
p-value = 0.06996
lift = +0.0125  95% CI = [-0.0010, +0.0260]
relative lift = +12.5%
minimum detectable effect ≈ 0.0193 (1.93pp)
underpowered or truly null — do not ship on this evidence
()
```

## Guardrails and honesty

Statistical significance ≠ ship decision. Real experiments also check:

- **Sample ratio mismatch** — did traffic actually split 50/50?
- **Novelty effect** — does the lift decay after week one?
- **Segment heterogeneity** — does B win everywhere or only on mobile?

The math above is necessary but not sufficient; the notebook's job is to make
the uncertainty _visible_, which it now is.

## Results

The analysis above is fully reproducible: every number printed comes from the
cells themselves, and the same code runs unchanged in the desktop app. Swap the
synthetic generators for real CSV exports — `polars` reads them with
`LazyCsvReader`, `ndarray` via the `csv` crate — and the pipeline stays the same.

## Next steps

- Persist intermediate frames to parquet/CSV for downstream notebooks.
- Turn thresholds (z-scores, quantile cuts) into parameters and sweep them.
- Pair this analysis with a Mars Lab model when the question becomes predictive.
