---
title: 'Descriptive Statistics Dashboard: A Data Profiling Project'
description: 'Build a descriptive statistics dashboard with polars: schema profiling, group-by aggregates, and distribution summaries on a synthetic sales dataset.'
author: 'Project Mars Team'
date: '2026-11-14'
order: 52
tags: ['data-science', 'rust', 'projects', 'polars', 'eda']
---

# Data Science Project: Descriptive Statistics Dashboard

Before any modelling, analysts profile the data: how many rows, what ranges,
what missing values, how the numbers distribute across groups. This project
builds a **descriptive statistics dashboard** for an employee dataset using
`polars` — the Rust DataFrame engine benchmarked against pandas in
[data-science-library-pandas-vs-polars](/blog/data-science-library-pandas-vs-polars).

You will:

1. Construct a realistic tabular dataset in memory.
2. Compute per-column summary statistics (count, mean, std, min, max, median).
3. Break the profile down by department with group-by aggregation.
4. Rank departments and export a compact results table.

> Rust note: `polars` lazy queries are the star here — `group_by` + `agg` +
> `collect` is the split-apply-combine pattern, and everything stays in one
> process with no Python interop.

## The dataset

A synthetic `employees` table with five columns:

| Column       | Type   | Notes                          |
| ------------ | ------ | ------------------------------ |
| `name`       | string | employee id-style names        |
| `department` | string | engineering / sales / ops / hr |
| `salary`     | float  | annual salary in k$            |
| `years`      | int    | tenure in years                |
| `bonus`      | float  | annual bonus, some nulls       |

The point of a dashboard is that it should survive real data — nulls, mixed
magnitudes, categorical groupings — so the dataset deliberately includes a
missing bonus and departments of very different sizes.

```rust
use polars::prelude::*;

// Build the employees table directly with the df! macro.
let df = df! {
    "name" => &["ana", "bo", "cy", "di", "ed", "fi", "gus", "hal",
                "ida", "jan", "kim", "leo", "mia", "ned", "ova", "pat"],
    "department" => &["eng", "eng", "eng", "eng", "sales", "sales", "sales",
                      "sales", "ops", "ops", "ops", "ops", "hr", "hr", "hr", "hr"],
    "salary" => &[95.0f64, 102.0, 88.0, 110.0, 71.0, 68.0, 75.0, 66.0,
                  58.0, 61.0, 55.0, 63.0, 74.0, 79.0, 70.0, 82.0],
    "years" => &[6i32, 9, 3, 12, 4, 7, 2, 5, 8, 11, 6, 9, 4, 6, 3, 7],
    "bonus" => &[Some(12.0f64), Some(15.0), Some(8.0), None, Some(10.0), None,
                 Some(14.0), Some(9.0), Some(6.0), Some(11.0), None,
                 Some(7.0), Some(5.0), Some(8.0), Some(6.0), Some(10.0)]
}.unwrap();

println!("shape={:?}", df.shape());
df.head(Some(4))
```

```text
shape=(16, 5)
shape: (4, 5)
┌──────┬────────────┬────────┬───────┬───────┐
│ name ┆ department ┆ salary ┆ years ┆ bonus │
│ ---  ┆ ---        ┆ ---    ┆ ---   ┆ ---   │
│ str  ┆ str        ┆ f64    ┆ i32   ┆ f64   │
╞══════╪════════════╪════════╪═══════╪═══════╡
│ ana  ┆ eng        ┆ 95.0   ┆ 6     ┆ 12.0  │
│ bo   ┆ eng        ┆ 102.0  ┆ 9     ┆ 15.0  │
│ cy   ┆ eng        ┆ 88.0   ┆ 3     ┆ 8.0   │
│ di   ┆ eng        ┆ 110.0  ┆ 12    ┆ null  │
└──────┴────────────┴────────┴───────┴───────┘
```

## Overall profile

The first dashboard panel: one row per numeric column with the standard
spread statistics. `null_count` matters as much as `mean` — a salary column
with 30% missing is a data-quality incident, not a footnote.

