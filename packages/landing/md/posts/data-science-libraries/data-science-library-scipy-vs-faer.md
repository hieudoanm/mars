---
title: 'SciPy vs faer: Scientific Computing Libraries Compared'
description: "Compare Python's SciPy with Rust's faer for linear algebra and scientific computing primitives in notebook environments."
author: 'Project Mars Team'
date: '2026-11-14'
order: 15
tags: ['data-science', 'scipy', 'faer', 'rust', 'python', 'mars']
---

# SciPy vs faer: Scientific Computing Compared

SciPy covers a broad scientific stack in Python, from linear algebra to optimization. Rust's **`faer`** offers high-performance linear algebra primitives with a strong focus on correctness and speed.

## What SciPy does

SciPy extends NumPy with a comprehensive set of scientific computing tools:

- **Linear algebra** via `scipy.linalg`
- **Optimization** algorithms
- **Integration** and differential equation solvers
- **Signal processing** and Fourier transforms
- **Sparse matrices** and iterative solvers
- **Statistical functions** and distributions

It became the backbone of scientific computing in Python, used across physics, engineering, and biology.

## What faer brings to Rust

**`faer`** is a Rust library focused on high-performance linear algebra:

- **Dense linear algebra** with BLAS/LAPACK integration
- **Matrix operations** optimized for modern CPUs
- **Cholesky, QR, SVD** decompositions
- **Eigenvalue** problems
- **Sparse matrix** support
- **Compile-time optimization** with generics

The key difference: faer leverages Rust's type system and compile-time optimizations to produce fast, safe linear algebra code without runtime overhead.

## Comparison

| Feature               | SciPy (Python)                  | faer (Rust)                                |
| --------------------- | ------------------------------- | ------------------------------------------ |
| Matrix multiplication | `np.dot(A, B)`                  | `A * B`                                    |
| Decomposition         | `scipy.linalg.cholesky(A)`      | `A.cholesky()`                             |
| Performance           | C-backed via LAPACK             | Native BLAS/LAPACK, compile-time optimized |
| Type safety           | Runtime                         | Compile-time                               |
| Memory layout         | Row-major or column-major       | Explicit control, column-major by default  |
| Integration           | NumPy, pandas, Matplotlib, etc. | ndarray, nalgebra, etc.                    |

## Example: SciPy

```python
import numpy as np
from scipy import linalg

A = np.array([[3.0, 1.0], [1.0, 2.0]])
b = np.array([9.0, 8.0])
x = linalg.solve(A, b)
x
```

```text
array([2., 3.])
```

## Example: faer

```rust
// faer is a dense linear-algebra library: Mat types, decompositions, solvers.
use faer::{Mat, mat};

let a = mat![[3.0, 1.0], [1.0, 2.0]];
let b = mat![[9.0], [8.0]];
a[(0, 0)]
```

```text
3.0
```

# SciPy basics

```python
# scipy.stats: descriptive statistics and hypothesis tests.
import numpy as np
from scipy import stats

rng = np.random.default_rng(0)
sample = rng.normal(0, 1, 500)
print(stats.describe(sample))
print("skew:", stats.skew(sample), "kurtosis:", stats.kurtosis(sample))
x = rng.normal(0, 1, 200)
y = 0.7 * x + rng.normal(0, 0.5, 200)
print("pearson r:", stats.pearsonr(x, y))
print("spearman rho:", stats.spearmanr(x, y))
```

```text
DescribeResult(nobs=np.int64(500), minmax=(np.float64(-3.899421730054339), np.float64(3.0660367390488967)), mean=np.float64(-0.02688989851801912), variance=np.float64(1.0294426681508415), skewness=np.float64(-0.1607967533933228), kurtosis=np.float64(0.46103142446226997))
skew: -0.1607967533933228 kurtosis: 0.46103142446226997
pearson r: PearsonRResult(statistic=np.float64(0.8315585181216549), pvalue=np.float64(1.8617362720392042e-52))
spearman rho: SignificanceResult(statistic=np.float64(0.8195634890872273), pvalue=np.float64(8.93908873340995e-50))
```

