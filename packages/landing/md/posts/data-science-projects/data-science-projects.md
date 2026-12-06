---
title: '10 Data Science Projects Every Analyst Should Build'
description: 'A curated list of 10 essential data science projects covering profiling, cleaning, EDA, time series, segmentation, experimentation, anomaly detection, funnels, risk, and networks in Rust.'
author: 'Project Mars Team'
date: '2026-11-14'
order: 51
tags: ['data-science', 'projects', 'beginner', 'tutorial', 'mars']
---

# 10 Data Science Projects Every Analyst Should Build

Libraries are means; projects are ends. These ten notebooks take the Rust
data-science stack — `polars`, `ndarray`, `statrs`, `petgraph`, `plotters` —
and apply it to the analyses every working data scientist actually runs:
profiling, cleaning, EDA, time series, segmentation, experimentation,
anomaly detection, funnels, risk, and networks.

Each project is self-contained: synthetic data is generated in-notebook so
the analysis is reproducible end-to-end, and every cell prints or plots its
own evidence.

## Project overview

| #   | Project                                                                               | Libraries         | Core skill                |
| --- | ------------------------------------------------------------------------------------- | ----------------- | ------------------------- |
| 1   | [Descriptive Statistics Dashboard](/blog/data-science-project-descriptive-statistics) | polars            | profiling, group-by       |
| 2   | [Data Cleaning Pipeline](/blog/data-science-project-data-cleaning)                    | polars, csv       | messy-data wrangling      |
| 3   | [EDA and Correlation Analysis](/blog/data-science-project-eda-correlations)           | ndarray, plotters | multivariate EDA          |
| 4   | [Time Series Analysis](/blog/data-science-project-time-series-analysis)               | ndarray, statrs   | decomposition             |
| 5   | [RFM Customer Segmentation](/blog/data-science-project-rfm-analysis)                  | polars            | unsupervised segmentation |
| 6   | [A/B Test Analysis](/blog/data-science-project-ab-test-analysis)                      | statrs, ndarray   | hypothesis testing        |
| 7   | [Anomaly Detection](/blog/data-science-project-anomaly-detection)                     | statrs, ndarray   | robust statistics         |
| 8   | [Web Analytics Funnel](/blog/data-science-project-web-analytics-funnel)               | polars            | sessionisation            |
| 9   | [Stock Returns Analysis](/blog/data-science-project-stock-returns-analysis)           | ndarray, statrs   | risk metrics              |
| 10  | [Network Analysis](/blog/data-science-project-network-analysis)                       | petgraph          | graph analytics           |

## How to use this series

Work through them in order if you're new to the stack — projects 1–3 build
the tabular-data foundation, 4–7 the statistical one, 8–10 the applied one.
Each notebook ends with a "Next steps" section pointing at the library
deep-dives in [data-science-libraries](/blog/data-science-libraries).

## Try it in Project Mars

Every project notebook is a standard `.mars` document: markdown cells for
the narrative, Rust cells for the analysis. Open one in the desktop app or
run it headlessly:

```bash
mars notebook run data-science-project-descriptive-statistics.mars
```

Dependencies are declared in each notebook's metadata and resolved on first
run — `polars`, `ndarray`, `statrs`, `petgraph`, `plotters`, `rand` are all
pure-Rust crates, so the whole series runs without a Python interpreter.

```rust
// A taste of the stack: polars lazy group-by in five lines.
use polars::prelude::*;

let df = df! {
    "dept" => &["eng", "eng", "sales", "sales", "ops"],
    "salary" => &[95.0f64, 102.0, 71.0, 68.0, 58.0]
}.unwrap();

df.lazy()
    .group_by([col("dept")])
    .agg([col("salary").mean().round(1, RoundMode::HalfAwayFromZero).alias("avg")])
    .sort(["avg"], SortMultipleOptions::default().with_order_descending(true))
    .collect()
    .unwrap()
```

```text
shape: (3, 2)
┌───────┬──────┐
│ dept  ┆ avg  │
│ ---   ┆ ---  │
│ str   ┆ f64  │
╞═══════╪══════╡
│ eng   ┆ 98.5 │
│ sales ┆ 69.5 │
│ ops   ┆ 58.0 │
└───────┴──────┘
```

## Companion series

- [Data Science Libraries](/blog/data-science-libraries) — the tool-by-tool
  comparisons (pandas vs polars, numpy vs ndarray, scipy vs statrs, …)
- [Machine Learning Projects](/blog/machine-learning-projects) — the
  predictive counterpart: classification, regression, NLP, vision
- [Machine Learning Libraries](/blog/machine-learning-libraries) — the
  model-building crates (linfa, burn, tch, …)
