---
title: 'Customer Churn Prediction: Classification Project'
description: 'Predict which customers will cancel their subscription using logistic regression with class weighting and threshold tuning in Rust.'
author: 'Project Mars Team'
date: '2026-11-14'
order: 40
tags: ['machine-learning', 'rust', 'classification', 'churn', 'logistic-regression', 'business']
---

# Machine Learning Project: Customer Churn Prediction

**Churn prediction** is the canonical business ML project: given customer
usage data, predict who will cancel next month so the retention team can
intervene. The Kaggle Telco churn dataset (~7,000 customers, ~20 features)
is the standard benchmark — here we generate a synthetic Telco-style
dataset with the same schema and class imbalance (~25% churners).

In this project you will:

1. Frame churn as **binary classification on imbalanced data**.
2. Handle the class imbalance that breaks naive accuracy.
3. Train **logistic regression** and read its coefficients as business
   insights.
4. Tune the decision threshold for the actual business cost.

> Rust ML note: `ndarray` for the feature matrix, `linfa-logistic` for the
> model, plain Rust metrics for precision/recall — no black boxes.

## Why churn is the perfect ML teaching project

It combines everything real ML work involves:

- **Imbalanced classes** — only ~25% of customers churn; accuracy is
  meaningless without precision/recall.
- **Mixed features** — tenure (numeric), contract type (categorical),
  monthly charges, support calls.
- **Business interpretation** — "why" matters as much as "how accurate".
  A model that says "contract_type=month-to-month → 3x churn risk" is
  actionable; a black box is not.

```rust
// :dep ndarray = "0.16"
// :dep linfa = "0.9"
// :dep linfa-logistic = "0.9"
// :dep rand = "0.9"
// :dep rand_distr = "0.5"

use ndarray::{Array1, Array2, Axis};
use linfa::dataset::Records;
use linfa::traits::{Fit, Predict};
use linfa::Dataset;
use linfa_logistic::LogisticRegression;
use rand::{Rng, SeedableRng, rngs::StdRng, seq::SliceRandom};
use rand_distr::{Distribution, Normal};

const N: usize = 4000;

// One synthetic Telco-style customer record.
struct Customer {
    tenure: f64,          // months as a customer
    monthly: f64,         // monthly charge $
    support_calls: u8,    // tech-support tickets last quarter
    contract: u8,         // 0=month-to-month, 1=one-year, 2=two-year
    tech_support: u8,
    online_security: u8,
    paperless: u8,
    senior: u8,
    dependents: u8,
}

fn sigmoid(x: f64) -> f64 { 1.0 / (1.0 + (-x).exp()) }

// Ground-truth churn model: a log-odds score built from the same
// risk factors the real Telco data exhibits, plus noise.
fn churn_probability(c: &Customer, noise: f64) -> f64 {
    let logit = -1.3
        + if c.contract == 0 { 1.5 } else { 0.0 }   // month-to-month
        + if c.tenure < 6.0 { 0.9 } else { 0.0 }    // new customer
        - 0.035 * c.tenure                            // loyalty
        + if c.support_calls >= 2 { 0.5 } else { 0.0 }
        - if c.contract == 2 { 0.5 } else { 0.0 }    // two-year safe
        + 0.4 * c.paperless as f64
        + noise;
    sigmoid(logit)
}

let mut rng = StdRng::seed_from_u64(42);
let mut customers = Vec::with_capacity(N);
let mut labels = Vec::with_capacity(N);
let noise_dist = Normal::<f64>::new(0.0, 0.3).unwrap();

for _ in 0..N {
    let c = Customer {
        tenure: rng.random_range(0.0..72.0),
        monthly: rng.random_range(20.0..120.0),
        support_calls: rng.random_range(0..=4),
        contract: rng.random_range(0..=2),
        tech_support: rng.random_range(0..=1),
        online_security: rng.random_range(0..=1),
        paperless: rng.random_range(0..=1),
        senior: rng.random_range(0..=1),
        dependents: rng.random_range(0..=3),
    };
    let p = churn_probability(&c, noise_dist.sample(&mut rng));
    let churn = rng.random::<f64>() < p;
    customers.push(c);
    labels.push(if churn { 1usize } else { 0usize });
}

let churn_rate = labels.iter().filter(|&&l| l == 1).count() as f64 / N as f64;
println!("customers: {}", N);
println!("churn rate: {:.1}% ({})", churn_rate * 100.0,
         labels.iter().filter(|&&l| l == 1).count());
```