```rust
// pandas equivalent: df.describe().T plus df.isna().sum()
df.clone().lazy()
    .select([
        col("salary").count().alias("n"),
        col("salary").mean().alias("mean"),
        col("salary").std(1).alias("std"),
        col("salary").min().alias("min"),
        col("salary").max().alias("max"),
        col("salary").median().alias("median"),
        col("bonus").null_count().alias("bonus_nulls"),
    ])
    .collect()
    .unwrap()
```

```text
shape=(16, 5)
shape: (1, 7)
┌─────┬─────────┬───────────┬──────┬───────┬────────┬─────────────┐
│ n   ┆ mean    ┆ std       ┆ min  ┆ max   ┆ median ┆ bonus_nulls │
│ --- ┆ ---     ┆ ---       ┆ ---  ┆ ---   ┆ ---    ┆ ---         │
│ u32 ┆ f64     ┆ f64       ┆ f64  ┆ f64   ┆ f64    ┆ u32         │
╞═════╪═════════╪═══════════╪══════╪═══════╪════════╪═════════════╡
│ 16  ┆ 76.0625 ┆ 15.855467 ┆ 55.0 ┆ 110.0 ┆ 72.5   ┆ 3           │
└─────┴─────────┴───────────┴──────┴───────┴────────┴─────────────┘
```

## Profile by department

Unconditional stats hide structure. Grouping by `department` answers the
questions stakeholders actually ask: who pays most, who stays longest, and
which bonus pool leaks nulls.

```rust
// pandas equivalent: df.groupby("department").agg(...)
df.clone().lazy()
    .group_by([col("department")])
    .agg([
        col("salary").count().alias("n"),
        col("salary").mean().round(2, RoundMode::HalfAwayFromZero).alias("avg_salary"),
        col("salary").max().alias("top_salary"),
        col("years").mean().round(2, RoundMode::HalfAwayFromZero).alias("avg_tenure"),
        col("bonus").mean().round(2, RoundMode::HalfAwayFromZero).alias("avg_bonus"),
        col("bonus").null_count().alias("missing_bonus"),
    ])
    .sort(["avg_salary"], SortMultipleOptions::default().with_order_descending(true))
    .collect()
    .unwrap()
```

```text
shape=(16, 5)
shape: (4, 7)
┌────────────┬─────┬────────────┬────────────┬────────────┬───────────┬───────────────┐
│ department ┆ n   ┆ avg_salary ┆ top_salary ┆ avg_tenure ┆ avg_bonus ┆ missing_bonus │
│ ---        ┆ --- ┆ ---        ┆ ---        ┆ ---        ┆ ---       ┆ ---           │
│ str        ┆ u32 ┆ f64        ┆ f64        ┆ f64        ┆ f64       ┆ u32           │
╞════════════╪═════╪════════════╪════════════╪════════════╪═══════════╪═══════════════╡
│ eng        ┆ 4   ┆ 98.75      ┆ 110.0      ┆ 7.5        ┆ 11.67     ┆ 1             │
│ hr         ┆ 4   ┆ 76.25      ┆ 82.0       ┆ 5.0        ┆ 7.25      ┆ 0             │
│ sales      ┆ 4   ┆ 70.0       ┆ 75.0       ┆ 4.5        ┆ 11.0      ┆ 1             │
│ ops        ┆ 4   ┆ 59.25      ┆ 63.0       ┆ 8.5        ┆ 8.0       ┆ 1             │
└────────────┴─────┴────────────┴────────────┴────────────┴───────────┴───────────────┘
```

## Tenure distribution

A histogram-style panel: bucket `years` into career stages and count heads.
`cut`-style bucketing in polars is an expression, so the bins are explicit
`when/then` arms rather than a magic argument.

