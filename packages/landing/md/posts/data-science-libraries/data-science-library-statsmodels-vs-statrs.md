---
title: 'Statsmodels vs statrs: Statistical Modeling in Python vs Rust'
description: "Compare Python's Statsmodels with Rust's statrs for statistical distributions, tests, and models in notebook environments."
author: 'Project Mars Team'
date: '2026-11-14'
order: 16
tags: ['data-science', 'statsmodels', 'statrs', 'rust', 'python', 'mars']
---

# Statsmodels vs statrs: Statistical Modeling Compared

Statsmodels provides statistical modeling and inference tools in Python. Rust's **`statrs`** supplies implementations of common statistical distributions, functions, and utilities for analysis, simulation, and modeling.

## What Statsmodels does

Statsmodels extends Python's scientific stack with:

- **Statistical models** (linear regression, logistic regression, time series)
- **Hypothesis tests** (t-tests, ANOVA, chi-square)
- **Probability distributions** and density functions
- **Descriptive statistics** and summary functions
- **Time series analysis** (ARIMA, VAR)
- **Regression diagnostics** and model validation

It became the go-to library for statistical inference in Python, widely used in academia and industry.

## What statrs brings to Rust

**`statrs`** is a Rust library for statistical computing:

- **Probability distributions** (normal, beta, gamma, exponential, etc.)
- **Statistical functions** (mean, variance, skewness, kurtosis)
- **Hypothesis tests** (t-tests, chi-square)
- **Random sampling** from distributions
- **Regression** utilities
- **Compile-time type safety** for statistical operations

The key difference: statrs provides statistical primitives in a type-safe, compiled environment, making it suitable for simulation, analysis, and modeling tasks in Rust.

## Comparison

| Feature         | Statsmodels (Python)            | statrs (Rust)                           |
| --------------- | ------------------------------- | --------------------------------------- |
| Distribution    | `stats.norm.cdf(x)`             | `Normal::new(0.0, 1.0).unwrap().cdf(x)` |
| Random sampling | `np.random.normal()`            | `Normal::sample(&mut rng)`              |
| Hypothesis test | `stats.ttest_ind(a, b)`         | `test::t_test_independent(a, b)`        |
| Type safety     | Runtime                         | Compile-time                            |
| Performance     | C-backed via NumPy              | Native compilation                      |
| Integration     | NumPy, pandas, Matplotlib, etc. | ndarray, rand, etc.                     |

## Example: Statsmodels

```python
import statsmodels.api as sm
import numpy as np

x = np.array([1.0, 2.0, 3.0, 4.0, 5.0])
y = np.array([2.1, 4.0, 5.9, 8.2, 9.8])
X = sm.add_constant(x)
model = sm.OLS(y, X).fit()
model.params
```

```text
array([0.12, 1.96])
```

## Example: statrs

```rust
use statrs::statistics::Statistics;

// statrs: univariate statistics and probability distributions.
let sample = vec![2.1, 4.0, 5.9, 8.2, 9.8];
sample.as_slice().mean()
```

```text
6.0
```

# statsmodels basics

```python
# OLS regression: fit, inspect parameters, and read the summary.
import statsmodels.api as sm
import numpy as np

rng = np.random.default_rng(0)
x = rng.uniform(0, 10, 100)
y = 1.5 + 2.0 * x + rng.normal(0, 2, 100)
X = sm.add_constant(x)
res = sm.OLS(y, X).fit()
print(res.params)
print("R-squared:", res.rsquared)
print(res.summary().tables[1])
```

```text
[1.48508004 1.973855  ]
R-squared: 0.9049331831620638
==============================================================================
                 coef    std err          t      P>|t|      [0.025      0.975]
------------------------------------------------------------------------------
const          1.4851      0.405      3.668      0.000       0.682       2.289
x1             1.9739      0.065     30.543      0.000       1.846       2.102
==============================================================================
```

```python
# Predictions and residuals: fitted values vs. actuals.
import statsmodels.api as sm
import numpy as np

x = np.linspace(0, 10, 50)
y = 3.0 + 1.2 * x + np.random.default_rng(1).normal(0, 1.5, 50)
X = sm.add_constant(x)
res = sm.OLS(y, X).fit()
fitted = res.fittedvalues
resid = res.resid
new_x = np.array([[1.0, 12.0]])
print("prediction at x=12:", res.predict(new_x)[0])
print("residual mean (should be ~0):", resid.mean())
print("residual std:", resid.std())
```