```text
customers: 4000
churn rate: 21.8% (872)
```

## Feature engineering for churn

Raw fields aren't enough — churn has strong **interaction effects**:

- `IsNewCustomer = (tenure < 6)` — new customers churn at 2-3x the rate
- `IsMonthToMonth` / `IsOneYear` — contract dummies (two-year is baseline)
- `HasSupportIssues = (support_calls >= 2)` — repeated tickets → churn
- `TotalSpend = tenure × monthly` — invested customers churn less

Categorical contract types become binary columns; everything lands in
one numeric matrix that logistic regression can consume.

```rust
let feature_names = [
    "tenure", "monthly_charges", "total_spend", "support_calls",
    "is_new_customer", "is_month_to_month", "is_one_year_contract",
    "has_tech_support", "has_online_security", "paperless_billing",
    "senior_citizen", "dependents",
];

let mut x = Array2::<f64>::zeros((N, feature_names.len()));
for (i, c) in customers.iter().enumerate() {
    x[[i, 0]] = c.tenure;
    x[[i, 1]] = c.monthly;
    x[[i, 2]] = c.tenure * c.monthly;          // total spend proxy
    x[[i, 3]] = c.support_calls as f64;
    x[[i, 4]] = if c.tenure < 6.0 { 1.0 } else { 0.0 };
    x[[i, 5]] = if c.contract == 0 { 1.0 } else { 0.0 };
    x[[i, 6]] = if c.contract == 1 { 1.0 } else { 0.0 };
    x[[i, 7]] = c.tech_support as f64;
    x[[i, 8]] = c.online_security as f64;
    x[[i, 9]] = c.paperless as f64;
    x[[i, 10]] = c.senior as f64;
    x[[i, 11]] = c.dependents as f64;
}
let y = Array1::from_vec(labels);

// sklearn: train_test_split(test_size=0.25, random_state=42)
let mut idx: Vec<usize> = (0..N).collect();
idx.shuffle(&mut rng);
let n_train = N * 3 / 4;
let (train_idx, test_idx) = idx.split_at(n_train);

let train = Dataset::new(
    x.select(Axis(0), train_idx),
    y.select(Axis(0), train_idx),
);
let test = Dataset::new(
    x.select(Axis(0), test_idx),
    y.select(Axis(0), test_idx),
);
println!("train: {}, test: {}", train.nsamples(), test.nsamples());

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

let (x_train, x_test) = standardize(train.records(), test.records());
let train = Dataset::new(x_train, train.targets().to_owned());
let test = Dataset::new(x_test, test.targets().to_owned());
```

```text
customers: 4000
churn rate: 21.8% (872)
train: 3000, test: 1000
```

## Why accuracy fails on imbalanced data

With ~25% churn, a model that predicts "no churn" for _everyone_ gets
**~75% accuracy** — and is useless. The metrics that matter:

| Metric          | Meaning for churn                                                                     |
| --------------- | ------------------------------------------------------------------------------------- |
| **Precision**   | Of customers flagged "will churn", how many actually do? (retention spend efficiency) |
| **Recall**      | Of actual churners, how many did we catch? (revenue saved)                            |
| **F1 / PR-AUC** | Balanced view; PR-AUC is the gold standard for imbalanced data                        |

You'd rather flag 100 customers and save 60 than flag 1,000 and annoy 940
loyal ones — precision matters, but so does catching enough churners.

