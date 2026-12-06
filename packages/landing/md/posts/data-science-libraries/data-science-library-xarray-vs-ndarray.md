---
title: 'xarray vs ndarray: N-Dimensional Array Libraries'
description: "Compare Python's xarray with Rust's ndarray for labeled multi-dimensional array workflows in notebook environments."
author: 'Project Mars Team'
date: '2026-11-14'
order: 22
tags: ['data-science', 'xarray', 'ndarray', 'rust', 'python', 'mars']
---

# xarray vs ndarray: Labeled Arrays Compared

**xarray** brings labeled, multi-dimensional arrays to Python — every axis has a name and coordinates. Rust's **`ndarray`** provides the fast, allocation-efficient n-dimensional array that powers much of the Rust data and ML ecosystem.

Both notebooks below run side by side in one `.mars` document: Python cells execute against xarray, Rust cells against ndarray, and you can mix them freely.

## Example: xarray

```python
import xarray as xr
import numpy as np

# A labeled 2-D array: dims name the axes, coords label the positions.
da = xr.DataArray(
    np.arange(6).reshape(2, 3),
    dims=["x", "y"],
    coords={"x": ["a", "b"], "y": [10, 20, 30]},
)
da
```

<div>

<pre>&lt;xarray.DataArray (x: 2, y: 3)&gt; Size: 48B
array([[0, 1, 2],
       [3, 4, 5]])
Coordinates:
  * x        (x) &lt;U1 8B 'a' 'b'
  * y        (y) int64 24B 10 20 30</pre><div><div><div>xarray.DataArray</div><div></div><ul><li><span>x</span>: 2</li><li><span>y</span>: 3</li></ul></div><ul><li><div><div><span>0 1 2 3 4 5</span></div><div><pre>array([[0, 1, 2],

       [3, 4, 5]])</pre></div></div></li><li>Coordinates: <span>(2)</span><div></div><div><ul><li><div><span>x</span></div><div>(x)</div><div>&lt;U1</div><div>'a' 'b'</div><div><dl></dl></div><div><pre>array(['a', 'b'], dtype='&lt;U1')</pre></div></li><li><div><span>y</span></div><div>(y)</div><div>int64</div><div>10 20 30</div><div><dl></dl></div><div><pre>array([10, 20, 30])</pre></div></li></ul></div></li></ul></div></div>

## Example: ndarray

```rust
use ndarray::prelude::*;

// ndarray side: the same data, positions only — labels live in your head
// (or in a parallel Vec of names).
let arr = arr2(&[[0., 1., 2.], [3., 4., 5.]]);
println!("__MARS_RESULT__={:?}", arr);
```

```text
[[0.0, 1.0, 2.0],
 [3.0, 4.0, 5.0]], shape=[2, 3], strides=[3, 1], layout=Cc (0x5), const ndim=2
```

# xarray basics

xarray's core type is `DataArray` — an ndarray plus dimension names and coordinate labels. `Dataset` groups multiple DataArrays that share dimensions.

```python
# DataArray basics: dims, coords, and shape.
import xarray as xr
import numpy as np

temps = xr.DataArray(
    np.array([[18.2, 19.1, 20.4], [17.8, 18.9, 21.0]]),
    dims=["station", "hour"],
    coords={"station": ["north", "south"], "hour": [9, 12, 15]},
    name="temperature",
)
print("dims:", temps.dims)
print("shape:", temps.shape)
temps
```

```text
dims: ('station', 'hour')
shape: (2, 3)
```

<div>

<pre>&lt;xarray.DataArray 'temperature' (station: 2, hour: 3)&gt; Size: 48B
array([[18.2, 19.1, 20.4],
       [17.8, 18.9, 21. ]])
Coordinates:
  * station  (station) &lt;U5 40B 'north' 'south'
  * hour     (hour) int64 24B 9 12 15</pre><div><div><div>xarray.DataArray</div><div>'temperature'</div><ul><li><span>station</span>: 2</li><li><span>hour</span>: 3</li></ul></div><ul><li><div><div><span>18.2 19.1 20.4 17.8 18.9 21.0</span></div><div><pre>array([[18.2, 19.1, 20.4],

       [17.8, 18.9, 21. ]])</pre></div></div></li><li>Coordinates: <span>(2)</span><div></div><div><ul><li><div><span>station</span></div><div>(station)</div><div>&lt;U5</div><div>'north' 'south'</div><div><dl></dl></div><div><pre>array(['north', 'south'], dtype='&lt;U5')</pre></div></li><li><div><span>hour</span></div><div>(hour)</div><div>int64</div><div>9 12 15</div><div><dl></dl></div><div><pre>array([ 9, 12, 15])</pre></div></li></ul></div></li></ul></div></div>

