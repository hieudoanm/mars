---
title: 'pandas vs Polars: Modern DataFrame Libraries Compared'
description: "Compare Python's pandas with Rust's Polars for DataFrames, tabular data manipulation, and analytics in notebook environments."
author: 'Project Mars Team'
date: '2026-11-14'
order: 14
tags: ['data-science', 'pandas', 'polars', 'rust', 'python', 'mars']
---

# pandas vs Polars: Tabular Data Processing Compared

pandas made DataFrames the default interface for tabular data in Python. Rust's **`polars`** brings a modern DataFrame engine with a focus on performance, parallel execution, and a clear expression API.

## What pandas does

pandas revolutionized data analysis in Python by introducing:

- **DataFrame** as a core data structure for tabular data
- **I/O** for CSV, JSON, Excel, SQL, and other formats
- **Data manipulation** via filtering, grouping, joining, and aggregating
- **Time series** support with datetime indexing
- **Integration** with NumPy, Matplotlib, and the broader ecosystem

It became the de facto standard for data wrangling and exploratory analysis.

## What Polars brings to Rust

**`polars`** is a modern DataFrame library designed for speed and ergonomics:

- **Apache Arrow-based** columnar memory format for efficient operations
- **Lazy evaluation** for query optimization
- **Parallel execution** by default
- **Expression API** for building complex queries in a readable way
- **Multi-threaded** I/O for large datasets
- **Zero-copy** operations where possible

The key difference: Polars compiles DataFrame operations to optimized native code and executes them in parallel, making it significantly faster for large-scale data processing.

## Comparison

| Feature            | pandas (Python)                  | Polars (Rust)                  |
| ------------------ | -------------------------------- | ------------------------------ |
| DataFrame creation | `pd.DataFrame({'a': [1, 2, 3]})` | `df! {"a" => [1, 2, 3]}`       |
| Filtering          | `df[df['a'] > 1]`                | `df.filter(col("a").gt(1))`    |
| Grouping           | `df.groupby('a').sum()`          | `df.groupby(["a"]).sum()`      |
| Performance        | Single-threaded, C-backed        | Multi-threaded, Arrow-native   |
| Lazy evaluation    | No                               | Yes, with query optimization   |
| Type safety        | Runtime                          | Compile-time                   |
| Integration        | NumPy, SciPy, Matplotlib, etc.   | ndarray, plotters, serde, etc. |

## Example: pandas

```python
import pandas as pd

df = pd.DataFrame({'a': [1, 2, 3], 'b': [4, 5, 6]})
result = df[df['a'] > 1].groupby('a').sum()
result
```

<div>

<table>
  <thead>
    <tr>
      <th></th>
      <th>b</th>
    </tr>
    <tr>
      <th>a</th>
      <th></th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th>2</th>
      <td>5</td>
    </tr>
    <tr>
      <th>3</th>
      <td>6</td>
    </tr>
  </tbody>
</table>
</div>

## Example: Polars

```rust
use polars::prelude::*;

let df = df! {
    "a" => &[1, 2, 3],
    "b" => &[4, 5, 6]
}.unwrap();
let result = df
    .lazy()
    .filter(col("a").gt(lit(1)))
    .group_by([col("a")])
    .agg([col("b").sum()])
    .sort(["a"], SortMultipleOptions::default())
    .collect()
    .unwrap();
println!("{:?}", result);
```

```text
shape: (2, 2)
┌─────┬─────┐
│ a   ┆ b   │
│ --- ┆ --- │
│ i32 ┆ i32 │
╞═════╪═════╡
│ 2   ┆ 5   │
│ 3   ┆ 6   │
└─────┴─────┘
```

## pandas basics

pandas is built around two objects: the one-dimensional `Series` and the
two-dimensional `DataFrame`. Most operations are vectorized — write them
once and they apply to every row.

