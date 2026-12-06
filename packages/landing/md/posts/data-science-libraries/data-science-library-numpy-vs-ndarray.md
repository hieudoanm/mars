---
title: 'NumPy vs ndarray: Choosing the Right Array Library'
description: "Compare Python's NumPy with Rust's ndarray for n-dimensional arrays and numerical computing in notebook environments."
author: 'Project Mars Team'
date: '2026-11-14'
order: 13
tags: ['data-science', 'numpy', 'ndarray', 'rust', 'python', 'mars']
---

# NumPy vs ndarray: Numerical Computing Compared

NumPy is the foundation of numerical computing in Python. Rust's **`ndarray`** provides n-dimensional arrays, slicing, broadcasting-style operations, and efficient numerical routines—compiled to native code with no interpreter overhead.

## What NumPy does

NumPy introduced the concept of n-dimensional arrays to Python, enabling:

- Efficient array storage and memory management
- Vectorized operations without explicit loops
- Broadcasting for element-wise operations across arrays of different shapes
- Linear algebra primitives
- Integration with the broader scientific Python ecosystem

It became the default data structure for numerical work, and nearly every Python data science library builds on it.

## What ndarray brings to Rust

**`ndarray`** is Rust's answer to NumPy's array model:

- **N-dimensional arrays** with generic element types
- **Efficient storage** via contiguous memory layouts
- **Slicing and views** without copying data
- **Broadcasting-style operations** through explicit APIs
- **Linear algebra** via integration with BLAS/LAPACK
- **Zero-cost abstractions** that compile to optimized native code

The key difference: ndarray compiles array operations to native machine code, so tight numerical loops run at C-like speeds without leaving Rust.

## Comparison

| Feature           | NumPy (Python)                  | ndarray (Rust)                      |
| ----------------- | ------------------------------- | ----------------------------------- |
| Array creation    | `np.array([1, 2, 3])`           | `array![1, 2, 3]`                   |
| Slicing           | `arr[1:5, ::2]`                 | `arr.slice(s![1..5, ..;2])`         |
| Broadcasting      | Automatic                       | Explicit APIs, compile-time checked |
| Type safety       | Runtime                         | Compile-time                        |
| Performance       | C-backed via NumPy              | Native compilation, no interpreter  |
| Memory management | Reference counting              | RAII, no garbage collector          |
| Integration       | Pandas, SciPy, Matplotlib, etc. | Polars, faer, plotters, etc.        |

## Example: NumPy

```python
import numpy as np

arr = np.array([[1, 2, 3], [4, 5, 6]])
result = arr * 2  # Element-wise multiplication
result
```

```text
array([[ 2,  4,  6],
       [ 8, 10, 12]])
```

## Example: ndarray

```rust
use ndarray::prelude::*;

let arr = array![[1, 2, 3], [4, 5, 6]];
let result = &arr * 2; // Element-wise multiplication
println!("{:?}", result);
```

```text
[[2, 4, 6],
 [8, 10, 12]], shape=[2, 3], strides=[3, 1], layout=Cc (0x5), const ndim=2
```

## NumPy basics

NumPy's core object is the `ndarray`: a fixed-size, homogeneous, n-dimensional
array. Everything below uses only `numpy` itself — no pandas, no SciPy.

```python
import numpy as np

# Creation: from nested lists, ranges, and helpers.
a = np.array([[1, 2, 3], [4, 5, 6]])
r = np.arange(12).reshape(3, 4)
print(a.dtype, a.shape)          # int64 (2, 3)
print(r)
np.linspace(0, 1, 5)             # five evenly spaced points
np.zeros((2, 2)), np.ones(3), np.eye(2)
```

```text
int64 (2, 3)
[[ 0  1  2  3]
 [ 4  5  6  7]
 [ 8  9 10 11]]
```

```text
(array([[0., 0.],
       [0., 0.]]), array([1., 1., 1.]), array([[1., 0.],
       [0., 1.]]))
```

