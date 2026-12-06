---
title: 'Data Cleaning Pipeline: From Messy to Analysis-Ready'
description: 'Clean a messy transactions table with polars: normalise casing, fix dtypes, drop duplicates and invalid rows, and validate the result.'
author: 'Project Mars Team'
date: '2026-11-14'
order: 53
tags: ['data-science', 'rust', 'projects', 'polars', 'data-cleaning']
---

# Data Science Project: Data Cleaning Pipeline

Real-world exports are dirty: inconsistent casing, stray whitespace,
"N/A" strings in numeric columns, duplicated rows, impossible values.
This project builds a **repeatable cleaning pipeline** — the unglamorous
half of every analysis — using `polars` expressions and the `csv` crate.

You will:

1. Parse a deliberately messy CSV into a typed frame.
2. Normalise strings, coerce dtypes, and handle missing markers.
3. Remove duplicates and reject out-of-range rows.
4. Assert the cleaned contract before downstream use.

> Rust note: cleaning is where lazy evaluation pays off — each
> `with_columns`/`filter` is a plan node, and `collect` runs the whole
> pipeline once, fused.

## The messy extract

`orders_raw.csv` simulates an ERP export: mixed-case categories, `""` and
`"N/A"` sentinels, a duplicated row, a negative quantity, and a stray
non-numeric price.

```rust
use polars::prelude::*;

let df = df! {
    "id" => &[1i32, 2, 3, 4, 5, 6, 6, 8, 9, 10],
    "customer" => &["Ada", "alan ", "BOB", "cy", "Di", "ed", "fi", "gus", "hal", "ida"],
    "category" => &["Electronics", "electronics", "Books", "books", "ELECTRONICS",
                    "Books", "Books", "Home", "Electronics", "Books"],
    "quantity" => &[2i32, 1, 3, 0, -1, 2, 2, 1, 1, 4],
    "price" => &["129.99", "N/A", "19.50", "12.00", "89.00",
                 "15.25", "15.25", "45.00", "199.00", "18.75"],
    "note" => &["ok", "ok", "ok", "ok", "ok", "ok", "ok", "ok", "ok", "N/A"]
}.unwrap();
df.head(Some(4))
```

```text
shape: (4, 6)
┌─────┬──────────┬─────────────┬──────────┬────────┬──────┐
│ id  ┆ customer ┆ category    ┆ quantity ┆ price  ┆ note │
│ --- ┆ ---      ┆ ---         ┆ ---      ┆ ---    ┆ ---  │
│ i32 ┆ str      ┆ str         ┆ i32      ┆ str    ┆ str  │
╞═════╪══════════╪═════════════╪══════════╪════════╪══════╡
│ 1   ┆ Ada      ┆ Electronics ┆ 2        ┆ 129.99 ┆ ok   │
│ 2   ┆ alan     ┆ electronics ┆ 1        ┆ N/A    ┆ ok   │
│ 3   ┆ BOB      ┆ Books       ┆ 3        ┆ 19.50  ┆ ok   │
│ 4   ┆ cy       ┆ books       ┆ 0        ┆ 12.00  ┆ ok   │
└─────┴──────────┴─────────────┴──────────┴────────┴──────┘
```

## Step 1 — inspect before touching

Profile the raw frame first: which columns inferred as strings, where the
sentinels live, how many duplicates `id` already has. Cleaning without this
step is guessing.

```rust
println!("schema: {:?}", df.schema());
println!("shape: {:?}", df.shape());
df.clone().lazy()
    .group_by([col("category")])
    .agg([col("id").count().alias("rows")])
    .collect()
    .unwrap()
```

```text
schema: Schema { fields: {"id": Int32, "customer": String, "category": String, "quantity": Int32, "price": String, "note": String}, metadata: () }
shape: (10, 6)
shape: (6, 2)
┌─────────────┬──────┐
│ category    ┆ rows │
│ ---         ┆ ---  │
│ str         ┆ u32  │
╞═════════════╪══════╡
│ ELECTRONICS ┆ 1    │
│ electronics ┆ 1    │
│ Home        ┆ 1    │
│ Books       ┆ 4    │
│ books       ┆ 1    │
│ Electronics ┆ 2    │
└─────────────┴──────┘
```

## Step 2 — normalise strings