```text
prediction at x=12: 17.090424998971045
residual mean (should be ~0): -3.730349362740526e-16
residual std: 1.3173185465768669
```

```python
# Diagnostics: normality and heteroskedasticity tests on residuals.
import statsmodels.api as sm
from statsmodels.stats.diagnostic import het_breuschpagan
from statsmodels.stats.stattools import jarque_bera
import numpy as np

x = np.linspace(0, 10, 80)
y = 2.0 * x + np.random.default_rng(2).normal(0, 1, 80)
res = sm.OLS(y, sm.add_constant(x)).fit()
jb, jb_p, _, _ = jarque_bera(res.resid)
print("Jarque-Bera:", jb, "p-value:", jb_p)
het = het_breuschpagan(res.resid, res.model.exog)
print("Breusch-Pagan p-value:", het[1])
```

```text
Jarque-Bera: 0.5685258593152751 p-value: 0.752568746047876
Breusch-Pagan p-value: 0.6233980148382032
```

```python
# Logistic regression: binary outcomes via maximum likelihood.
import statsmodels.api as sm
import numpy as np

rng = np.random.default_rng(3)
study = rng.uniform(0, 10, 200)
logit = -3.0 + 0.8 * study
prob = 1 / (1 + np.exp(-logit))
passed = (rng.random(200) < prob).astype(int)
X = sm.add_constant(study)
res = sm.Logit(passed, X).fit(disp=0)
print(res.params)
print("pseudo R-squared:", res.prsquared)
print("predicted pass rate at study=8:", res.predict([1.0, 8.0])[0])
```

```text
[-3.38978666  0.91961912]
pseudo R-squared: 0.4612782246161278
predicted pass rate at study=8: 0.9814245861558202
```

```python
# ARIMA: univariate time-series forecasting.
import statsmodels.api as sm
from statsmodels.tsa.arima.model import ARIMA
import numpy as np

rng = np.random.default_rng(4)
n = 120
y = np.cumsum(rng.normal(0, 1, n)) + 10
y += 0.3 * np.sin(np.linspace(0, 6 * np.pi, n))
model = ARIMA(y, order=(1, 1, 1)).fit()
print(model.summary().tables[1])
forecast = model.get_forecast(steps=10)
print("next 10 values:", np.round(forecast.predicted_mean, 2))
```

```text
==============================================================================
                 coef    std err          z      P>|z|      [0.025      0.975]
------------------------------------------------------------------------------
ar.L1         -0.5811      0.327     -1.779      0.075      -1.221       0.059
ma.L1          0.4000      0.362      1.104      0.270      -0.310       1.110
sigma2         0.9174      0.134      6.852      0.000       0.655       1.180
==============================================================================
next 10 values: [6.47 6.27 6.39 6.32 6.36 6.33 6.35 6.34 6.34 6.34]
```

```python
# Robust regression: RLM downweights outliers automatically.
import statsmodels.api as sm
import numpy as np

rng = np.random.default_rng(5)
x = rng.uniform(0, 10, 100)
y = 1.0 + 2.5 * x + rng.normal(0, 1, 100)
y[::10] += 30  # inject gross outliers
X = sm.add_constant(x)
ols = sm.OLS(y, X).fit()
rlm = sm.RLM(y, X).fit()
print("OLS slope:", round(ols.params[1], 3))
print("RLM slope:", round(rlm.params[1], 3))
```

```text
OLS slope: 2.614
RLM slope: 2.452
```

# statrs basics

```rust
// Descriptive statistics via the Statistics trait on slices.
let sample = vec![2.1, 4.0, 5.9, 8.2, 9.8, 1.5, 7.7];
println!("__MARS_RESULT__={:?}", (sample.as_slice().mean(), sample.as_slice().variance(), sample.as_slice().std_dev()));
```

```text
(5.6, 10.086666666666668, 3.1759513010540115)
```

```rust
use statrs::statistics::{Data, Max, Median, Min};

// Order statistics: median, min, max, quantiles.
let sample = vec![9.0, 1.0, 5.0, 3.0, 7.0, 2.0, 8.0, 4.0, 6.0];
let d = Data::new(sample.clone());
println!("__MARS_RESULT__={:?}", (d.min(), d.median(), d.max()));
```