```python
# Label-based indexing: .sel picks by coordinate, .isel by position.
print("north at hour 12:", temps.sel(station="north", hour=12).item())
print("first station:", temps.isel(station=0).values)
temps.sel(station="south")
```

```text
north at hour 12: 19.1
first station: [18.2 19.1 20.4]
```

<div>

<pre>&lt;xarray.DataArray 'temperature' (hour: 3)&gt; Size: 24B
array([17.8, 18.9, 21. ])
Coordinates:
  * hour     (hour) int64 24B 9 12 15
    station  &lt;U5 20B 'south'</pre><div><div><div>xarray.DataArray</div><div>'temperature'</div><ul><li><span>hour</span>: 3</li></ul></div><ul><li><div><div><span>17.8 18.9 21.0</span></div><div><pre>array([17.8, 18.9, 21. ])</pre></div></div></li><li>Coordinates: <span>(2)</span><div></div><div><ul><li><div><span>hour</span></div><div>(hour)</div><div>int64</div><div>9 12 15</div><div><dl></dl></div><div><pre>array([ 9, 12, 15])</pre></div></li><li><div><span>station</span></div><div>()</div><div>&lt;U5</div><div>'south'</div><div><dl></dl></div><div><pre>array('south', dtype='&lt;U5')</pre></div></li></ul></div></li></ul></div></div>

```python
# Vectorized arithmetic and reductions stay labeled.
diff = temps - temps.mean(dim="station")
print("deviation from station mean:")
diff
```

```text
deviation from station mean:
```

<div>

<pre>&lt;xarray.DataArray 'temperature' (station: 2, hour: 3)&gt; Size: 48B
array([[ 0.2,  0.1, -0.3],
       [-0.2, -0.1,  0.3]])
Coordinates:
  * station  (station) &lt;U5 40B 'north' 'south'
  * hour     (hour) int64 24B 9 12 15</pre><div><div><div>xarray.DataArray</div><div>'temperature'</div><ul><li><span>station</span>: 2</li><li><span>hour</span>: 3</li></ul></div><ul><li><div><div><span>0.2 0.1 -0.3 -0.2 -0.1 0.3</span></div><div><pre>array([[ 0.2,  0.1, -0.3],

       [-0.2, -0.1,  0.3]])</pre></div></div></li><li>Coordinates: <span>(2)</span><div></div><div><ul><li><div><span>station</span></div><div>(station)</div><div>&lt;U5</div><div>'north' 'south'</div><div><dl></dl></div><div><pre>array(['north', 'south'], dtype='&lt;U5')</pre></div></li><li><div><span>hour</span></div><div>(hour)</div><div>int64</div><div>9 12 15</div><div><dl></dl></div><div><pre>array([ 9, 12, 15])</pre></div></li></ul></div></li></ul></div></div>

```python
# Reductions along a dimension.
monthly = xr.DataArray(
    np.random.default_rng(0).normal(20, 2, size=(4, 3)),
    dims=["month", "day"],
    coords={"month": ["jan", "feb", "mar", "apr"], "day": [1, 2, 3]},
)
print("mean per month:", monthly.mean(dim="day").values)
print("max overall:", float(monthly.max()))
```

```text
mean per month: [20.42269867 19.95388387 21.03156385 18.76842003]
max overall: 22.608000090260276
```

```python
# Dataset: several variables sharing coordinates.
ds = xr.Dataset(
    {
        "temperature": temps,
        "humidity": xr.DataArray(
            np.array([[0.4, 0.5, 0.6], [0.7, 0.6, 0.5]]),
            dims=["station", "hour"],
            coords={"station": ["north", "south"], "hour": [9, 12, 15]},
        ),
    }
)
ds
```

<div>

<pre>&lt;xarray.Dataset&gt; Size: 160B
Dimensions:      (station: 2, hour: 3)
Coordinates:
  * station      (station) &lt;U5 40B 'north' 'south'
  * hour         (hour) int64 24B 9 12 15
Data variables:
    temperature  (station, hour) float64 48B 18.2 19.1 20.4 17.8 18.9 21.0
    humidity     (station, hour) float64 48B 0.4 0.5 0.6 0.7 0.6 0.5</pre><div><div><div>xarray.Dataset</div></div><ul><li>Dimensions:<div><ul><li><span>station</span>: 2</li><li><span>hour</span>: 3</li></ul></div></li><li>Coordinates: <span>(2)</span><div></div><div><ul><li><div><span>station</span></div><div>(station)</div><div>&lt;U5</div><div>'north' 'south'</div><div><dl></dl></div><div><pre>array(['north', 'south'], dtype='&lt;U5')</pre></div></li><li><div><span>hour</span></div><div>(hour)</div><div>int64</div><div>9 12 15</div><div><dl></dl></div><div><pre>array([ 9, 12, 15])</pre></div></li></ul></div></li><li>Data variables: <span>(2)</span><div></div><div><ul><li><div><span>temperature</span></div><div>(station, hour)</div><div>float64</div><div>18.2 19.1 20.4 17.8 18.9 21.0</div><div><dl></dl></div><div><pre>array([[18.2, 19.1, 20.4],

       [17.8, 18.9, 21. ]])</pre></div></li><li><div><span>humidity</span></div><div>(station, hour)</div><div>float64</div><div>0.4 0.5 0.6 0.7 0.6 0.5</div><div><dl></dl></div><div><pre>array([[0.4, 0.5, 0.6],
       [0.7, 0.6, 0.5]])</pre></div></li></ul></div></li></ul></div></div>