```python
import pandas as pd
import numpy as np

# Creation: Series, DataFrame from dicts/arrays, and dtypes.
s = pd.Series([10, 20, 30], name="score")
df = pd.DataFrame({
    "name": ["ada", "grace", "linus"],
    "lang": ["rust", "cobol", "c"],
    "score": [92, 87, 95],
})
print(df.shape, df.dtypes.tolist())
df.head(2)
```

```text
(3, 3) [<StringDtype(storage='python', na_value=nan)>, <StringDtype(storage='python', na_value=nan)>, dtype('int64')]
```

<div>

<table>
  <thead>
    <tr>
      <th></th>
      <th>name</th>
      <th>lang</th>
      <th>score</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th>0</th>
      <td>ada</td>
      <td>rust</td>
      <td>92</td>
    </tr>
    <tr>
      <th>1</th>
      <td>grace</td>
      <td>cobol</td>
      <td>87</td>
    </tr>
  </tbody>
</table>
</div>

```python
# Selection: columns, rows, and boolean masks.
df["score"]                 # Series
df[["name", "score"]]       # DataFrame subset
df.loc[0, "name"]           # label-based scalar
df.iloc[1, 2]               # position-based scalar
df[df["score"] > 90]        # filter rows
```

<div>

<table>
  <thead>
    <tr>
      <th></th>
      <th>name</th>
      <th>lang</th>
      <th>score</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th>0</th>
      <td>ada</td>
      <td>rust</td>
      <td>92</td>
    </tr>
    <tr>
      <th>2</th>
      <td>linus</td>
      <td>c</td>
      <td>95</td>
    </tr>
  </tbody>
</table>
</div>

```python
# Assignment: new columns, transformed columns, rename.
df["passed"] = df["score"] >= 90
df["score_x2"] = df["score"] * 2
df = df.rename(columns={"score_x2": "double"})
df.drop(columns=["double"])
```

<div>

<table>
  <thead>
    <tr>
      <th></th>
      <th>name</th>
      <th>lang</th>
      <th>score</th>
      <th>passed</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th>0</th>
      <td>ada</td>
      <td>rust</td>
      <td>92</td>
      <td>True</td>
    </tr>
    <tr>
      <th>1</th>
      <td>grace</td>
      <td>cobol</td>
      <td>87</td>
      <td>False</td>
    </tr>
    <tr>
      <th>2</th>
      <td>linus</td>
      <td>c</td>
      <td>95</td>
      <td>True</td>
    </tr>
  </tbody>
</table>
</div>

```python
# Group-by: split-apply-combine.
df.groupby("passed")["score"].agg(["mean", "sum", "count"])
df.groupby("lang")["score"].max()
```

```text
lang
c        95
cobol    87
rust     92
Name: score, dtype: int64
```

```python
# Sorting, missing data, and summaries.
df.sort_values("score", ascending=False)
df_with_na = df.copy()
df_with_na.loc[0, "score"] = np.nan
df_with_na["score"].fillna(0), df_with_na.dropna(subset=["score"])
df["score"].describe()
```

```text
count     3.000000
mean     91.333333
std       4.041452
min      87.000000
25%      89.500000
50%      92.000000
75%      93.500000
max      95.000000
Name: score, dtype: float64
```

```python
# Combining tables: merge (SQL-style join) and concat.
left = pd.DataFrame({"id": [1, 2, 3], "name": ["a", "b", "c"]})
right = pd.DataFrame({"id": [2, 3, 4], "score": [90, 80, 70]})
left.merge(right, on="id", how="left")
pd.concat([left, right], ignore_index=True)
```

<div>

<table>
  <thead>
    <tr>
      <th></th>
      <th>id</th>
      <th>name</th>
      <th>score</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th>0</th>
      <td>1</td>
      <td>a</td>
      <td>NaN</td>
    </tr>
    <tr>
      <th>1</th>
      <td>2</td>
      <td>b</td>
      <td>NaN</td>
    </tr>
    <tr>
      <th>2</th>
      <td>3</td>
      <td>c</td>
      <td>NaN</td>
    </tr>
    <tr>
      <th>3</th>
      <td>2</td>
      <td>NaN</td>
      <td>90.0</td>
    </tr>
    <tr>
      <th>4</th>
      <td>3</td>
      <td>NaN</td>
      <td>80.0</td>
    </tr>
    <tr>
      <th>5</th>
      <td>4</td>
      <td>NaN</td>
      <td>70.0</td>
    </tr>
  </tbody>
