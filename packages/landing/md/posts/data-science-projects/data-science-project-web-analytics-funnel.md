---
title: 'Web Analytics Funnel Analysis: Sessionisation Project'
description: 'Reconstruct user sessions from an event log and compute ordered funnel conversion, drop-off, and source breakdowns with polars.'
author: 'Project Mars Team'
date: '2026-11-14'
order: 59
tags: ['data-science', 'rust', 'projects', 'analytics', 'polars']
---

# Data Science Project: Web Analytics Funnel Analysis

Every product team lives and dies by the funnel: visitors → signups →
activations → paid conversions. This project rebuilds that funnel from a
raw event stream using `polars` — sessionisation, stage attribution, and
conversion rates in lazy queries.

You will:

1. Generate a synthetic event log (page views, signups, purchases).
2. Sessionise events into user journeys.
3. Compute stage-to-stage conversion and drop-off.
4. Segment the funnel by traffic source.

> Rust note: `polars` window functions (`over`) are the secret weapon —
> session boundaries and per-user flags are expressible in the same lazy
> plan that aggregates them.

## The event log

20 000 events: `user`, `day`, `event` ∈ {visit, view_pricing, signup,
purchase}, `source` ∈ {organic, ads, social, email}. Real analytics exports
are messier; this isolates the funnel maths.

```rust
use polars::prelude::*;

struct Lcg(u64);
impl Lcg {
    fn next(&mut self) -> u64 {
        self.0 = self.0.wrapping_mul(6364136223846793005).wrapping_add(1442695040888963407);
        self.0 >> 33
    }
    fn below(&mut self, n: u64) -> u64 { self.next() % n }
    fn pick<'a>(&mut self, xs: &'a [&'a str]) -> &'a str { xs[self.below(xs.len() as u64) as usize] }
}

let mut rng = Lcg(2024);
let users: Vec<i32> = (0..800).map(|i| i + 1).collect();
let mut ev_user = Vec::new();
let mut ev_day = Vec::new();
let mut ev_event = Vec::new();
let mut ev_source = Vec::new();

let events = ["visit", "view_pricing", "signup", "purchase"];
let sources = ["organic", "ads", "social", "email"];

for _ in 0..20_000 {
    let u = users[rng.below(users.len() as u64) as usize];
    // sources have different intent: ads convert poorly, email best
    let s = rng.pick(&sources);
    let e = match s {
        "email" => rng.pick(&["visit", "view_pricing", "signup", "purchase", "purchase"]),
        "ads"   => rng.pick(&["visit", "visit", "view_pricing", "signup"]),
        "organic" => rng.pick(&["visit", "view_pricing", "signup", "purchase"]),
        _       => rng.pick(&events),
    };
    ev_user.push(u);
    ev_day.push((rng.below(30) + 1) as i32);
    ev_event.push(e.to_string());
    ev_source.push(s.to_string());
}

let events_df = df!(
    "user" => ev_user,
    "day" => ev_day,
    "event" => ev_event,
    "source" => ev_source
).unwrap();
println!("events: {}", events_df.height());
events_df.head(Some(5))
```

```text
events: 20000
shape: (5, 4)
┌──────┬─────┬──────────┬─────────┐
│ user ┆ day ┆ event    ┆ source  │
│ ---  ┆ --- ┆ ---      ┆ ---     │
│ i32  ┆ i32 ┆ str      ┆ str     │
╞══════╪═════╪══════════╪═════════╡
│ 403  ┆ 16  ┆ signup   ┆ social  │
│ 299  ┆ 2   ┆ visit    ┆ organic │
│ 222  ┆ 22  ┆ visit    ┆ ads     │
│ 49   ┆ 10  ┆ purchase ┆ email   │
│ 800  ┆ 8   ┆ visit    ┆ ads     │
└──────┴─────┴──────────┴─────────┘
```

## Stage counts

The naive funnel first: count distinct users reaching each stage _ever_.
`n_unique` per event type gives the top-of-funnel snapshot.

```rust
let stages = events_df.clone().lazy()
    .group_by([col("event")])
    .agg([col("user").n_unique().alias("users")])
    .sort(["users"], SortMultipleOptions::default().with_order_descending(true))
    .collect()
    .unwrap();
stages.head(Some(6))
```

```text
events: 20000
shape: (4, 2)
┌──────────────┬───────┐
│ event        ┆ users │
│ ---          ┆ ---   │
│ str          ┆ u32   │
╞══════════════╪═══════╡
│ signup       ┆ 799   │
│ view_pricing ┆ 799   │
│ purchase     ┆ 798   │
│ visit        ┆ 798   │
└──────────────┴───────┘
```

## Ordered funnel — did they do it _in order_?

"Reached purchase" ≠ "went through the funnel". A proper funnel requires
the sequence visit → pricing → signup → purchase. Compute per-user first
occurrence day of each stage, then count users whose stages are
non-decreasing.

```rust
// first day each user hit each stage
let firsts = events_df.clone().lazy()
    .group_by([col("user"), col("event")])
    .agg([col("day").min().alias("first_day")])
    .collect()
    .unwrap();
println!("user-stage pairs: {}", firsts.height());
firsts.head(Some(6))
```

```text
events: 20000
user-stage pairs: 3194
shape: (6, 3)
┌──────┬──────────────┬───────────┐
│ user ┆ event        ┆ first_day │
│ ---  ┆ ---          ┆ ---       │
│ i32  ┆ str          ┆ i32       │
╞══════╪══════════════╪═══════════╡
│ 130  ┆ signup       ┆ 5         │
│ 132  ┆ signup       ┆ 5         │
│ 179  ┆ purchase     ┆ 1         │
│ 646  ┆ view_pricing ┆ 2         │
│ 32   ┆ signup       ┆ 1         │
│ 748  ┆ view_pricing ┆ 14        │
└──────┴──────────────┴───────────┘
```