# ndarray basics

`ndarray` gives you N-dimensional arrays with static shapes, slicing, and linear algebra. There are no labels — axes are identified by position and you carry names yourself.

```rust
use ndarray::prelude::*;
use ndarray::{Array, Axis, s};

// Fixed-shape construction.
let a = Array::from_shape_vec((2, 3), vec![1., 2., 3., 4., 5., 6.]).unwrap();
println!("__MARS_RESULT__={:?}", (a.shape(), a[[1, 2]]));
```

```text
[[0.0, 1.0, 2.0],
 [3.0, 4.0, 5.0]], shape=[2, 3], strides=[3, 1], layout=Cc (0x5), const ndim=2
([2, 3], 6.0)
```

```rust
// Slicing with the s![] macro: ranges, steps, and open ends.
let b = a.slice(s![.., 0..2]);
println!("__MARS_RESULT__={:?}", b);
```

```text
[[0.0, 1.0, 2.0],
 [3.0, 4.0, 5.0]], shape=[2, 3], strides=[3, 1], layout=Cc (0x5), const ndim=2
([2, 3], 6.0)
[[1.0, 2.0],
 [4.0, 5.0]], shape=[2, 2], strides=[3, 1], layout=c (0x4), const ndim=2
```

```rust
// Iterate along an axis or over every element.
let row_sums: Vec<f64> = a.rows().into_iter().map(|r| r.sum()).collect();
let total: f64 = a.iter().sum();
println!("__MARS_RESULT__={:?}", (row_sums, total));
```

```text
[[0.0, 1.0, 2.0],
 [3.0, 4.0, 5.0]], shape=[2, 3], strides=[3, 1], layout=Cc (0x5), const ndim=2
([2, 3], 6.0)
[[1.0, 2.0],
 [4.0, 5.0]], shape=[2, 2], strides=[3, 1], layout=c (0x4), const ndim=2
([6.0, 15.0], 21.0)
```

```rust
// Elementwise ops and broadcasting.
let mean = a.mean().unwrap();
let centered = &a - mean;
let doubled = &a * 2.0;
println!("__MARS_RESULT__={:?}", (centered[[0, 0]], doubled[[1, 1]]));
```

```text
[[0.0, 1.0, 2.0],
 [3.0, 4.0, 5.0]], shape=[2, 3], strides=[3, 1], layout=Cc (0x5), const ndim=2
([2, 3], 6.0)
[[1.0, 2.0],
 [4.0, 5.0]], shape=[2, 2], strides=[3, 1], layout=c (0x4), const ndim=2
([6.0, 15.0], 21.0)
(-2.5, 10.0)
```

```rust
// 3-D arrays stack the same way; axis() selects one dimension.
let cube = Array3::from_shape_fn((2, 2, 2), |(i, j, k)| (i * 4 + j * 2 + k) as f64);
let first_plane = cube.axis_iter(Axis(0)).next().unwrap();
println!("__MARS_RESULT__={:?}", first_plane);
```

```text
[[0.0, 1.0, 2.0],
 [3.0, 4.0, 5.0]], shape=[2, 3], strides=[3, 1], layout=Cc (0x5), const ndim=2
([2, 3], 6.0)
[[1.0, 2.0],
 [4.0, 5.0]], shape=[2, 2], strides=[3, 1], layout=c (0x4), const ndim=2
([6.0, 15.0], 21.0)
(-2.5, 10.0)
[[0.0, 1.0],
 [2.0, 3.0]], shape=[2, 2], strides=[2, 1], layout=Cc (0x5), const ndim=2
```

```rust
// Reshape, stack, and concatenate.
let flat = a.iter().cloned().collect::<Vec<_>>();
let reshaped = Array::from_shape_vec((2, 3), flat).unwrap();
let doubled = ndarray::concatenate(Axis(0), &[a.view(), reshaped.view()]).unwrap();
println!("__MARS_RESULT__={:?}", doubled.shape());
```

