---
title: 'JAX vs dfdx: Composable ML and Autodiff'
description: "Compare Python's JAX with Rust's dfdx for composable array/tensor transformations and autodiff-style workflows in notebook environments."
author: 'Project Mars Team'
date: '2026-11-14'
order: 31
tags: ['machine-learning', 'jax', 'dfdx', 'rust', 'python', 'autodiff', 'mars']
---

# JAX vs dfdx: Composable ML Compared

# JAX vs dfdx: Composable ML and Autodiff

**JAX** brings composable function transformations — `jit`, `grad`, `vmap` — to NumPy-style Python code. Rust's **`dfdx`** is an ergonomic autodiff and neural-network framework with a PyTorch-like API, built on const-generic tensor shapes.

Both sides run side by side in one `.mars` document: Python cells use JAX, Rust cells use dfdx on the same tiny regression problem.

## Example: JAX

```python
import jax
import jax.numpy as jnp

# A tiny loss: mean squared error of w*x + b against y.
def loss(w, b, x, y):
    pred = w * x + b
    return jnp.mean((pred - y) ** 2)

x = jnp.array([1.0, 2.0, 3.0, 4.0])
y = jnp.array([2.1, 3.9, 6.2, 7.8])
grad_loss = jax.grad(loss, argnums=(0, 1))
gw, gb = grad_loss(0.0, 0.0, x, y)
print("gradients:", float(gw), float(gb))
```

```text
gradients: -29.850000381469727 -10.0
```

## Example: dfdx

```rust
use dfdx::prelude::*;
use dfdx::nn::{Module, ModuleMut, ZeroGrads};
use dfdx::optim::{Adam, Optimizer, Sgd};
use dfdx::tensor_ops::Backward;

let dev = AutoDevice::default();

// Trace a scalar loss and extract gradients — dfdx's answer to jax.grad.
let w = dev.tensor([0.5f32, 0.5, 0.5, 0.5]);
let x = dev.tensor([1.0f32, 2.0, 3.0, 4.0]);
let y = dev.tensor([2.1f32, 3.9, 6.2, 7.8]);
let grads = w.alloc_grads();
let loss = (w.trace(grads) * x - y).square().mean();
let gradients = loss.backward();
println!("__MARS_RESULT__={:?}", gradients.get(&w).as_vec());
```

```text
[-0.79999995, -2.9, -7.0499997, -11.6]
```

# JAX basics

JAX's power is function transformation: `jit` compiles, `grad` differentiates, `vmap` vectorizes, `scan` loops — all without leaving NumPy semantics.

```python
# jnp arrays behave like NumPy but trace through transforms.
import jax.numpy as jnp

a = jnp.arange(6).reshape(2, 3)
print("shape:", a.shape, "dtype:", a.dtype)
print(a @ jnp.ones(3))
```

```text
shape: (2, 3) dtype: int32
[ 3. 12.]
```

```python
# jit: compile a function once, run it fast.
import jax
import jax.numpy as jnp
import time

@jax.jit
def matmul_chain(x):
    return jnp.tanh(x @ x.T @ x)

x = jnp.ones((256, 256))
matmul_chain(x)  # warm-up / trace
t0 = time.perf_counter()
for _ in range(10):
    matmul_chain(x)
print("10 jit calls:", round(time.perf_counter() - t0, 4), "s")
```

```text
10 jit calls: 0.0003 s
```

```python
# grad: reverse-mode autodiff over any scalar function.
import jax
import jax.numpy as jnp

def loss_fn(params, x, y):
    w, b = params
    return jnp.mean((w * x + b - y) ** 2)

x = jnp.array([1.0, 2.0, 3.0, 4.0])
y = jnp.array([2.1, 3.9, 6.2, 7.8])
g = jax.grad(loss_fn)(jnp.array([0.0, 0.0]), x, y)
print("d loss / d params:", g)
```

```text
d loss / d params: [-29.85 -10.  ]
```

```python
# vmap: vectorize a per-example function for free.
import jax
import jax.numpy as jnp

def score(w, x):
    return jnp.dot(w, x)

w = jnp.array([1.0, -1.0, 0.5])
xs = jnp.array([[1.0, 0.0, 0.0], [0.0, 1.0, 0.0], [1.0, 1.0, 1.0]])
print(jax.vmap(lambda x: score(w, x))(xs))
```

```text
[ 1.  -1.   0.5]
```

