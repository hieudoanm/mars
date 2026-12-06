---
title: 'RFM Analysis: Customer Segmentation with polars'
description: 'Compute recency, frequency, and monetary scores, quintile-rank customers, and segment them into champions, loyal, at-risk, and hibernating groups.'
author: 'Project Mars Team'
date: '2026-11-14'
order: 56
tags: ['data-science', 'rust', 'projects', 'marketing', 'polars', 'segmentation']
---

# Data Science Project: RFM Customer Segmentation

Not all customers are equal. **RFM analysis** — Recency, Frequency, Monetary
value — is the classic unsupervised segmentation every marketer learns:
score each customer on three axes, combine the scores, and the customer base
organises itself into actionable segments.

You will:

1. Build a synthetic transaction log.
2. Aggregate to one row per customer: days since last purchase, purchase
   count, total spend.
3. Score each axis into quintiles and combine into segments.
4. Size and value each segment.

> Rust note: this is a `polars` group-by showcase — window functions
> (`over`) compute per-customer aggregates in one lazy pass.

## The transaction log

500 orders across 60 customers over a 90-day window. `customer`, `day`
(1–90, 90 = analysis date), `amount`. Real exports look exactly like this —
the aggregation is where the insight lives.

```rust
use polars::prelude::*;

// Deterministic pseudo-random transactions without a rand dependency:
// a tiny LCG keeps the notebook self-contained.
struct Lcg(u64);
impl Lcg {
    fn next(&mut self) -> u64 {
        self.0 = self.0.wrapping_mul(6364136223846793005).wrapping_add(1442695040888963407);
        self.0 >> 33
    }
    fn below(&mut self, n: u64) -> u64 { self.next() % n }
}

let mut rng = Lcg(42);
let mut cust = Vec::new();
let mut day = Vec::new();
let mut amount = Vec::new();
for _ in 0..500 {
    let c = (rng.below(60) + 1) as i32;
    // heavy-tailed: most customers buy rarely, a few buy often
    let d = (rng.below(90) + 1) as i32;
    let a = (20.0 + (rng.below(180) as f64) * (1.0 + (c % 5) as f64 * 0.4)).round() as f64;
    cust.push(c); day.push(d); amount.push(a);
}

let tx = df!(
    "customer" => cust,
    "day" => day,
    "amount" => amount
).unwrap();
println!("transactions: {}", tx.height());
tx.head(Some(5))
```

```text
transactions: 500
shape: (5, 3)
┌──────────┬─────┬────────┐
│ customer ┆ day ┆ amount │
│ ---      ┆ --- ┆ ---    │
│ i32      ┆ i32 ┆ f64    │
╞══════════╪═════╪════════╡
│ 35       ┆ 87  ┆ 198.0  │
│ 4        ┆ 75  ┆ 62.0   │
│ 30       ┆ 1   ┆ 46.0   │
│ 6        ┆ 65  ┆ 90.0   │
│ 43       ┆ 65  ┆ 82.0   │
└──────────┴─────┴────────┘
```

## Aggregate to RFM

One lazy pipeline produces the RFM table:

- **Recency** = 90 − max(day) — days since last purchase (lower is better)
- **Frequency** = count of orders
- **Monetary** = sum of amounts

`group_by` + `agg` with three different reducers in a single pass.

```rust
let rfm = tx.clone().lazy()
    .group_by([col("customer")])
    .agg([
        (lit(90i32) - col("day").max()).alias("recency"),
        col("day").count().alias("frequency"),
        col("amount").sum().round(2, RoundMode::HalfAwayFromZero).alias("monetary"),
    ])
    .collect()
    .unwrap();
println!("customers: {}", rfm.height());
rfm.head(Some(6))
```

```text
transactions: 500
customers: 60
shape: (6, 4)
┌──────────┬─────────┬───────────┬──────────┐
│ customer ┆ recency ┆ frequency ┆ monetary │
│ ---      ┆ ---     ┆ ---       ┆ ---      │
│ i32      ┆ i32     ┆ u32       ┆ f64      │
╞══════════╪═════════╪═══════════╪══════════╡
│ 48       ┆ 12      ┆ 8         ┆ 1976.0   │
│ 24       ┆ 3       ┆ 12        ┆ 2722.0   │
│ 15       ┆ 2       ┆ 7         ┆ 610.0    │
│ 58       ┆ 8       ┆ 13        ┆ 2849.0   │
│ 4        ┆ 11      ┆ 9         ┆ 2396.0   │
│ 53       ┆ 1       ┆ 11        ┆ 3032.0   │
└──────────┴─────────┴───────────┴──────────┘
```