```python
# scipy.linalg: dense decompositions and solvers on ndarrays.
import numpy as np
from scipy import linalg

A = np.array([[4.0, 1.0, 2.0], [1.0, 3.0, 0.0], [2.0, 0.0, 5.0]])
print("det:", linalg.det(A))
print("inv:\n", linalg.inv(A))
w, V = linalg.eigh(A)   # eigen for symmetric matrices
print("eigenvalues:", w)
U, s, Vt = linalg.svd(A)
print("singular values:", s)
```

```text
det: 43.0
inv:
 [[ 0.34883721 -0.11627907 -0.13953488]
 [-0.11627907  0.37209302  0.04651163]
 [-0.13953488  0.04651163  0.25581395]]
eigenvalues: [1.85489731 3.4760236  6.66907909]
singular values: [6.66907909 3.4760236  1.85489731]
```

```python
# scipy.signal: peak detection and filtering on 1-D signals.
import numpy as np
from scipy import signal

t = np.linspace(0, 10, 1000)
y = np.sin(2 * np.pi * t) + 0.3 * np.sin(2 * np.pi * 5 * t)
peaks, props = signal.find_peaks(y, height=0.8, distance=50)
print("peaks at t =", np.round(t[peaks], 2))
sos = signal.butter(4, 0.1, output="sos")
y_filt = signal.sosfilt(sos, y)
print("filtered rms:", np.sqrt(np.mean(y_filt**2)))
```

```text
peaks at t = [0.25 1.25 2.25 3.25 4.25 5.25 6.25 7.25 8.25 9.25]
filtered rms: 0.7212979052287299
```

```python
# scipy.interpolate: fit curves through scattered data points.
import numpy as np
from scipy import interpolate

rng = np.random.default_rng(1)
xs = np.sort(rng.random(15) * 10)
ys = np.sin(xs) + rng.normal(0, 0.1, 15)
f = interpolate.interp1d(xs, ys, kind="cubic")
grid = np.linspace(xs.min(), xs.max(), 100)
print("interpolated points:", len(grid), "first:", round(float(f(grid[0])), 3))
# smoothing spline
spl = interpolate.UnivariateSpline(xs, ys, s=0.5)
print("spline at x=5:", round(float(spl(5.0)), 3))
```

```text
interpolated points: 100 first: 0.332
spline at x=5: -0.785
```

```python
# scipy.integrate + scipy.optimize: quadrature and minimization.
import numpy as np
from scipy import integrate, optimize

area, err = integrate.quad(lambda x: np.exp(-x**2), -np.inf, np.inf)
print("integral of exp(-x^2):", area, "+/-", err)
res = optimize.minimize(
    lambda v: (v[0] - 1) ** 2 + (v[1] - 2) ** 2 + (v[0] * v[1] - 2) ** 2,
    x0=[0.0, 0.0], method="Nelder-Mead")
print("minimum:", np.round(res.x, 3), "f =", round(res.fun, 4))
```

```text
integral of exp(-x^2): 1.7724538509055159 +/- 1.4202637059452923e-08
minimum: [1. 2.] f = 0.0
```

```python
# scipy.sparse: compressed-sparse matrices for large, mostly-zero data.
import numpy as np
from scipy import sparse

A = sparse.csr_matrix(np.array([[0, 0, 4], [0, 5, 0], [6, 0, 0]], dtype=float))
b = np.array([1.0, 2.0, 3.0])
print("nnz:", A.nnz, "of", A.shape[0] * A.shape[1])
print("A @ b =", A @ b)
print("density:", A.nnz / (A.shape[0] * A.shape[1]))
```

```text
nnz: 3 of 9
A @ b = [12. 10.  6.]
density: 0.3333333333333333
```

# faer basics

```rust
// Construction: mat! literals, from_fn, zeros, identity — all Mat<f64>.
let zeros = Mat::<f64>::zeros(2, 3);
let ident = Mat::<f64>::identity(3, 3);
let grid = Mat::from_fn(3, 3, |i, j| (i * 3 + j) as f64);
(zeros[(0, 0)], ident[(1, 1)], grid[(2, 1)])
```