</table>
</div>

```python
# Reshaping and mapping.
df.pivot_table(index="passed", columns="lang", values="score", aggfunc="mean")
df["name"].map(str.upper)
df.apply(lambda row: row["score"] * 2, axis=1)
```

```text
0    184
1    174
2    190
dtype: int64
```

## Polars basics

Polars is an Apache Arrow DataFrame engine: columns are contiguous typed
arrays, every transform is an expression over columns, and the same API
runs eagerly (`DataFrame`) or lazily (`LazyFrame`).

```rust
use polars::prelude::*;

// Creation: the df! macro and unwrap the Result it returns.
let df = df! {
    "name" => &["ada", "grace", "linus"],
    "lang" => &["rust", "cobol", "c"],
    "score" => &[92i32, 87, 95]
}.unwrap();
println!("shape={:?} cols={:?}", df.shape(), df.get_column_names());
df.head(Some(2))
```

```text
shape: (2, 2)
┌─────┬─────┐
│ a   ┆ b   │
│ --- ┆ --- │
│ i32 ┆ i32 │
╞═════╪═════╡
│ 2   ┆ 5   │
│ 3   ┆ 6   │
└─────┴─────┘
shape=(3, 3) cols=["name", "lang", "score"]
shape: (2, 3)
┌───────┬───────┬───────┐
│ name  ┆ lang  ┆ score │
│ ---   ┆ ---   ┆ ---   │
│ str   ┆ str   ┆ i32   │
╞═══════╪═══════╪═══════╡
│ ada   ┆ rust  ┆ 92    │
│ grace ┆ cobol ┆ 87    │
└───────┴───────┴───────┘
```

```rust
// Selection: select columns, filter rows by expression.
df.select(["name", "score"]).unwrap();
df.clone().lazy().filter(col("score").gt(lit(90))).collect().unwrap()
```

```text
shape: (2, 2)
┌─────┬─────┐
│ a   ┆ b   │
│ --- ┆ --- │
│ i32 ┆ i32 │
╞═════╪═════╡
│ 2   ┆ 5   │
│ 3   ┆ 6   │
└─────┴─────┘
shape=(3, 3) cols=["name", "lang", "score"]
shape: (2, 3)
┌───────┬──────┬───────┐
│ name  ┆ lang ┆ score │
│ ---   ┆ ---  ┆ ---   │
│ str   ┆ str  ┆ i32   │
╞═══════╪══════╪═══════╡
│ ada   ┆ rust ┆ 92    │
│ linus ┆ c    ┆ 95    │
└───────┴──────┴───────┘
```

```rust
// New columns via with_columns; literals broadcast.
let df2 = df
    .clone()
    .lazy()
    .with_columns([
        (col("score") * lit(2)).alias("double"),
        (col("score").gt_eq(lit(90))).alias("passed"),
    ])
    .collect()
    .unwrap();
df2
```

```text
shape: (2, 2)
┌─────┬─────┐
│ a   ┆ b   │
│ --- ┆ --- │
│ i32 ┆ i32 │
╞═════╪═════╡
│ 2   ┆ 5   │
│ 3   ┆ 6   │
└─────┴─────┘
shape=(3, 3) cols=["name", "lang", "score"]
shape: (3, 5)
┌───────┬───────┬───────┬────────┬────────┐
│ name  ┆ lang  ┆ score ┆ double ┆ passed │
│ ---   ┆ ---   ┆ ---   ┆ ---    ┆ ---    │
│ str   ┆ str   ┆ i32   ┆ i32    ┆ bool   │
╞═══════╪═══════╪═══════╪════════╪════════╡
│ ada   ┆ rust  ┆ 92    ┆ 184    ┆ true   │
│ grace ┆ cobol ┆ 87    ┆ 174    ┆ false  │
│ linus ┆ c     ┆ 95    ┆ 190    ┆ true   │
└───────┴───────┴───────┴────────┴────────┘
```