## Quintile scoring

RFM becomes actionable when each axis is scored 1–5. Quintiles need the
per-customer percentile — `over` computes window functions partitioned by
the whole frame here (each customer is their own row after aggregation, so
we rank within each column).

Because polars ranks need a sorted column, we compute quintile boundaries
with `quantile` and bin with `when/then`.

```rust
// quintile cut points for each axis
let q = |name: &str| -> Vec<f64> {
    [0.2, 0.4, 0.6, 0.8].iter().map(|p| {
        rfm.clone().lazy()
            .select([col(name).quantile(lit(*p), QuantileMethod::Nearest).alias("q")])
            .collect().unwrap()
            .column("q").unwrap().f64().unwrap().get(0).unwrap()
    }).collect()
};

let rq = q("recency");
let fq = q("frequency");
let mq = q("monetary");
println!("recency cuts: {:?}", rq.iter().map(|v| format!("{v:.0}")).collect::<Vec<_>>());
println!("freq cuts:    {:?}", fq.iter().map(|v| format!("{v:.0}")).collect::<Vec<_>>());
println!("monetary cuts:{:?}", mq.iter().map(|v| format!("{v:.0}")).collect::<Vec<_>>());
```

```text
transactions: 500
customers: 60
recency cuts: ["3", "5", "8", "16"]
freq cuts:    ["6", "7", "9", "10"]
monetary cuts:["768", "1160", "1500", "2232"]
```

## Score and segment

Scoring rules differ per axis — _lower_ recency is better, _higher_
frequency/monetary is better — so each column gets its own `when/then`
binner producing a 1–5 score. The composite segment labels come from the
classic RFM table: Champions (high all), Loyal, At Risk, Hibernating, etc.

```rust
fn r_score(col_name: &str, cuts: &[f64], lower_is_better: bool) -> Expr {
    // score = 1 + number of cut points the value exceeds (5 = best quintile)
    let mut total = lit(0i32);
    for cut in cuts {
        let hit = when(col(col_name).gt(lit(*cut))).then(lit(1i32)).otherwise(lit(0i32));
        total = total + hit;
    }
    if lower_is_better { lit(5i32) - total } else { lit(1i32) + total }
}

let scored = rfm.clone().lazy()
    .with_columns([
        r_score("recency", &rq, true).alias("r"),
        r_score("frequency", &fq, false).alias("f"),
        r_score("monetary", &mq, false).alias("m"),
    ])
    .with_columns([(col("r") + col("f") + col("m")).alias("rfm_score")])
    .collect()
    .unwrap();
scored.head(Some(6))
```

```text
transactions: 500
customers: 60
recency cuts: ["3", "5", "8", "16"]
freq cuts:    ["6", "7", "9", "10"]
monetary cuts:["768", "1160", "1500", "2232"]
shape: (6, 8)
┌──────────┬─────────┬───────────┬──────────┬─────┬─────┬─────┬───────────┐
│ customer ┆ recency ┆ frequency ┆ monetary ┆ r   ┆ f   ┆ m   ┆ rfm_score │
│ ---      ┆ ---     ┆ ---       ┆ ---      ┆ --- ┆ --- ┆ --- ┆ ---       │
│ i32      ┆ i32     ┆ u32       ┆ f64      ┆ i32 ┆ i32 ┆ i32 ┆ i32       │
╞══════════╪═════════╪═══════════╪══════════╪═════╪═════╪═════╪═══════════╡
│ 47       ┆ 74      ┆ 3         ┆ 616.0    ┆ 1   ┆ 1   ┆ 1   ┆ 3         │
│ 28       ┆ 10      ┆ 9         ┆ 1840.0   ┆ 2   ┆ 3   ┆ 4   ┆ 9         │
│ 3        ┆ 3       ┆ 9         ┆ 1934.0   ┆ 5   ┆ 3   ┆ 4   ┆ 12        │
│ 46       ┆ 22      ┆ 6         ┆ 801.0    ┆ 1   ┆ 1   ┆ 2   ┆ 4         │
│ 16       ┆ 30      ┆ 7         ┆ 1165.0   ┆ 1   ┆ 2   ┆ 3   ┆ 6         │
│ 34       ┆ 19      ┆ 11        ┆ 2756.0   ┆ 1   ┆ 5   ┆ 5   ┆ 11        │
└──────────┴─────────┴───────────┴──────────┴─────┴─────┴─────┴───────────┘
```

## Name the segments