```text
(0.0, 1.0, 7.0)
```

```rust
use faer::Scale;

// Arithmetic: + - and scalar multiply via Scale; * is matrix multiply.
let a = mat![[1.0, 2.0], [3.0, 4.0]];
let b = mat![[5.0, 6.0], [7.0, 8.0]];
let sum = &a + &b;
let scaled = Scale(2.0) * &a;
let product = &a * &b;
(sum[(0, 0)], scaled[(1, 1)], product[(0, 1)])
```

```text
(6.0, 8.0, 22.0)
```

```rust
// Views: as_ref gives MatRef for slicing and decomposition inputs.
let m = mat![[1.0, 2.0, 3.0], [4.0, 5.0, 6.0]];
let view = m.as_ref();
let sub = view.get(0..1, 1..3); // 1x2 submatrix: rows 0..1, cols 1..3
sub[(0, 0)]
```

```text
2.0
```

```rust
// Solvers: PartialPivLu factorizes once, then solves Ax = b in place.
use faer::linalg::solvers::{DenseSolveCore, PartialPivLu, Solve};

let a = mat![[3.0, 1.0], [1.0, 2.0]];
let lu = PartialPivLu::new(a.as_ref());
let mut b = mat![[9.0], [8.0]];
lu.solve_in_place(b.as_mut());
(b[(0, 0)], b[(1, 0)])
```

```text
(2.0, 3.0)
```

```rust
// Inverse and determinant via the same factorization.
let a = mat![[4.0, 1.0], [1.0, 3.0]];
let lu = PartialPivLu::new(a.as_ref());
let inv = lu.inverse();
(inv[(0, 0)], inv[(0, 1)])
```

```text
(0.2727272727272727, -0.09090909090909091)
```

```rust
// Decompositions: SVD singular values and eigendecomposition for symmetric A.
let a = mat![[2.0, 1.0], [1.0, 2.0]];
let sv = a.as_ref().singular_values();
let evals = a.as_ref().self_adjoint_eigenvalues(faer::Side::Lower);
(sv, evals)
```

```text
(Ok([3.0000000000000013, 1.0]), Ok([1.0, 3.0]))
```

```rust
// Column and row vectors compose into matrices with col!/row! macros.
let v = faer::col![1.0, 2.0, 3.0];
let w = faer::row![4.0, 5.0, 6.0];
let outer = &v * &w;
outer[(2, 2)]
```

```text
18.0
```

## When to use each

- **SciPy** in Python when you need the full scientific stack, optimization routines, or integration with NumPy-based workflows.
- **faer** in Rust when you need fast linear algebra, compile-time safety, or want to avoid the Python interpreter overhead for matrix-heavy computations.

## Try it in Project Mars

Both ecosystems share one `.mars` document: Python cells run in a persistent interpreter, Rust cells on the replay runtime with `// :dep` Cargo dependencies — variables persist across cells within each language's own session.

Numerical linear algebra — solve Ax = b — once per language:

```python
# SciPy side: solve the same 2x2 system.
import numpy as np
from scipy import linalg

A = np.array([[3.0, 1.0], [1.0, 2.0]])
b = np.array([9.0, 8.0])
linalg.solve(A, b)
```

```text
array([2., 3.])
```

```rust
// faer side: PartialPivLu solve — same system, same answer.
let a = mat![[3.0, 1.0], [1.0, 2.0]];
let lu = PartialPivLu::new(a.as_ref());
let mut b = mat![[9.0], [8.0]];
lu.solve_in_place(b.as_mut());
let x = [b[(0, 0)], b[(1, 0)]];
x
```

```text
[2.0, 3.0]
```

## How Project Mars supports both

Project Mars supports both SciPy and faer in their respective language runtimes:

- **Python cells** can use SciPy with standard library imports
- **Rust cells** can use faer via Cargo dependencies
- Both can coexist in the same `.mars` notebook
- Matrices persist across cells within each language runtime

Start with the [getting started guide](/docs/getting-started) to explore SciPy and faer in Project Mars notebooks.