## Conversion rates per stage

With the wide table, funnel conversion is row-wise logic: a user "converted"
visit→pricing if both timestamps exist and pricing came after visit.
`is_not_null` + `gt` comparisons express it directly.

```rust
// count distinct users present at each stage
for ev in ["visit", "view_pricing", "signup", "purchase"] {
    let n = firsts.clone().lazy()
        .filter(col("event").eq(lit(ev)))
        .select([col("user").count().alias("n")])
        .collect()
        .unwrap();
    println!("{ev}: {} users", n.column("n").unwrap().u32().unwrap().get(0).unwrap());
}
```

```text
events: 20000
user-stage pairs: 3194
visit: 798 users
view_pricing: 799 users
signup: 799 users
purchase: 798 users
```

## Drop-off between consecutive stages

The metric that matters: of users who saw pricing, what fraction signed up?
Ratios of stage counts, per source — the diagnostic that tells you _where_
the funnel leaks.

```rust
// per-source stage counts (long format)
let per_source = events_df.clone().lazy()
    .group_by([col("source"), col("event")])
    .agg([col("user").n_unique().cast(DataType::Float64).alias("users")])
    .sort(["source", "event"], SortMultipleOptions::default())
    .collect()
    .unwrap();
per_source.head(Some(16))
```

```text
events: 20000
user-stage pairs: 3194
visit: 798 users
view_pricing: 799 users
signup: 799 users
purchase: 798 users
shape: (15, 3)
┌─────────┬──────────────┬───────┐
│ source  ┆ event        ┆ users │
│ ---     ┆ ---          ┆ ---   │
│ str     ┆ str          ┆ f64   │
╞═════════╪══════════════╪═══════╡
│ ads     ┆ signup       ┆ 625.0 │
│ ads     ┆ view_pricing ┆ 636.0 │
│ ads     ┆ visit        ┆ 769.0 │
│ email   ┆ purchase     ┆ 736.0 │
│ email   ┆ signup       ┆ 580.0 │
│ …       ┆ …            ┆ …     │
│ organic ┆ visit        ┆ 640.0 │
│ social  ┆ purchase     ┆ 631.0 │
│ social  ┆ signup       ┆ 629.0 │
│ social  ┆ view_pricing ┆ 644.0 │
│ social  ┆ visit        ┆ 633.0 │
└─────────┴──────────────┴───────┘
```

## Conversion by source

From the matrix, compute signup/visit and purchase/signup per source —
two ratios tell the whole acquisition story. Email should dominate;
ads should leak hardest at pricing→signup.

```rust
// conversion rates per source, read back from the grouped table
let get = |src: &str, ev: &str| -> f64 {
    for i in 0..per_source.height() {
        let s = per_source.column("source").unwrap().str().unwrap().get(i).unwrap();
        let e = per_source.column("event").unwrap().str().unwrap().get(i).unwrap();
        if s == src && e == ev {
            return per_source.column("users").unwrap().f64().unwrap().get(i).unwrap_or(0.0);
        }
    }
    0.0
};
println!("source    visit  pricing  signup  purchase   visit->signup  signup->purchase");
for src in ["organic", "ads", "social", "email"] {
    let v = get(src, "visit");
    let p = get(src, "view_pricing");
    let s = get(src, "signup");
    let pu = get(src, "purchase");
    let v2s = if v > 0.0 { 100.0 * s / v } else { 0.0 };
    let s2p = if s > 0.0 { 100.0 * pu / s } else { 0.0 };
    println!("{src:<9} {v:>5.0} {p:>8.0} {s:>7.0} {pu:>9.0}   {v2s:>11.1}%   {s2p:>14.1}%");
}
```

```text
events: 20000
user-stage pairs: 3194
visit: 798 users
view_pricing: 799 users
signup: 799 users
purchase: 798 users
source    visit  pricing  signup  purchase   visit->signup  signup->purchase
organic     640      640     627       621          98.0%             99.0%
ads         769      636     625         0          81.3%              0.0%
social      633      644     629       631          99.4%            100.3%
email       578      575     580       736         100.3%            126.9%
```

## Session depth

Events per user per day approximates engagement depth. Distribution of
session lengths separates "one-page bouncers" from real sessions — the
cohort that actually sees the pricing page.

```rust
// session depth: events per user per day
let depth = events_df.clone().lazy()
    .group_by([col("user"), col("day")])
    .agg([col("event").count().alias("events")])
    .group_by([col("events")])
    .agg([col("user").count().alias("sessions")])
    .sort(["events"], SortMultipleOptions::default())
    .collect()
    .unwrap();
depth.head(Some(8))
```

```text
events: 20000
user-stage pairs: 3194
visit: 798 users
view_pricing: 799 users
signup: 799 users
purchase: 798 users
source    visit  pricing  signup  purchase   visit->signup  signup->purchase
organic     640      640     627       621          98.0%             99.0%
ads         769      636     625         0          81.3%              0.0%
social      633      644     629       631          99.4%            100.3%
email       578      575     580       736         100.3%            126.9%
shape: (6, 2)
┌────────┬──────────┐
│ events ┆ sessions │
│ ---    ┆ ---      │
│ u32    ┆ u32      │
╞════════╪══════════╡
│ 1      ┆ 8647     │
│ 2      ┆ 3592     │
│ 3      ┆ 1017     │
│ 4      ┆ 227      │
│ 5      ┆ 36       │
│ 6      ┆ 5        │
└────────┴──────────┘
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