```python
# Indexing and slicing — rows, columns, negatives, and masks.
a[0, 1]          # scalar: row 0, column 1
a[:, 1]          # whole column
a[-1]            # last row
a[a > 3]         # boolean mask -> 1-D array of matches
a[0, 1:3]        # slice inside a row
```

```text
array([2, 3])
```

```python
# Reshaping and rearranging.
a.T                     # transpose
r.reshape(4, 3)         # same data, new shape (must keep size)
a.flatten()             # copy as 1-D
np.stack([a[0], a[1]])  # join along a new axis
```

```text
array([[1, 2, 3],
       [4, 5, 6]])
```

```python
# Broadcasting: (2, 3) + (3,) lines the shapes up automatically.
a + np.array([10, 20, 30])
a * 2
np.array([[1], [2]]) + np.array([1, 2, 3])  # (2,1) + (3,) -> (2,3)
```

```text
array([[2, 3, 4],
       [3, 4, 5]])
```

```python
# Reductions along axes.
a.sum(), a.mean(), a.std()
a.sum(axis=0)    # per-column totals
a.min(), a.max(), a.argmax()
```

```text
(np.int64(1), np.int64(6), np.int64(5))
```

```python
# Linear algebra primitives.
m = np.array([[4.0, 7.0], [2.0, 6.0]])
np.linalg.det(m), np.linalg.inv(m)
a @ np.array([1, 0, 1])   # matrix-vector product via @
np.dot(a, np.ones(3))
```

```text
array([ 6., 15.])
```

```python
# Random numbers from a seeded generator (reproducible).
rng = np.random.default_rng(42)
rng.random((2, 3))
rng.integers(0, 10, size=5)
```

```text
array([7, 7, 7, 7, 5])
```

```python
# Array manipulation and selection.
np.concatenate([a, a])          # stack rows
np.vstack([a, a]), np.hstack([a, a])
np.where(a > 3, a, 0)           # element-wise choose
np.sort(a, axis=1), np.unique(np.array([1, 2, 2, 3]))
np.clip(a, 2, 5), np.cumsum(a)
```

```text
(array([[2, 2, 3],
       [4, 5, 5]]), array([ 1,  3,  6, 10, 15, 21]))
```

## ndarray basics

`ndarray` gives Rust n-dimensional arrays with static shapes where you want
them, owned storage, and iterator-friendly APIs. Cells share one Cargo
session, so `use` statements persist.

```rust
use ndarray::prelude::*;

// Creation: array! macro, From<Vec>, and constructors.
let a = array![[1, 2, 3], [4, 5, 6]];
let r = Array::from_shape_vec((3, 4), (0..12).collect()).unwrap();
println!("shape={:?} dim={:?}", a.shape(), a.dim());
println!("{r}");
Array2::<f64>::zeros((2, 2))
```

```text
[[2, 4, 6],
 [8, 10, 12]], shape=[2, 3], strides=[3, 1], layout=Cc (0x5), const ndim=2
shape=[2, 3] dim=(2, 3)
[[0, 1, 2, 3],
 [4, 5, 6, 7],
 [8, 9, 10, 11]]
[[0.0, 0.0],
 [0.0, 0.0]], shape=[2, 2], strides=[2, 1], layout=Cc (0x5), const ndim=2
```

```rust
// Slicing with the s! macro — rows, columns, ranges, steps.
let row = a.slice(s![0, ..]);
let col = a.slice(s![.., 1]);
let corner = a.slice(s![1.., 1..]);
let rev = a.slice(s![..;-1, ..]);
println!("row={row:?} col={col:?} corner={corner:?} rev={rev:?}");
a[[0, 2]]
```