```python
# A complete training loop: manual gradient descent with jit + grad.
import jax
import jax.numpy as jnp

x = jnp.array([1.0, 2.0, 3.0, 4.0, 5.0])
y = jnp.array([2.1, 3.9, 6.2, 7.8, 10.1])

def loss_fn(params):
    w, b = params
    return jnp.mean((w * x + b - y) ** 2)

@jax.jit
def step(params, lr):
    g = jax.grad(loss_fn)(params)
    return params - lr * g

params = jnp.array([0.0, 0.0])
for i in range(200):
    params = step(params, 0.05)
w, b = params
print(f"w={float(w):.3f} b={float(b):.3f} loss={float(loss_fn(params)):.4f}")
```

```text
w=1.986 b=0.065 loss=0.0214
```

# dfdx basics

dfdx tensors are generic over shape, dtype, device, and tape. `nn::builders` gives device-agnostic module types; `optim` provides Sgd/Momentum/Adam on the same `Optimizer` trait.

```rust
// Tensors: device + shape are types, not runtime metadata.

let dev = AutoDevice::default();
let x: Tensor<Rank2<2, 3>, f32, _> = dev.zeros();
let y: Tensor<Rank1<3>, f32, _> = dev.sample_uniform();
println!("__MARS_RESULT__={:?}", (x.shape(), y.array()));
```

```text
[-0.79999995, -2.9, -7.0499997, -11.6]
((Const, Const), [0.80145925, 0.7311134, 0.55528885])
```

```rust
// Ops compose through tensor_ops: matmul, relu, reductions.

let a: Tensor<Rank2<2, 3>, f32, _> = dev.tensor([[1.0, 2.0, 3.0], [4.0, 5.0, 6.0]]);
let b: Tensor<Rank2<3, 2>, f32, _> = dev.tensor([[1.0, 0.0], [0.0, 1.0], [1.0, 1.0]]);
let c = a.matmul(b).relu();
println!("__MARS_RESULT__={:?}", c.array());
```

```text
[-0.79999995, -2.9, -7.0499997, -11.6]
((Const, Const), [0.80145925, 0.7311134, 0.55528885])
[[4.0, 5.0], [10.0, 11.0]]
```

```rust
// Autodiff: alloc_grads + trace + backward gives a Gradients map.

let x = dev.tensor([1.0f32, 2.0, 3.0, 4.0]);
let y = dev.tensor([2.1f32, 3.9, 6.2, 7.8]);
let w = dev.tensor([0.5f32, 0.5, 0.5, 0.5]);
let grads = w.alloc_grads();
let loss = (w.trace(grads) * x - y).square().mean();
let gradients = loss.backward();
let g: [f32; 4] = gradients.get(&w).array();
println!("__MARS_RESULT__={:?}", g);
```

```text
[-0.79999995, -2.9, -7.0499997, -11.6]
((Const, Const), [0.80145925, 0.7311134, 0.55528885])
[[4.0, 5.0], [10.0, 11.0]]
[-0.79999995, -2.9, -7.0499997, -11.6]
```

```rust
// nn::builders: type-level MLPs — Linear, ReLU, Tanh in tuples.

type Mlp = ((Linear<4, 8>, ReLU), (Linear<8, 1>,));
let mut mlp = dev.build_module::<Mlp, f32>();
let x: Tensor<Rank2<3, 4>, f32, _> = dev.sample_normal();
let out = mlp.forward(x);
println!("__MARS_RESULT__={:?}", out.shape());
```

```text
[-0.79999995, -2.9, -7.0499997, -11.6]
((Const, Const), [0.80145925, 0.7311134, 0.55528885])
[[4.0, 5.0], [10.0, 11.0]]
[-0.79999995, -2.9, -7.0499997, -11.6]
(Const, Const)
```

```rust
// Losses + optimizers: mse_loss + Sgd with the same update loop.

let mut mlp = dev.build_module::<Mlp, f32>();
let mut grads = mlp.alloc_grads();
let mut opt = Sgd::new(&mlp, SgdConfig { lr: 0.05, momentum: None, weight_decay: None });
let x = dev.tensor([[1.0f32, 2.0, 3.0, 4.0], [2.0, 3.0, 4.0, 5.0], [3.0, 4.0, 5.0, 6.0]]);
let y = dev.tensor([[2.1f32], [3.9], [6.2]]);
for i in 0..50 {
    let loss = mse_loss(mlp.forward_mut(x.trace(grads)), y.clone());
    if i % 25 == 0 { println!("loss {i}: {:?}", loss.array()); }
    grads = loss.backward();
    opt.update(&mut mlp, &grads).unwrap();
    mlp.zero_grads(&mut grads);
}
println!("__MARS_RESULT__={:?}", mse_loss(mlp.forward_mut(x.trace(grads)), y.clone()).array());
```

```text
[-0.79999995, -2.9, -7.0499997, -11.6]
((Const, Const), [0.80145925, 0.7311134, 0.55528885])
[[4.0, 5.0], [10.0, 11.0]]
[-0.79999995, -2.9, -7.0499997, -11.6]
(Const, Const)
loss 0: 9.656998
loss 25: 3.0807388
2.8169222
```