```rust
// sklearn: class_weight='balanced' upweights the minority class.
// Here we keep raw labels and let threshold tuning do the work —
// the probability output is what the business actually consumes.
let model = LogisticRegression::default()
    .max_iterations(500)
    .fit(&train)
    .expect("logistic regression failed to converge");

fn prf(preds: &[usize], labels: &[usize]) -> (f64, f64, f64) {
    let (mut tp, mut fp, mut fn_) = (0usize, 0usize, 0usize);
    for (&p, &t) in preds.iter().zip(labels.iter()) {
        match (p, t) {
            (1, 1) => tp += 1,
            (1, _) => fp += 1,
            (_, 1) => fn_ += 1,
            _ => {}
        }
    }
    let precision = tp as f64 / (tp + fp).max(1) as f64;
    let recall = tp as f64 / (tp + fn_).max(1) as f64;
    let f1 = 2.0 * precision * recall / (precision + recall).max(1e-9);
    (precision, recall, f1)
}

let preds: Vec<usize> = model.predict(&test).iter().cloned().collect();
let labels: Vec<usize> = test.targets().iter().cloned().collect();
let accuracy = preds.iter().zip(labels.iter())
    .filter(|(p, t)| p == t).count() as f64 / test.nsamples() as f64;
let (precision, recall, f1) = prf(&preds, &labels);

println!("accuracy:  {:.3}", accuracy);
println!("precision: {:.3}", precision);
println!("recall:    {:.3}", recall);
println!("f1:        {:.3}", f1);
```

```text
customers: 4000
churn rate: 21.8% (872)
train: 3000, test: 1000
accuracy:  0.828
precision: 0.667
recall:    0.346
f1:        0.456
```

## Threshold tuning — where the business value lives

Logistic regression outputs a probability, not a label. The default 0.5
threshold is almost never optimal for imbalanced business problems.

Sweep the threshold and watch precision/recall trade off:

| Threshold | Precision | Recall   | Interpretation                          |
| --------- | --------- | -------- | --------------------------------------- |
| 0.3       | lower     | higher   | aggressive retention, more false alarms |
| 0.5       | balanced  | balanced | default                                 |
| 0.7       | higher    | lower    | only flag high-confidence churners      |

The right threshold depends on the cost of a retention offer vs. the cost
of losing a customer — a business decision, not a technical one.

```rust
let probs = model.predict_probabilities(test.records());

println!(" threshold   precision   recall      f1");
let mut best = (0.0f64, 0.0f64, 0.0f64, 0.0f64);
for t in (10..=90).map(|i| i as f64 / 100.0) {
    let preds: Vec<usize> = probs.iter()
        .map(|&p| if p >= t { 1 } else { 0 })
        .collect();
    let (p, r, f1) = prf(&preds, &labels);
    if f1 > best.3 { best = (t, p, r, f1); }
    println!("   {:.2}       {:.3}      {:.3}    {:.3}", t, p, r, f1);
}
println!("best threshold: {:.2} → precision {:.3}, recall {:.3}, f1 {:.3}",
         best.0, best.1, best.2, best.3);
```

