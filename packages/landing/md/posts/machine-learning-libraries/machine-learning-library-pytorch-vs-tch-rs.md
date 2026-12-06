---
title: 'PyTorch vs tch-rs: Deep Learning Frameworks Compared'
description: "Compare Python's PyTorch with Rust's tch-rs for deep learning with tensor operations and training loops in notebook environments."
author: 'Project Mars Team'
date: '2026-11-14'
order: 25
tags: ['machine-learning', 'pytorch', 'tch-rs', 'rust', 'python', 'deep-learning', 'mars']
---

# PyTorch vs tch-rs: Deep Learning Compared

# PyTorch vs tch-rs: Deep Learning Tensors Compared

PyTorch is the dominant deep learning framework — dynamic computation graphs, autograd, CUDA/MPS acceleration, and the `nn.Module` ecosystem. **`tch-rs`** binds the _same_ LibTorch C++ library, so Rust code runs the identical ATen ops, autograd engine, and optimizers — minus Python.

## The honest split

- **Python PyTorch**: the full ecosystem — `torchvision`, `torchaudio`, HuggingFace integration, dynamic graphs.
- **Rust tch-rs**: raw tensor ops + `nn::SequentialT` modules + Adam/SGD — ideal when inference or a small training loop must live in a Rust service.

This notebook fits the same tiny MLP on both sides.

## Example: Python — tensors and autograd

```python
import torch
torch.manual_seed(0)

x = torch.tensor([1.0, 2.0, 3.0])
y = x * 2 + 1
print("y:", y)

# Scalar loss -> backward() fills .grad
w = torch.tensor(3.0, requires_grad=True)
loss = w ** 2
loss.backward()
print("w.grad:", w.grad)
```

```text
y: tensor([3., 5., 7.])
w.grad: tensor(6.)
```

## Example: Rust — the same tensor ops

```rust
use tch::{Device, Tensor};

let x = Tensor::from_slice(&[1.0f32, 2.0, 3.0]);
let y = &x * 2 + 1;
println!("y: {:?}", Vec::<f64>::try_from(&y).unwrap());

// Autograd: mark a leaf, build a scalar, call backward.
let mut w = Tensor::from(3.0f64).set_requires_grad(true);
let loss = &w * &w;
w.zero_grad();
loss.backward();
println!("w.grad: {:?}", w.grad().double_value(&[]));
```

```text
y: [3.0, 5.0, 7.0]
w.grad: 6.0
```

## Example: Python — a small MLP on a regression task

```python
import torch
import torch.nn as nn

torch.manual_seed(0)
# y = 3x - 2 + noise, 200 points
xs = torch.linspace(-2, 2, 200).unsqueeze(1)
ys = 3 * xs - 2 + 0.1 * torch.randn_like(xs)

model = nn.Sequential(nn.Linear(1, 16), nn.ReLU(), nn.Linear(16, 1))
opt = torch.optim.Adam(model.parameters(), lr=1e-2)
loss_fn = nn.MSELoss()

for epoch in range(300):
    opt.zero_grad()
    loss = loss_fn(model(xs), ys)
    loss.backward()
    opt.step()
    if epoch % 100 == 0:
        print(f"epoch {epoch}: loss {loss.item():.4f}")

with torch.no_grad():
    pred = model(torch.tensor([[1.0]]))
print("f(1) =", pred.item(), "(true: 1.0)")
```

```text
epoch 0: loss 14.1836
epoch 100: loss 0.0188
epoch 200: loss 0.0121
f(1) = 1.0075161457061768 (true: 1.0)
```

## Example: Rust — VarStore, SequentialT, Adam

```rust
use tch::nn::{self, Module, OptimizerConfig};
use tch::Kind;

// Device/Tensor already imported by the previous cell.
let device = Device::Cpu;
let vs = nn::VarStore::new(device);

// Same architecture: Linear(1->16) -> ReLU -> Linear(16->1).
let net = nn::seq()
    .add(nn::linear(vs.root() / "fc1", 1, 16, Default::default()))
    .add_fn(|xs| xs.relu())
    .add(nn::linear(vs.root() / "out", 16, 1, Default::default()));

// Adam at lr=1e-2 — backward_step does zero_grad + backward + step.
let mut opt = nn::Adam::default().build(&vs, 1e-2).unwrap();

// Same data: y = 3x - 2 + noise on [-2, 2].
let xs = Tensor::linspace(-2.0, 2.0, 200, (Kind::Float, device)).unsqueeze(1);
let noise = Tensor::randn([200, 1], (Kind::Float, device));
let ys = &xs * 3.0 - 2.0 + &noise * 0.1;

for epoch in 0..300 {
    let pred = net.forward(&xs);
    let diff = &pred - &ys;
    let loss = (&diff * &diff).mean(tch::Kind::Float);
    opt.backward_step(&loss);
    if epoch % 100 == 0 {
        println!("epoch {}: loss {:.4}", epoch, loss.double_value(&[]));
    }
}

let x1 = Tensor::from_slice(&[1.0f32]).reshape(&[1, 1]);
let pred = net.forward(&x1);
println!("f(1) = {:.4} (true: 1.0)", pred.double_value(&[]));
```

```text
y: [3.0, 5.0, 7.0]
w.grad: 6.0
epoch 0: loss 35.8745
epoch 100: loss 0.2519
epoch 200: loss 0.0540
f(1) = 1.0031 (true: 1.0)
```

## Example: Python — saving and loading state_dict

```python
torch.save(model.state_dict(), "/tmp/mlp.pt")
model2 = nn.Sequential(nn.Linear(1, 16), nn.ReLU(), nn.Linear(16, 1))
model2.load_state_dict(torch.load("/tmp/mlp.pt", weights_only=True))
with torch.no_grad():
    print("reloaded f(1) =", model2(torch.tensor([[1.0]])).item())
```

```text
reloaded f(1) = 1.0075161457061768
```

## Example: Rust — saving and loading VarStore

```rust
vs.save("/tmp/mlp.ot").unwrap();

// Rebuild the same graph on a fresh VarStore, then load the weights.
let mut vs2 = nn::VarStore::new(device);
let net2 = nn::seq()
    .add(nn::linear(vs2.root() / "fc1", 1, 16, Default::default()))
    .add_fn(|xs| xs.relu())
    .add(nn::linear(vs2.root() / "out", 16, 1, Default::default()));
vs2.load("/tmp/mlp.ot").unwrap();

let pred2 = net2.forward(&x1);
println!("reloaded f(1) = {:.4}", pred2.double_value(&[]));
```

```text
y: [3.0, 5.0, 7.0]
w.grad: 6.0
epoch 0: loss 12.0855
epoch 100: loss 0.0200
epoch 200: loss 0.0121
f(1) = 1.0157 (true: 1.0)
reloaded f(1) = 1.0157
```

## Recap

- **Python PyTorch**: full framework — nn.Sequential, autograd, Adam, state_dict portability.
- **Rust tch-rs**: the same LibTorch engine — Tensor ops, VarStore modules, identical optimizers — callable from any Rust service.
- Pick Python for research velocity; pick tch-rs when the model must live inside a Rust binary.