```rust
// Other losses share the same signature: logits in, scalar tape out.
let logits = dev.tensor([[2.0f32, -1.0], [0.5, 1.5], [-1.0, 0.0]]);
let labels = dev.tensor([[1.0f32, 0.0], [0.0, 1.0], [1.0, 0.0]]);
let ce = cross_entropy_with_logits_loss(logits, labels);
println!("__MARS_RESULT__={:?}", ce.array());
```

```text
[-0.79999995, -2.9, -7.0499997, -11.6]
((Const, Const), [0.80145925, 0.7311134, 0.55528885])
[[4.0, 5.0], [10.0, 11.0]]
[-0.79999995, -2.9, -7.0499997, -11.6]
(Const, Const)
loss 0: 9.656998
loss 25: 3.0807388
2.8169222
0.55837023
```

## When to use each

- **JAX** in Python when you want autodiff + XLA compilation with the NumPy mental model — research code, haiku/flax ecosystems, JAX-native models.
- **dfdx** in Rust when you want PyTorch-like modules, tapes, and optimizers compiled to native code — inference services, embedded training, no Python runtime.

## Try it in Project Mars

Both ecosystems share one `.mars` document: Python cells run JAX in a persistent interpreter, Rust cells run dfdx on the replay runtime — same regression problem, `jit`/`grad` on one side, `trace`/`backward`/`Sgd` on the other.

```python
# JAX side: jit-compiled gradient descent on w*x + b.
import jax
import jax.numpy as jnp

x = jnp.array([1.0, 2.0, 3.0, 4.0, 5.0])
y = jnp.array([2.1, 3.9, 6.2, 7.8, 10.1])

def loss_fn(params):
    w, b = params
    return jnp.mean((w * x + b - y) ** 2)

@jax.jit
def step(params, lr):
    return params - lr * jax.grad(loss_fn)(params)

params = jnp.array([0.0, 0.0])
for _ in range(200):
    params = step(params, 0.05)
float(loss_fn(params))
```

```text
0.02144305221736431
```

```rust
// dfdx side: the same linear fit through a Linear layer + Sgd.
type Lin = (Linear<1, 1>,);
let mut lin = dev.build_module::<Lin, f32>();
let mut lgrads = lin.alloc_grads();
let mut lopt = Sgd::new(&lin, SgdConfig { lr: 0.05, momentum: None, weight_decay: None });
let x = dev.tensor([[1.0f32], [2.0], [3.0], [4.0], [5.0]]);
let y = dev.tensor([[2.1f32], [3.9], [6.2], [7.8], [10.1]]);
for _ in 0..200 {
    let loss = mse_loss(lin.forward_mut(x.trace(lgrads)), y.clone());
    lgrads = loss.backward();
    lopt.update(&mut lin, &lgrads).unwrap();
    lin.zero_grads(&mut lgrads);
}
println!("__MARS_RESULT__={:?}", mse_loss(lin.forward_mut(x.trace(lgrads)), y.clone()).array());
```

```text
[-0.79999995, -2.9, -7.0499997, -11.6]
((Const, Const), [0.80145925, 0.7311134, 0.55528885])
[[4.0, 5.0], [10.0, 11.0]]
[-0.79999995, -2.9, -7.0499997, -11.6]
(Const, Const)
loss 0: 9.656998
loss 25: 3.0807388
2.8169222
0.55837023
0.021430667
```

## How Project Mars supports both

Project Mars runs Python cells through a persistent CPython driver and Rust cells through its replay compiler with Cargo dependencies — so a notebook can prototype a model in JAX and ship the same architecture in dfdx without leaving the document.

```python
# Recap: JAX's whole pitch in five transforms.
import jax
import jax.numpy as jnp

f = jax.jit(jax.grad(lambda p: jnp.sum(p ** 2)))
f(jnp.array([1.0, 2.0, 3.0]))
```

```text
Array([2., 4., 6.], dtype=float32)
```

```rust
// Recap: dfdx's whole pitch in four types.
// Tensor<S, E, D, T> → forward → loss.backward() → opt.update().
println!("__MARS_RESULT__={:?}", "shape → tape → grads → update");
```

```text
[-0.79999995, -2.9, -7.0499997, -11.6]
((Const, Const), [0.80145925, 0.7311134, 0.55528885])
[[4.0, 5.0], [10.0, 11.0]]
[-0.79999995, -2.9, -7.0499997, -11.6]
(Const, Const)
loss 0: 9.656998
loss 25: 3.0807388
2.8169222
0.55837023
0.021430667
"shape → tape → grads → update"
```