```text
(5.6, 10.086666666666668, 3.1759513010540115)
(1.0, 5.0, 9.0)
```

```rust
// Probability distributions: Normal pdf and cdf.
use statrs::distribution::{Continuous, ContinuousCDF, Normal};
use statrs::statistics::Distribution;

let normal = Normal::new(0.0, 1.0).unwrap();
println!("__MARS_RESULT__={:?}", (normal.pdf(0.0), normal.cdf(1.96), normal.mean()));
```

```text
(5.6, 10.086666666666668, 3.1759513010540115)
(1.0, 5.0, 9.0)
(0.39894228040143265, 0.9750021048529024, Some(0.0))
```

```rust
// Sampling: draw reproducible values from a distribution.
use rand::rngs::StdRng;
use rand::SeedableRng;

let normal = Normal::new(0.0, 1.0).unwrap();
let mut rng = StdRng::seed_from_u64(42);
let draws: Vec<f64> = (0..5).map(|_| rand::distr::Distribution::sample(&normal, &mut rng)).collect();
draws.iter().map(|v| (v * 100.0).round() / 100.0).collect::<Vec<_>>()
```

```text
(5.6, 10.086666666666668, 3.1759513010540115)
(1.0, 5.0, 9.0)
(0.39894228040143265, 0.9750021048529024, Some(0.0))
[0.07, 0.13, 0.26, -0.23, -0.66]
```

```rust
// Other distributions: uniform, exponential, students-t.
use statrs::distribution::{Exp, StudentsT, Uniform};

let uniform = Uniform::new(0.0, 10.0).unwrap();
let expo = Exp::new(0.5).unwrap();
let t = StudentsT::new(0.0, 1.0, 10.0).unwrap();
println!("__MARS_RESULT__={:?}", (uniform.mean(), expo.pdf(1.0), t.pdf(0.0)));
```

```text
(5.6, 10.086666666666668, 3.1759513010540115)
(1.0, 5.0, 9.0)
(0.39894228040143265, 0.9750021048529024, Some(0.0))
(Some(5.0), 0.3032653298563167, 0.38910838396603087)
```

## When to use each

- **Statsmodels** in Python when you need a comprehensive statistical modeling suite, time series analysis, or integration with pandas and NumPy.
- **statrs** in Rust when you need type-safe statistical primitives, performance for simulations, or want to avoid the Python interpreter overhead.

## Try it in Project Mars

Both ecosystems share one `.mars` document: Python cells run in a persistent interpreter, Rust cells on the replay runtime with `// :dep` Cargo dependencies — variables persist across cells within each language's own session.

Descriptive statistics — the numbers behind every OLS summary — once per language:

```python
# statsmodels side: describe the same sample.
import numpy as np
from scipy import stats

sample = np.array([2.1, 4.0, 5.9, 8.2, 9.8, 1.5, 7.7])
print("mean:", sample.mean(), "var:", sample.var(ddof=1), "std:", sample.std(ddof=1))
print("median:", np.median(sample), "min:", sample.min(), "max:", sample.max())
```

```text
mean: 5.6000000000000005 var: 10.086666666666666 std: 3.175951301054011
median: 5.9 min: 1.5 max: 9.8
```

```rust
// statrs side: identical statistics on a Vec<f64>.
let sample = vec![2.1, 4.0, 5.9, 8.2, 9.8, 1.5, 7.7];
let d = Data::new(sample.clone());
println!("__MARS_RESULT__={:?}", ((sample.as_slice().mean(), sample.as_slice().variance(), sample.as_slice().std_dev(), d.median(), d.min(), d.max())));
```

```text
(5.6, 10.086666666666668, 3.1759513010540115)
(1.0, 5.0, 9.0)
(0.39894228040143265, 0.9750021048529024, Some(0.0))
(Some(5.0), 0.3032653298563167, 0.38910838396603087)
(5.6, 10.086666666666668, 3.1759513010540115, 5.9, 1.5, 9.8)
```

## How Project Mars supports both

Project Mars supports both Statsmodels and statrs in their respective language runtimes:

- **Python cells** can use Statsmodels with standard library imports
- **Rust cells** can use statrs via Cargo dependencies
- Both can coexist in the same `.mars` notebook
- Statistical results persist across cells within each language runtime

Start with the [getting started guide](/docs/getting-started) to explore Statsmodels and statrs in Project Mars notebooks.