```rust
// Group-by aggregation — the split-apply-combine equivalent.
df.clone().lazy()
    .group_by([col("lang")])
    .agg([
        col("score").mean().alias("mean"),
        col("score").sum().alias("sum"),
        col("score").count().alias("n"),
    ])
    .collect()
    .unwrap()
```

```text
shape: (2, 2)
┌─────┬─────┐
│ a   ┆ b   │
│ --- ┆ --- │
│ i32 ┆ i32 │
╞═════╪═════╡
│ 2   ┆ 5   │
│ 3   ┆ 6   │
└─────┴─────┘
shape=(3, 3) cols=["name", "lang", "score"]
shape: (3, 4)
┌───────┬──────┬─────┬─────┐
│ lang  ┆ mean ┆ sum ┆ n   │
│ ---   ┆ ---  ┆ --- ┆ --- │
│ str   ┆ f64  ┆ i32 ┆ u32 │
╞═══════╪══════╪═════╪═════╡
│ rust  ┆ 92.0 ┆ 92  ┆ 1   │
│ cobol ┆ 87.0 ┆ 87  ┆ 1   │
│ c     ┆ 95.0 ┆ 95  ┆ 1   │
└───────┴──────┴─────┴─────┘
```

```rust
// Sorting by a column, descending is the default flag away.
df.clone()
    .lazy()
    .sort(["score"], SortMultipleOptions::default())
    .collect()
    .unwrap();
df.get_column_names()
```

```text
shape: (2, 2)
┌─────┬─────┐
│ a   ┆ b   │
│ --- ┆ --- │
│ i32 ┆ i32 │
╞═════╪═════╡
│ 2   ┆ 5   │
│ 3   ┆ 6   │
└─────┴─────┘
shape=(3, 3) cols=["name", "lang", "score"]
["name", "lang", "score"]
```

```rust
// Joins: inner/left on a key column.
let left = df! { "id" => &[1i32, 2, 3], "name" => &["a", "b", "c"] }.unwrap();
let right = df! { "id" => &[2i32, 3, 4], "score" => &[90i32, 80, 70] }.unwrap();
left.join(
    &right,
    ["id"],
    ["id"],
    JoinArgs::new(JoinType::Left),
    None,
)
.unwrap()
```

```text
shape: (2, 2)
┌─────┬─────┐
│ a   ┆ b   │
│ --- ┆ --- │
│ i32 ┆ i32 │
╞═════╪═════╡
│ 2   ┆ 5   │
│ 3   ┆ 6   │
└─────┴─────┘
shape=(3, 3) cols=["name", "lang", "score"]
shape: (3, 3)
┌─────┬──────┬───────┐
│ id  ┆ name ┆ score │
│ --- ┆ ---  ┆ ---   │
│ i32 ┆ str  ┆ i32   │
╞═════╪══════╪═══════╡
│ 1   ┆ a    ┆ null  │
│ 2   ┆ b    ┆ 90    │
│ 3   ┆ c    ┆ 80    │
└─────┴──────┴───────┘
```

```rust
// The lazy engine: build a query plan, inspect it, then collect once.
let lazy = df.clone()
    .lazy()
    .filter(col("score").gt(lit(85)))
    .group_by([col("lang")])
    .agg([col("score").max().alias("best")])
    .sort(["best"], SortMultipleOptions::default());
println!("{}", lazy.explain(false).unwrap());
lazy.collect().unwrap()
```