```text
[[2, 4, 6],
 [8, 10, 12]], shape=[2, 3], strides=[3, 1], layout=Cc (0x5), const ndim=2
shape=[2, 3] dim=(2, 3)
[[0, 1, 2, 3],
 [4, 5, 6, 7],
 [8, 9, 10, 11]]
row=[1, 2, 3], shape=[3], strides=[1], layout=CFcf (0xf), const ndim=1 col=[2, 5], shape=[2], strides=[3], layout=Custom (0x0), const ndim=1 corner=[[5, 6]], shape=[1, 2], strides=[0, 1], layout=CFcf (0xf), const ndim=2 rev=[[4, 5, 6],
 [1, 2, 3]], shape=[2, 3], strides=[-3, 1], layout=c (0x4), const ndim=2
3
```

```rust
// Element-wise arithmetic broadcasts like NumPy.
let b = array![10, 20, 30];
let sum = &a + &b;             // (2, 3) + (3,)
println!("{sum}");
let doubled = a.mapv(|x| x * 2);
println!("{doubled}");
```

```text
[[2, 4, 6],
 [8, 10, 12]], shape=[2, 3], strides=[3, 1], layout=Cc (0x5), const ndim=2
shape=[2, 3] dim=(2, 3)
[[0, 1, 2, 3],
 [4, 5, 6, 7],
 [8, 9, 10, 11]]
row=[1, 2, 3], shape=[3], strides=[1], layout=CFcf (0xf), const ndim=1 col=[2, 5], shape=[2], strides=[3], layout=Custom (0x0), const ndim=1 corner=[[5, 6]], shape=[1, 2], strides=[0, 1], layout=CFcf (0xf), const ndim=2 rev=[[4, 5, 6],
 [1, 2, 3]], shape=[2, 3], strides=[-3, 1], layout=c (0x4), const ndim=2
[[11, 22, 33],
 [14, 25, 36]]
[[2, 4, 6],
 [8, 10, 12]]
```

```rust
// Reductions.
println!("sum={} mean={:.2}", a.sum(), a.sum() as f64 / a.len() as f64);
println!("col sums={:?}", a.sum_axis(Axis(0)));
println!("min={:?} max={:?}", a.iter().min(), a.iter().max());
```

```text
[[2, 4, 6],
 [8, 10, 12]], shape=[2, 3], strides=[3, 1], layout=Cc (0x5), const ndim=2
shape=[2, 3] dim=(2, 3)
[[0, 1, 2, 3],
 [4, 5, 6, 7],
 [8, 9, 10, 11]]
row=[1, 2, 3], shape=[3], strides=[1], layout=CFcf (0xf), const ndim=1 col=[2, 5], shape=[2], strides=[3], layout=Custom (0x0), const ndim=1 corner=[[5, 6]], shape=[1, 2], strides=[0, 1], layout=CFcf (0xf), const ndim=2 rev=[[4, 5, 6],
 [1, 2, 3]], shape=[2, 3], strides=[-3, 1], layout=c (0x4), const ndim=2
[[11, 22, 33],
 [14, 25, 36]]
[[2, 4, 6],
 [8, 10, 12]]
sum=21 mean=3.50
col sums=[5, 7, 9], shape=[3], strides=[1], layout=CFcf (0xf), const ndim=1
min=Some(1) max=Some(6)
```

```rust
// Linear algebra: transpose, dot products, matrix multiply.
let t = a.t();
let m = array![[4.0, 7.0], [2.0, 6.0]];
let v = array![1, 0, 1];
println!("matvec={:?}", m.dot(&array![1.0, 1.0]));
println!("t={t:?} dot={:?}", a.dot(&v));
```