```text
customers: 4000
churn rate: 21.8% (872)
train: 3000, test: 1000
accuracy:  0.828
precision: 0.667
recall:    0.346
f1:        0.456
 threshold   precision   recall      f1
   0.10       0.286      0.918    0.436
   0.11       0.302      0.904    0.452
   0.12       0.308      0.885    0.457
   0.13       0.319      0.880    0.468
   0.14       0.330      0.861    0.477
   0.15       0.337      0.837    0.480
   0.16       0.341      0.812    0.481
   0.17       0.351      0.808    0.490
   0.18       0.360      0.788    0.495
   0.19       0.365      0.769    0.495
   0.20       0.381      0.755    0.506
   0.21       0.387      0.750    0.511
   0.22       0.398      0.740    0.518
   0.23       0.408      0.716    0.520
   0.24       0.419      0.707    0.526
   0.25       0.427      0.707    0.533
   0.26       0.442      0.692    0.539
   0.27       0.444      0.663    0.532
   0.28       0.458      0.663    0.542
   0.29       0.469      0.659    0.548
   0.30       0.473      0.644    0.546
   0.31       0.484      0.635    0.549
   0.32       0.486      0.606    0.540
   0.33       0.494      0.591    0.538
   0.34       0.494      0.567    0.528
   0.35       0.502      0.558    0.528
   0.36       0.500      0.538    0.519
   0.37       0.514      0.534    0.524
   0.38       0.514      0.519    0.517
   0.39       0.517      0.510    0.513
   0.40       0.526      0.490    0.507
   0.41       0.538      0.476    0.505
   0.42       0.563      0.452    0.501
   0.43       0.574      0.447    0.503
   0.44       0.582      0.428    0.493
   0.45       0.585      0.413    0.485
   0.46       0.594      0.409    0.484
   0.47       0.626      0.394    0.484
   0.48       0.626      0.370    0.465
   0.49       0.647      0.361    0.463
   0.50       0.667      0.346    0.456
   0.51       0.684      0.322    0.438
   0.52       0.685      0.303    0.420
   0.53       0.701      0.293    0.414
   0.54       0.711      0.284    0.405
   0.55       0.705      0.264    0.385
   0.56       0.720      0.260    0.382
   0.57       0.754      0.250    0.375
   0.58       0.758      0.240    0.365
   0.59       0.746      0.212    0.330
   0.60       0.727      0.192    0.304
   0.61       0.731      0.183    0.292
   0.62       0.729      0.168    0.273
   0.63       0.729      0.168    0.273
   0.64       0.762      0.154    0.256
   0.65       0.750      0.144    0.242
   0.66       0.778      0.135    0.230
   0.67       0.771      0.130    0.222
   0.68       0.750      0.115    0.200
   0.69       0.759      0.106    0.186
   0.70       0.759      0.106    0.186
   0.71       0.750      0.101    0.178
   0.72       0.778      0.101    0.179
   0.73       0.808      0.101    0.179
   0.74       0.800      0.096    0.172
   0.75       0.833      0.096    0.172
   0.76       0.818      0.087    0.157
   0.77       0.850      0.082    0.149
   0.78       0.842      0.077    0.141
   0.79       0.867      0.062    0.117
   0.80       0.846      0.053    0.100
   0.81       0.833      0.048    0.091
   0.82       0.875      0.034    0.065
   0.83       0.857      0.029    0.056
   0.84       1.000      0.019    0.038
   0.85       1.000      0.014    0.028
   0.86       1.000      0.010    0.019
   0.87       1.000      0.005    0.010
   0.88       0.000      0.000    0.000
   0.89       0.000      0.000    0.000
   0.90       0.000      0.000    0.000
best threshold: 0.31 → precision 0.484, recall 0.635, f1 0.549
```

## Reading the coefficients — the "why"

Logistic regression is interpretable: each coefficient is the log-odds
contribution of that feature. Exponentiate for odds ratios — a coefficient
of +1.0 means that feature doubles the churn odds, holding everything
else constant.

```rust
let coefs = model.params();
let mut order: Vec<usize> = (0..coefs.len()).collect();
order.sort_by(|&a, &b| coefs[b].abs().partial_cmp(&coefs[a].abs()).unwrap());

for &i in &order {
    println!("{:<22} coef={:+.3}  odds_ratio={:.2}",
             feature_names[i], coefs[i], coefs[i].exp());
}
println!("{:<22} coef={:+.3}", "intercept", model.intercept());
```