`str.to_lowercase` + `str.strip_chars` handle the casing and whitespace
mess. Categories become a controlled vocabulary; customer names are trimmed
but keep their case for display.

```rust
let normalised = df.clone().lazy()
    .with_columns([
        col("category").str().to_lowercase(),
        col("customer").str().replace_all(lit(" "), lit(""), true),
        col("note").str().replace_all(lit("N/A"), lit(""), true),
    ])
    .collect()
    .unwrap();
normalised.head(Some(4))
```

```text
schema: Schema { fields: {"id": Int32, "customer": String, "category": String, "quantity": Int32, "price": String, "note": String}, metadata: () }
shape: (10, 6)
shape: (4, 6)
┌─────┬──────────┬─────────────┬──────────┬────────┬──────┐
│ id  ┆ customer ┆ category    ┆ quantity ┆ price  ┆ note │
│ --- ┆ ---      ┆ ---         ┆ ---      ┆ ---    ┆ ---  │
│ i32 ┆ str      ┆ str         ┆ i32      ┆ str    ┆ str  │
╞═════╪══════════╪═════════════╪══════════╪════════╪══════╡
│ 1   ┆ Ada      ┆ electronics ┆ 2        ┆ 129.99 ┆ ok   │
│ 2   ┆ alan     ┆ electronics ┆ 1        ┆ N/A    ┆ ok   │
│ 3   ┆ BOB      ┆ books       ┆ 3        ┆ 19.50  ┆ ok   │
│ 4   ┆ cy       ┆ books       ┆ 0        ┆ 12.00  ┆ ok   │
└─────┴──────────┴─────────────┴──────────┴────────┴──────┘
```

## Step 3 — coerce and sentinel-fix numerics

`quantity` is already Int64; `price` needs `"N/A"` mapped to null _before_
the float cast, otherwise the parse fails. `replace_strict` + `cast` is the
pipeline idiom.

```rust
let typed = normalised.lazy()
    .filter(col("price").neq(lit("N/A")))
    .with_columns([col("price").cast(DataType::Float64)])
    .collect()
    .unwrap();
// verify the dtypes landed
println!("dtypes: {:?}", typed.schema());
typed.head(Some(4))
```

```text
schema: Schema { fields: {"id": Int32, "customer": String, "category": String, "quantity": Int32, "price": String, "note": String}, metadata: () }
shape: (10, 6)
dtypes: Schema { fields: {"id": Int32, "customer": String, "category": String, "quantity": Int32, "price": Float64, "note": String}, metadata: () }
shape: (4, 6)
┌─────┬──────────┬─────────────┬──────────┬────────┬──────┐
│ id  ┆ customer ┆ category    ┆ quantity ┆ price  ┆ note │
│ --- ┆ ---      ┆ ---         ┆ ---      ┆ ---    ┆ ---  │
│ i32 ┆ str      ┆ str         ┆ i32      ┆ f64    ┆ str  │
╞═════╪══════════╪═════════════╪══════════╪════════╪══════╡
│ 1   ┆ Ada      ┆ electronics ┆ 2        ┆ 129.99 ┆ ok   │
│ 3   ┆ BOB      ┆ books       ┆ 3        ┆ 19.5   ┆ ok   │
│ 4   ┆ cy       ┆ books       ┆ 0        ┆ 12.0   ┆ ok   │
│ 5   ┆ Di       ┆ electronics ┆ -1       ┆ 89.0   ┆ ok   │
└─────┴──────────┴─────────────┴──────────┴────────┴──────┘
```

## Step 4 — drop duplicates and impossible rows

Two rules: `unique` on `id` (keep first), and `quantity > 0` — a negative
order quantity is a refund mis-keyed as a sale, not data to average in.

```rust
let cleaned = typed.lazy()
    .filter(col("id").is_first_distinct())
    .filter(col("quantity").gt(lit(0i32)))
    .filter(col("price").gt_eq(lit(0.0f64)))
    .collect()
    .unwrap();
println!("raw={} cleaned={}", df.height(), cleaned.height());
cleaned.head(Some(6))
```