```text
[[2, 4, 6],
 [8, 10, 12]], shape=[2, 3], strides=[3, 1], layout=Cc (0x5), const ndim=2
shape=[2, 3] dim=(2, 3)
[[0, 1, 2, 3],
 [4, 5, 6, 7],
 [8, 9, 10, 11]]
row=[1, 2, 3], shape=[3], strides=[1], layout=CFcf (0xf), const ndim=1 col=[2, 5], shape=[2], strides=[3], layout=Custom (0x0), const ndim=1 corner=[[5, 6]], shape=[1, 2], strides=[0, 1], layout=CFcf (0xf), const ndim=2 rev=[[4, 5, 6],
 [1, 2, 3]], shape=[2, 3], strides=[-3, 1], layout=c (0x4), const ndim=2
[[11, 22, 33],
 [14, 25, 36]]
[[2, 4, 6],
 [8, 10, 12]]
sum=21 mean=3.50
col sums=[5, 7, 9], shape=[3], strides=[1], layout=CFcf (0xf), const ndim=1
min=Some(1) max=Some(6)
matvec=[11.0, 8.0], shape=[2], strides=[1], layout=CFcf (0xf), const ndim=1
t=[[1, 4],
 [2, 5],
 [3, 6]], shape=[3, 2], strides=[1, 3], layout=Ff (0xa), const ndim=2 dot=[4, 10], shape=[2], strides=[1], layout=CFcf (0xf), const ndim=1
```

```rust
// Iterators and conversions.
a.iter().sum::<i32>();
a.mapv(|x| x + 1).iter().cloned().collect::<Vec<_>>();
a.as_slice().unwrap();         // contiguous backing store
Array::from_iter((0..6).map(|x| x * x))
```

```text
[[2, 4, 6],
 [8, 10, 12]], shape=[2, 3], strides=[3, 1], layout=Cc (0x5), const ndim=2
shape=[2, 3] dim=(2, 3)
[[0, 1, 2, 3],
 [4, 5, 6, 7],
 [8, 9, 10, 11]]
row=[1, 2, 3], shape=[3], strides=[1], layout=CFcf (0xf), const ndim=1 col=[2, 5], shape=[2], strides=[3], layout=Custom (0x0), const ndim=1 corner=[[5, 6]], shape=[1, 2], strides=[0, 1], layout=CFcf (0xf), const ndim=2 rev=[[4, 5, 6],
 [1, 2, 3]], shape=[2, 3], strides=[-3, 1], layout=c (0x4), const ndim=2
[[11, 22, 33],
 [14, 25, 36]]
[[2, 4, 6],
 [8, 10, 12]]
sum=21 mean=3.50
col sums=[5, 7, 9], shape=[3], strides=[1], layout=CFcf (0xf), const ndim=1
min=Some(1) max=Some(6)
matvec=[11.0, 8.0], shape=[2], strides=[1], layout=CFcf (0xf), const ndim=1
t=[[1, 4],
 [2, 5],
 [3, 6]], shape=[3, 2], strides=[1, 3], layout=Ff (0xa), const ndim=2 dot=[4, 10], shape=[2], strides=[1], layout=CFcf (0xf), const ndim=1
[0, 1, 4, 9, 16, 25], shape=[6], strides=[1], layout=CFcf (0xf), const ndim=1
```

```rust
// Boolean masks via select / fold patterns.
let big: Vec<(usize, usize)> = a.indexed_iter()
    .filter(|&(_, &x)| x > 3)
    .map(|(i, _)| i)
    .collect();
println!("positions of >3: {big:?}");
let masked = a.mapv(|x| if x > 3 { x } else { 0 });
println!("{masked}");
```

```text
[[2, 4, 6],
 [8, 10, 12]], shape=[2, 3], strides=[3, 1], layout=Cc (0x5), const ndim=2
shape=[2, 3] dim=(2, 3)
[[0, 1, 2, 3],
 [4, 5, 6, 7],
 [8, 9, 10, 11]]
row=[1, 2, 3], shape=[3], strides=[1], layout=CFcf (0xf), const ndim=1 col=[2, 5], shape=[2], strides=[3], layout=Custom (0x0), const ndim=1 corner=[[5, 6]], shape=[1, 2], strides=[0, 1], layout=CFcf (0xf), const ndim=2 rev=[[4, 5, 6],
 [1, 2, 3]], shape=[2, 3], strides=[-3, 1], layout=c (0x4), const ndim=2
[[11, 22, 33],
 [14, 25, 36]]
[[2, 4, 6],
 [8, 10, 12]]
sum=21 mean=3.50
col sums=[5, 7, 9], shape=[3], strides=[1], layout=CFcf (0xf), const ndim=1
min=Some(1) max=Some(6)
matvec=[11.0, 8.0], shape=[2], strides=[1], layout=CFcf (0xf), const ndim=1
t=[[1, 4],
 [2, 5],
 [3, 6]], shape=[3, 2], strides=[1, 3], layout=Ff (0xa), const ndim=2 dot=[4, 10], shape=[2], strides=[1], layout=CFcf (0xf), const ndim=1
positions of >3: [(1, 0), (1, 1), (1, 2)]
[[0, 0, 0],
 [4, 5, 6]]
```