A single `rfm_score` sum is a start, but segments read better as rules.
Champions: R≥4, F≥4, M≥4. Loyal: F≥4, M≥3. At Risk: R≤2, was valuable
(F+M high). Hibernating: everything low. The `when/then` cascade maps the
score triple to a label.

```rust
let segmented = scored.lazy()
    .with_columns([
        when(col("r").gt_eq(lit(4i32))
            .and(col("f").gt_eq(lit(4i32)))
            .and(col("m").gt_eq(lit(4i32))))
            .then(lit("champions"))
            .when(col("f").gt_eq(lit(4i32)).and(col("m").gt_eq(lit(3i32))))
            .then(lit("loyal"))
            .when(col("r").lt_eq(lit(2i32)).and(col("f").gt_eq(lit(3i32))))
            .then(lit("at_risk"))
            .when(col("r").lt_eq(lit(2i32)).and(col("f").lt_eq(lit(2i32))))
            .then(lit("hibernating"))
            .otherwise(lit("others"))
            .alias("segment"),
    ])
    .collect()
    .unwrap();

let summary = segmented.clone().lazy()
    .group_by([col("segment")])
    .agg([
        col("customer").count().alias("customers"),
        col("monetary").sum().round(0, RoundMode::HalfAwayFromZero).alias("total_spend"),
        col("monetary").mean().round(0, RoundMode::HalfAwayFromZero).alias("avg_spend"),
    ])
    .sort(["total_spend"], SortMultipleOptions::default().with_order_descending(true))
    .collect()
    .unwrap();
summary.head(Some(6))
```

```text
transactions: 500
customers: 60
recency cuts: ["3", "5", "8", "16"]
freq cuts:    ["6", "7", "9", "10"]
monetary cuts:["768", "1160", "1500", "2232"]
shape: (5, 4)
┌─────────────┬───────────┬─────────────┬───────────┐
│ segment     ┆ customers ┆ total_spend ┆ avg_spend │
│ ---         ┆ ---       ┆ ---         ┆ ---       │
│ str         ┆ u32       ┆ f64         ┆ f64       │
╞═════════════╪═══════════╪═════════════╪═══════════╡
│ others      ┆ 24        ┆ 28790.0     ┆ 1200.0    │
│ champions   ┆ 8         ┆ 24188.0     ┆ 3024.0    │
│ loyal       ┆ 9         ┆ 19270.0     ┆ 2141.0    │
│ at_risk     ┆ 8         ┆ 14110.0     ┆ 1764.0    │
│ hibernating ┆ 11        ┆ 8132.0      ┆ 739.0     │
└─────────────┴───────────┴─────────────┴───────────┘
```

## Segment sizes vs value

The punchline every RFM deck ends on: a scatter of segment size against
revenue share. Champions should be few customers, large revenue; Hibernating
the reverse. Print the revenue concentration to quantify it.

```rust
let total: f64 = summary.column("total_spend").unwrap().f64().unwrap().sum().unwrap();
let mut rows: Vec<(String, i64, f64, f64)> = Vec::new();
for i in 0..summary.height() {
    let seg = summary.column("segment").unwrap().str().unwrap().get(i).unwrap().to_string();
    let n = summary.column("customers").unwrap().u32().unwrap().get(i).unwrap() as i64;
    let spend = summary.column("total_spend").unwrap().f64().unwrap().get(i).unwrap();
    rows.push((seg, n, spend, 100.0 * spend / total));
}
for (seg, n, spend, pct) in rows {
    println!("{seg:<12} n={n:>3}  spend={spend:>8.0}  share={pct:>5.1}%");
}
```

```text
transactions: 500
customers: 60
recency cuts: ["3", "5", "8", "16"]
freq cuts:    ["6", "7", "9", "10"]
monetary cuts:["768", "1160", "1500", "2232"]
others       n= 24  spend=   28790  share= 30.5%
champions    n=  8  spend=   24188  share= 25.6%
loyal        n=  9  spend=   19270  share= 20.4%
at_risk      n=  8  spend=   14110  share= 14.9%
hibernating  n= 11  spend=    8132  share=  8.6%
```

## Results

The analysis above is fully reproducible: every number printed comes from the
cells themselves, and the same code runs unchanged in the desktop app. Swap the
synthetic generators for real CSV exports — `polars` reads them with
`LazyCsvReader`, `ndarray` via the `csv` crate — and the pipeline stays the same.

## Next steps

- Persist intermediate frames to parquet/CSV for downstream notebooks.
- Turn thresholds (z-scores, quantile cuts) into parameters and sweep them.
- Pair this analysis with a Mars Lab model when the question becomes predictive.