```text
schema: Schema { fields: {"id": Int32, "customer": String, "category": String, "quantity": Int32, "price": String, "note": String}, metadata: () }
shape: (10, 6)
dtypes: Schema { fields: {"id": Int32, "customer": String, "category": String, "quantity": Int32, "price": Float64, "note": String}, metadata: () }
raw=10 cleaned=6
shape: (6, 6)
┌─────┬──────────┬─────────────┬──────────┬────────┬──────┐
│ id  ┆ customer ┆ category    ┆ quantity ┆ price  ┆ note │
│ --- ┆ ---      ┆ ---         ┆ ---      ┆ ---    ┆ ---  │
│ i32 ┆ str      ┆ str         ┆ i32      ┆ f64    ┆ str  │
╞═════╪══════════╪═════════════╪══════════╪════════╪══════╡
│ 1   ┆ Ada      ┆ electronics ┆ 2        ┆ 129.99 ┆ ok   │
│ 3   ┆ BOB      ┆ books       ┆ 3        ┆ 19.5   ┆ ok   │
│ 6   ┆ ed       ┆ books       ┆ 2        ┆ 15.25  ┆ ok   │
│ 8   ┆ gus      ┆ home        ┆ 1        ┆ 45.0   ┆ ok   │
│ 9   ┆ hal      ┆ electronics ┆ 1        ┆ 199.0  ┆ ok   │
│ 10  ┆ ida      ┆ books       ┆ 4        ┆ 18.75  ┆      │
└─────┴──────────┴─────────────┴──────────┴────────┴──────┘
```

## Step 5 — assert the contract

A cleaning pipeline is only done when the output satisfies invariants:
no null prices in the kept rows, categories inside the vocabulary, ids
unique. `assert` on collected stats turns silent corruption into a loud
failure.

```rust
let price_nulls = cleaned.column("price").unwrap().null_count();
let cats = cleaned.clone().lazy()
    .select([col("category").unique()])
    .collect()
    .unwrap();
let dup_ids = cleaned.height()
    - cleaned.clone().lazy().filter(col("id").is_first_distinct()).collect().unwrap().height();

assert_eq!(price_nulls, 0, "cleaned prices must be non-null");
assert_eq!(dup_ids, 0, "cleaned ids must be unique");
println!("categories: {:?}", cats.column("category").unwrap().str().unwrap().iter().flatten().collect::<Vec<_>>());
println!("contract OK — {} rows ready for analysis", cleaned.height());
```

```text
schema: Schema { fields: {"id": Int32, "customer": String, "category": String, "quantity": Int32, "price": String, "note": String}, metadata: () }
shape: (10, 6)
dtypes: Schema { fields: {"id": Int32, "customer": String, "category": String, "quantity": Int32, "price": Float64, "note": String}, metadata: () }
raw=10 cleaned=6
categories: ["books", "home", "electronics"]
contract OK — 6 rows ready for analysis
```

## Step 6 — the cleaned aggregate

With trust restored, the same frame answers the question the export was for:
revenue by category. This is the payoff cell — everything upstream exists to
make this number correct.

```rust
cleaned.lazy()
    .with_columns([(col("quantity").cast(DataType::Float64) * col("price")).alias("revenue")])
    .group_by([col("category")])
    .agg([
        col("revenue").sum().round(2, RoundMode::HalfAwayFromZero).alias("total_revenue"),
        col("id").count().alias("orders"),
        col("quantity").sum().alias("units"),
    ])
    .sort(["total_revenue"], SortMultipleOptions::default().with_order_descending(true))
    .collect()
    .unwrap()
```

```text
schema: Schema { fields: {"id": Int32, "customer": String, "category": String, "quantity": Int32, "price": String, "note": String}, metadata: () }
shape: (10, 6)
dtypes: Schema { fields: {"id": Int32, "customer": String, "category": String, "quantity": Int32, "price": Float64, "note": String}, metadata: () }
raw=10 cleaned=6
categories: ["home", "books", "electronics"]
contract OK — 6 rows ready for analysis
shape: (3, 4)
┌─────────────┬───────────────┬────────┬───────┐
│ category    ┆ total_revenue ┆ orders ┆ units │
│ ---         ┆ ---           ┆ ---    ┆ ---   │
│ str         ┆ f64           ┆ u32    ┆ i32   │
╞═════════════╪═══════════════╪════════╪═══════╡
│ electronics ┆ 458.98        ┆ 2      ┆ 3     │
│ books       ┆ 164.0         ┆ 3      ┆ 9     │
│ home        ┆ 45.0          ┆ 1      ┆ 1     │
└─────────────┴───────────────┴────────┴───────┘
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