## When to use each

- **NumPy** in Python when you need maximum ecosystem compatibility, rapid prototyping, or integration with pandas, scikit-learn, and Matplotlib.
- **ndarray** in Rust when you need compile-time safety, predictable performance, or want to avoid the Python interpreter overhead for array-heavy computations.

## Try it in Project Mars

Both ecosystems share one `.mars` document: Python cells run in a persistent interpreter, Rust cells on the replay runtime with `// :dep` Cargo dependencies — variables persist across cells within each language's own session.

The canonical pair — same broadcasting operation, once per language:

```python
# NumPy side: broadcasting (3,) against (2, 3).
import numpy as np

a = np.array([[1, 2, 3], [4, 5, 6]])
b = np.array([10, 20, 30])
a + b
```

```text
array([[11, 22, 33],
       [14, 25, 36]])
```

```rust

use ndarray::array;

// ndarray side: identical broadcast semantics.
let a = array![[1.0, 2.0, 3.0], [4.0, 5.0, 6.0]];
let b = array![10.0, 20.0, 30.0];
let sum = &a + &b;
println!("{sum:?}");
```

```text
[[2, 4, 6],
 [8, 10, 12]], shape=[2, 3], strides=[3, 1], layout=Cc (0x5), const ndim=2
shape=[2, 3] dim=(2, 3)
[[0, 1, 2, 3],
 [4, 5, 6, 7],
 [8, 9, 10, 11]]
row=[1, 2, 3], shape=[3], strides=[1], layout=CFcf (0xf), const ndim=1 col=[2, 5], shape=[2], strides=[3], layout=Custom (0x0), const ndim=1 corner=[[5, 6]], shape=[1, 2], strides=[0, 1], layout=CFcf (0xf), const ndim=2 rev=[[4, 5, 6],
 [1, 2, 3]], shape=[2, 3], strides=[-3, 1], layout=c (0x4), const ndim=2
[[11, 22, 33],
 [14, 25, 36]]
[[2, 4, 6],
 [8, 10, 12]]
sum=21 mean=3.50
col sums=[5, 7, 9], shape=[3], strides=[1], layout=CFcf (0xf), const ndim=1
min=Some(1) max=Some(6)
matvec=[11.0, 8.0], shape=[2], strides=[1], layout=CFcf (0xf), const ndim=1
t=[[1, 4],
 [2, 5],
 [3, 6]], shape=[3, 2], strides=[1, 3], layout=Ff (0xa), const ndim=2 dot=[4, 10], shape=[2], strides=[1], layout=CFcf (0xf), const ndim=1
positions of >3: [(1, 0), (1, 1), (1, 2)]
[[0, 0, 0],
 [4, 5, 6]]
[[11.0, 22.0, 33.0],
 [14.0, 25.0, 36.0]], shape=[2, 3], strides=[3, 1], layout=Cc (0x5), const ndim=2
```

## How Project Mars supports both

Project Mars runs both Python and Rust in the same notebook environment:

- **Python cells** can use NumPy with standard library imports
- **Rust cells** can use ndarray via Cargo dependencies
- Both can coexist in the same `.mars` notebook
- Variables persist across cells within each language runtime

Start with the [getting started guide](/docs/getting-started) to explore NumPy and ndarray in Project Mars notebooks.