```rust
// pandas equivalent: pd.cut(df.years, bins=[0,3,6,9,12]).value_counts()
df.clone().lazy()
    .with_columns([
        when(col("years").lt(lit(4))).then(lit("0-3"))
            .when(col("years").lt(lit(7))).then(lit("4-6"))
            .when(col("years").lt(lit(10))).then(lit("7-9"))
            .otherwise(lit("10+"))
            .alias("tenure_band"),
    ])
    .group_by([col("tenure_band")])
    .agg([col("name").count().alias("employees")])
    .sort(["tenure_band"], SortMultipleOptions::default())
    .collect()
    .unwrap()
```

```text
shape=(16, 5)
shape: (4, 2)
┌─────────────┬───────────┐
│ tenure_band ┆ employees │
│ ---         ┆ ---       │
│ str         ┆ u32       │
╞═════════════╪═══════════╡
│ 0-3         ┆ 3         │
│ 10+         ┆ 2         │
│ 4-6         ┆ 6         │
│ 7-9         ┆ 5         │
└─────────────┴───────────┘
```

## Department × band crosstab

Pivot the two panels together: average salary by department and tenure band.
This is where `group_by` on two keys earns its keep — one pass, nested
aggregation, ready for a heatmap in the next project.

```rust
// pandas equivalent: df.pivot_table(index="department",
//   columns="tenure_band", values="salary", aggfunc="mean")
df.clone().lazy()
    .with_columns([
        when(col("years").lt(lit(4))).then(lit("junior"))
            .when(col("years").lt(lit(8))).then(lit("mid"))
            .otherwise(lit("senior"))
            .alias("level"),
    ])
    .group_by([col("department"), col("level")])
    .agg([col("salary").mean().round(1, RoundMode::HalfAwayFromZero).alias("avg_salary")])
    .sort(["department", "level"], SortMultipleOptions::default())
    .collect()
    .unwrap()
```

```text
shape=(16, 5)
shape: (9, 3)
┌────────────┬────────┬────────────┐
│ department ┆ level  ┆ avg_salary │
│ ---        ┆ ---    ┆ ---        │
│ str        ┆ str    ┆ f64        │
╞════════════╪════════╪════════════╡
│ eng        ┆ junior ┆ 88.0       │
│ eng        ┆ mid    ┆ 95.0       │
│ eng        ┆ senior ┆ 106.0      │
│ hr         ┆ junior ┆ 70.0       │
│ hr         ┆ mid    ┆ 78.3       │
│ ops        ┆ mid    ┆ 55.0       │
│ ops        ┆ senior ┆ 60.7       │
│ sales      ┆ junior ┆ 75.0       │
│ sales      ┆ mid    ┆ 68.3       │
└────────────┴────────┴────────────┘
```

## Export the dashboard

The final cell flattens everything a dashboard needs into one long table:
metric name + value, easy to serialize to JSON or feed straight into a
charting cell. `select` + `with_columns` of literals is the idiomatic way to
stack heterogeneous stats.

```rust
// Build a tidy metric/value table from the aggregates above.
let dept = df.clone().lazy()
    .group_by([col("department")])
    .agg([col("salary").mean().round(2, RoundMode::HalfAwayFromZero).alias("avg_salary")])
    .collect()
    .unwrap();
let n_rows = df.height();
let n_depts = dept.height();

let metrics = df!(
    "metric" => &["rows", "departments", "avg_salary_all", "max_salary"],
    "value" => &[
        n_rows as f64,
        n_depts as f64,
        df.column("salary").unwrap().f64().unwrap().mean().unwrap(),
        df.column("salary").unwrap().f64().unwrap().max().unwrap(),
    ]
).unwrap();
metrics
```

```text
shape=(16, 5)
shape: (4, 2)
┌────────────────┬─────────┐
│ metric         ┆ value   │
│ ---            ┆ ---     │
│ str            ┆ f64     │
╞════════════════╪═════════╡
│ rows           ┆ 16.0    │
│ departments    ┆ 4.0     │
│ avg_salary_all ┆ 76.0625 │
│ max_salary     ┆ 110.0   │
└────────────────┴─────────┘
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