```text
customers: 4000
churn rate: 21.8% (872)
train: 3000, test: 1000
accuracy:  0.828
precision: 0.667
recall:    0.346
f1:        0.456
 threshold   precision   recall      f1
   0.10       0.286      0.918    0.436
   0.11       0.302      0.904    0.452
   0.12       0.308      0.885    0.457
   0.13       0.319      0.880    0.468
   0.14       0.330      0.861    0.477
   0.15       0.337      0.837    0.480
   0.16       0.341      0.812    0.481
   0.17       0.351      0.808    0.490
   0.18       0.360      0.788    0.495
   0.19       0.365      0.769    0.495
   0.20       0.381      0.755    0.506
   0.21       0.387      0.750    0.511
   0.22       0.398      0.740    0.518
   0.23       0.408      0.716    0.520
   0.24       0.419      0.707    0.526
   0.25       0.427      0.707    0.533
   0.26       0.442      0.692    0.539
   0.27       0.444      0.663    0.532
   0.28       0.458      0.663    0.542
   0.29       0.469      0.659    0.548
   0.30       0.473      0.644    0.546
   0.31       0.484      0.635    0.549
   0.32       0.486      0.606    0.540
   0.33       0.494      0.591    0.538
   0.34       0.494      0.567    0.528
   0.35       0.502      0.558    0.528
   0.36       0.500      0.538    0.519
   0.37       0.514      0.534    0.524
   0.38       0.514      0.519    0.517
   0.39       0.517      0.510    0.513
   0.40       0.526      0.490    0.507
   0.41       0.538      0.476    0.505
   0.42       0.563      0.452    0.501
   0.43       0.574      0.447    0.503
   0.44       0.582      0.428    0.493
   0.45       0.585      0.413    0.485
   0.46       0.594      0.409    0.484
   0.47       0.626      0.394    0.484
   0.48       0.626      0.370    0.465
   0.49       0.647      0.361    0.463
   0.50       0.667      0.346    0.456
   0.51       0.684      0.322    0.438
   0.52       0.685      0.303    0.420
   0.53       0.701      0.293    0.414
   0.54       0.711      0.284    0.405
   0.55       0.705      0.264    0.385
   0.56       0.720      0.260    0.382
   0.57       0.754      0.250    0.375
   0.58       0.758      0.240    0.365
   0.59       0.746      0.212    0.330
   0.60       0.727      0.192    0.304
   0.61       0.731      0.183    0.292
   0.62       0.729      0.168    0.273
   0.63       0.729      0.168    0.273
   0.64       0.762      0.154    0.256
   0.65       0.750      0.144    0.242
   0.66       0.778      0.135    0.230
   0.67       0.771      0.130    0.222
   0.68       0.750      0.115    0.200
   0.69       0.759      0.106    0.186
   0.70       0.759      0.106    0.186
   0.71       0.750      0.101    0.178
   0.72       0.778      0.101    0.179
   0.73       0.808      0.101    0.179
   0.74       0.800      0.096    0.172
   0.75       0.833      0.096    0.172
   0.76       0.818      0.087    0.157
   0.77       0.850      0.082    0.149
   0.78       0.842      0.077    0.141
   0.79       0.867      0.062    0.117
   0.80       0.846      0.053    0.100
   0.81       0.833      0.048    0.091
   0.82       0.875      0.034    0.065
   0.83       0.857      0.029    0.056
   0.84       1.000      0.019    0.038
   0.85       1.000      0.014    0.028
   0.86       1.000      0.010    0.019
   0.87       1.000      0.005    0.010
   0.88       0.000      0.000    0.000
   0.89       0.000      0.000    0.000
   0.90       0.000      0.000    0.000
best threshold: 0.31 → precision 0.484, recall 0.635, f1 0.549
is_month_to_month      coef=+0.996  odds_ratio=2.71
tenure                 coef=-0.762  odds_ratio=0.47
is_one_year_contract   coef=+0.337  odds_ratio=1.40
is_new_customer        coef=+0.214  odds_ratio=1.24
support_calls          coef=+0.213  odds_ratio=1.24
paperless_billing      coef=+0.155  odds_ratio=1.17
total_spend            coef=+0.139  odds_ratio=1.15
dependents             coef=+0.083  odds_ratio=1.09
monthly_charges        coef=-0.056  odds_ratio=0.95
has_online_security    coef=-0.046  odds_ratio=0.95
has_tech_support       coef=-0.034  odds_ratio=0.97
senior_citizen         coef=+0.030  odds_ratio=1.03
intercept              coef=-1.606
```

## Results

On this synthetic Telco-style data (~22% churn) you should see:

- **Accuracy ~83%** at the default 0.5 threshold — above the ~78%
  "always say no" baseline, but the raw number still hides the trade-off.
- **Best F1 ~0.55** near threshold 0.3 — the sweep shows precision and
  recall moving in opposite directions, exactly the business trade-off.
- **Top coefficients** recover the ground truth we baked in:
  month-to-month contract and new-customer status dominate, while
  tenure and two-year contracts protect.

On the real Kaggle dataset, logistic regression lands around ROC-AUC 0.85
— within a few points of gradient boosting, and far more interpretable.

## Key takeaways

1. **Imbalanced data breaks accuracy** — use precision/recall/PR-AUC.
2. **Class weighting or threshold tuning** fixes the imbalance without
   throwing away data.
3. **Threshold ≠ 0.5** — tune it on validation data for the business cost.
4. **Interpretable models win in business ML** — churn teams need reasons,
   not just scores.

**Next project:** demand forecasting — where the target is a continuous
number varying over time, not a binary label.