```text
shape: (2, 2)
┌─────┬─────┐
│ a   ┆ b   │
│ --- ┆ --- │
│ i32 ┆ i32 │
╞═════╪═════╡
│ 2   ┆ 5   │
│ 3   ┆ 6   │
└─────┴─────┘
shape=(3, 3) cols=["name", "lang", "score"]
SORT BY [col("best")]
  AGGREGATE[maintain_order: false]
    [col("score").max().alias("best")] BY [col("lang")]
    FROM
    FILTER col("score") > 85
    FROM
      DF ["name", "lang", "score"]; PROJECT */3 COLUMNS
shape: (3, 2)
┌───────┬──────┐
│ lang  ┆ best │
│ ---   ┆ ---  │
│ str   ┆ i32  │
╞═══════╪══════╡
│ cobol ┆ 87   │
│ rust  ┆ 92   │
│ c     ┆ 95   │
└───────┴──────┘
```

## When to use each

- **pandas** in Python when you need the vast ecosystem, familiar syntax, or compatibility with existing Python workflows.
- **polars** in Rust when you need performance for large datasets, parallel execution, or want to avoid the Python interpreter overhead.

## Try it in Project Mars

Both ecosystems share one `.mars` document: Python cells run in a persistent interpreter, Rust cells on the replay runtime with `// :dep` Cargo dependencies — variables persist across cells within each language's own session.

Group-by aggregation — pandas' split-apply-combine, once per language:

```python
# pandas side.
import pandas as pd

df = pd.DataFrame({
    "group": ["a", "a", "b", "b"],
    "value": [1.0, 3.0, 2.0, 4.0],
})
df.groupby("group")["value"].agg(["mean", "sum"])
```

<div>

<table>
  <thead>
    <tr>
      <th></th>
      <th>mean</th>
      <th>sum</th>
    </tr>
    <tr>
      <th>group</th>
      <th></th>
      <th></th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th>a</th>
      <td>2.0</td>
      <td>4.0</td>
    </tr>
    <tr>
      <th>b</th>
      <td>3.0</td>
      <td>6.0</td>
    </tr>
  </tbody>
</table>
</div>

```rust
use polars::prelude::*;

// polars side: lazy group-by aggregation, collected eagerly.
let df = df! {
    "group" => &["a", "a", "b", "b"],
    "value" => &[1.0, 3.0, 2.0, 4.0]
}.unwrap();
df.clone().lazy()
    .group_by([col("group")])
    .agg([col("value").mean().alias("mean"), col("value").sum().alias("sum")])
    .sort(["group"], SortMultipleOptions::default())
    .collect()
    .unwrap()
```

```text
shape: (2, 2)
┌─────┬─────┐
│ a   ┆ b   │
│ --- ┆ --- │
│ i32 ┆ i32 │
╞═════╪═════╡
│ 2   ┆ 5   │
│ 3   ┆ 6   │
└─────┴─────┘
shape=(3, 3) cols=["name", "lang", "score"]
SORT BY [col("best")]
  AGGREGATE[maintain_order: false]
    [col("score").max().alias("best")] BY [col("lang")]
    FROM
    FILTER col("score") > 85
    FROM
      DF ["name", "lang", "score"]; PROJECT */3 COLUMNS
shape: (2, 3)
┌───────┬──────┬─────┐
│ group ┆ mean ┆ sum │
│ ---   ┆ ---  ┆ --- │
│ str   ┆ f64  ┆ f64 │
╞═══════╪══════╪═════╡
│ a     ┆ 2.0  ┆ 4.0 │
│ b     ┆ 3.0  ┆ 6.0 │
└───────┴──────┴─────┘
```

## How Project Mars supports both

Project Mars supports both pandas and Polars in their respective language runtimes:

- **Python cells** can use pandas with standard library imports
- **Rust cells** can use Polars via Cargo dependencies
- Both can coexist in the same `.mars` notebook
- DataFrames persist across cells within each language runtime

Start with the [getting started guide](/docs/getting-started) to explore pandas and Polars in Project Mars notebooks.