```text
[[0.0, 1.0, 2.0],
 [3.0, 4.0, 5.0]], shape=[2, 3], strides=[3, 1], layout=Cc (0x5), const ndim=2
([2, 3], 6.0)
[[1.0, 2.0],
 [4.0, 5.0]], shape=[2, 2], strides=[3, 1], layout=c (0x4), const ndim=2
([6.0, 15.0], 21.0)
(-2.5, 10.0)
[[0.0, 1.0],
 [2.0, 3.0]], shape=[2, 2], strides=[2, 1], layout=Cc (0x5), const ndim=2
[4, 3]
```

## When to use each

- **xarray** in Python when you need labeled arrays, coordinate-aware indexing, labeled reductions, or multi-variable `Dataset`s — the pandas of N-D data.
- **ndarray** in Rust when you need fast, zero-copy N-dimensional storage with slicing, broadcasting, and linear algebra — no labels, maximum control.

## Try it in Project Mars

Both ecosystems share one `.mars` document: Python cells run in a persistent CPython process and Rust cells replay in a single `fn main()`. The same labeled temperature grid exists on both sides — xarray tracks names, ndarray tracks positions.

```python
# xarray side: a labeled temperature grid.
import xarray as xr
import numpy as np

grid = xr.DataArray(
    np.array([[18.2, 19.1], [17.8, 18.9]]),
    dims=["station", "hour"],
    coords={"station": ["north", "south"], "hour": [9, 12]},
    name="temperature",
)
grid.sel(station="north", hour=12).item()
```

```text
19.1
```

```rust
// ndarray side: same values, positional axes — labels in a Vec.
let stations = ["north", "south"];
let hours = [9, 12];
let grid = arr2(&[[18.2, 19.1], [17.8, 18.9]]);
let north_idx = stations.iter().position(|s| *s == "north").unwrap();
let noon_idx = hours.iter().position(|h| *h == 12).unwrap();
println!("__MARS_RESULT__={:?}", grid[[north_idx, noon_idx]]);
```

```text
[[0.0, 1.0, 2.0],
 [3.0, 4.0, 5.0]], shape=[2, 3], strides=[3, 1], layout=Cc (0x5), const ndim=2
([2, 3], 6.0)
[[1.0, 2.0],
 [4.0, 5.0]], shape=[2, 2], strides=[3, 1], layout=c (0x4), const ndim=2
([6.0, 15.0], 21.0)
(-2.5, 10.0)
[[0.0, 1.0],
 [2.0, 3.0]], shape=[2, 2], strides=[2, 1], layout=Cc (0x5), const ndim=2
[4, 3]
19.1
```

## How Project Mars supports both

Project Mars runs Python cells through a persistent CPython driver and Rust cells through its replay compiler, so a single notebook can label data with xarray, crunch it with ndarray, and chart the result — no file conversion, no context switch.

```python
# Recap: label-aware indexing is xarray's superpower.
grid.isel(station=0)
```

<div>

<pre>&lt;xarray.DataArray 'temperature' (hour: 2)&gt; Size: 16B
array([18.2, 19.1])
Coordinates:
  * hour     (hour) int64 16B 9 12
    station  &lt;U5 20B 'north'</pre><div><div><div>xarray.DataArray</div><div>'temperature'</div><ul><li><span>hour</span>: 2</li></ul></div><ul><li><div><div><span>18.2 19.1</span></div><div><pre>array([18.2, 19.1])</pre></div></div></li><li>Coordinates: <span>(2)</span><div></div><div><ul><li><div><span>hour</span></div><div>(hour)</div><div>int64</div><div>9 12</div><div><dl></dl></div><div><pre>array([ 9, 12])</pre></div></li><li><div><span>station</span></div><div>()</div><div>&lt;U5</div><div>'north'</div><div><dl></dl></div><div><pre>array('north', dtype='&lt;U5')</pre></div></li></ul></div></li></ul></div></div>

```rust
// Recap: positional slicing is ndarray's — one macro, zero overhead.
let row = grid.slice(s![0, ..]);
println!("__MARS_RESULT__={:?}", row);
```

```text
[[0.0, 1.0, 2.0],
 [3.0, 4.0, 5.0]], shape=[2, 3], strides=[3, 1], layout=Cc (0x5), const ndim=2
([2, 3], 6.0)
[[1.0, 2.0],
 [4.0, 5.0]], shape=[2, 2], strides=[3, 1], layout=c (0x4), const ndim=2
([6.0, 15.0], 21.0)
(-2.5, 10.0)
[[0.0, 1.0],
 [2.0, 3.0]], shape=[2, 2], strides=[2, 1], layout=Cc (0x5), const ndim=2
[4, 3]
19.1
[18.2, 19.1], shape=[2], strides=[1], layout=CFcf (0xf), const ndim=1
```
