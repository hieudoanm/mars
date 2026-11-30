---
title: 'Keras vs burn: High-Level ML APIs Compared'
description: "Compare Python's Keras with Rust's burn for ergonomic model building and training abstractions in notebook environments."
author: 'Project Mars Team'
date: '2026-11-14'
order: 27
tags: ['machine-learning', 'keras', 'burn', 'rust', 'python', 'deep-learning', 'mars']
---

# Keras vs burn: High-Level ML Compared

# Keras vs burn: High-Level ML APIs Compared

**Keras** is the high-level deep learning API — layers, models, compile/fit/evaluate — now multi-backend (JAX, PyTorch, TensorFlow). Rust's **`burn`** is a deep learning framework with the same module/config/init ergonomics, running natively on CPU or GPU.

Both sides run side by side in one `.mars` document: Python cells use Keras, Rust cells use burn on the same tiny regression problem.

## Example: Keras

```python
import os
os.environ["KERAS_BACKEND"] = "jax"  # avoid the broken tensorflow backend on this interpreter
import numpy as np
import keras

x = np.array([[1.0], [2.0], [3.0], [4.0], [5.0]])
y = np.array([[2.1], [3.9], [6.2], [7.8], [10.1]])

model = keras.Sequential([keras.layers.Dense(1, input_shape=(1,))])
model.compile(optimizer="adam", loss="mse")
model.fit(x, y, epochs=30, verbose=0)
model.predict(np.array([[6.0]])).round(3)
```

```text

[1m1/1[0m [32m━━━━━━━━━━━━━━━━━━━━[0m[37m[0m [1m0s[0m 16ms/step
[1m1/1[0m [32m━━━━━━━━━━━━━━━━━━━━[0m[37m[0m [1m0s[0m 16ms/step
```

```text
array([[-6.314]], dtype=float32)
```

```text
[stderr]
/opt/homebrew/lib/python3.13/site-packages/keras/src/layers/core/dense.py:92: UserWarning: Do not pass an `input_shape`/`input_dim` argument to a layer. When using Sequential models, prefer using an `Input(shape)` object as the first layer in the model instead.
  super().__init__(activity_regularizer=activity_regularizer, **kwargs)
```

## Example: burn

```rust
use burn::module::Module;
use burn::nn::loss::{MseLoss, Reduction};
use burn::nn::{Linear, LinearConfig, Relu};
use burn::optim::{AdamConfig, GradientsParams};
use burn::tensor::activation::relu;
use burn::tensor::{Device, Tensor};

let device = Device::flex().autodiff();
let model = LinearConfig::new(1, 1).init(&device);
let loss_fn = MseLoss::new();
let x = Tensor::<2>::from_floats([[1.0f32], [2.0], [3.0], [4.0], [5.0]], &device);
let y = Tensor::<2>::from_floats([[2.1f32], [3.9], [6.2], [7.8], [10.1]], &device);
let pred = model.forward(x.clone());
println!("__MARS_RESULT__={:?}", loss_fn.forward(pred, y, Reduction::Mean).into_data().as_slice::<f32>().unwrap()[0]);
```

```text
45.412163
```

# Keras basics

Keras 3 keeps the classic workflow — define layers, compile, fit, evaluate — while letting you swap backends and use the functional API for arbitrary graphs.

```python
import os
os.environ["KERAS_BACKEND"] = "jax"  # avoid the broken tensorflow backend on this interpreter
# Sequential API: stack layers, compile, fit.
import numpy as np
import keras

x = np.random.default_rng(0).normal(size=(200, 4)).astype("float32")
y = (x[:, 0] * 2 - x[:, 1] + 0.5).astype("float32").reshape(-1, 1)

model = keras.Sequential([
    keras.layers.Dense(16, activation="relu"),
    keras.layers.Dense(1),
])
model.compile(optimizer="adam", loss="mse", metrics=["mae"])
history = model.fit(x, y, epochs=20, batch_size=32, verbose=0)
print("final loss:", round(float(history.history["loss"][-1]), 4))
print("params:", model.count_params())
```

```text
final loss: 2.8565
params: 97
```

```python
import os
os.environ["KERAS_BACKEND"] = "jax"  # avoid the broken tensorflow backend on this interpreter
# Functional API: the same network as a graph of layers.
import keras

inputs = keras.Input(shape=(4,))
h = keras.layers.Dense(16, activation="relu")(inputs)
outputs = keras.layers.Dense(1)(h)
model = keras.Model(inputs, outputs)
model.compile(optimizer="sgd", loss="mse")
model.fit(x, y, epochs=5, verbose=0)
model.evaluate(x, y, verbose=0)
```

```text
0.9165069460868835
```

```python
import os
os.environ["KERAS_BACKEND"] = "jax"  # avoid the broken tensorflow backend on this interpreter
# Callbacks and validation: early stopping, checkpoints, LR schedules.
import keras

callbacks = [
    keras.callbacks.EarlyStopping(monitor="val_loss", patience=3, restore_best_weights=True),
    keras.callbacks.ReduceLROnPlateau(monitor="val_loss", factor=0.5, patience=2),
]
model = keras.Sequential([
    keras.layers.Dense(8, activation="relu"),
    keras.layers.Dense(1),
])
model.compile(optimizer="adam", loss="mse")
model.fit(x, y, epochs=50, validation_split=0.2, callbacks=callbacks, verbose=0)
print("stopped at epoch:", len(model.history.history["loss"]))
```

```text
stopped at epoch: 50
```

```python
import os
os.environ["KERAS_BACKEND"] = "jax"  # avoid the broken tensorflow backend on this interpreter
# Transfer learning: freeze a base, train a head.
import keras

base = keras.Sequential([keras.layers.Dense(8, activation="relu", input_shape=(4,))])
base.trainable = False
head = keras.Sequential([base, keras.layers.Dense(1)])
head.compile(optimizer="adam", loss="mse")
head.fit(x, y, epochs=3, verbose=0)
print("frozen base trainable:", base.trainable)
```

```text
frozen base trainable: False
```

# burn basics

burn modules are configured then initialized on a device: `LinearConfig::new(in, out).init(&device)`. Custom modules derive `Module` and implement `forward`. Optimizers consume and return the module each step.

```rust
// Devices carry the backend: flex = pure-Rust CPU, autodiff() enables gradients.

let device = Device::flex().autodiff();
let x = Tensor::<2>::from_floats([[1.0f32, 2.0], [3.0, 4.0]], &device);
println!("__MARS_RESULT__={:?}", (x.shape(), x.into_data().as_slice::<f32>().unwrap().len()));
```

```text
7.2836714
(Shape { dims: [2, 2] }, 4)
```

```rust
// Tensor ops chain like eager PyTorch: matmul, relu, reductions.
let a = Tensor::<2>::from_floats([[1.0f32, 2.0], [3.0, 4.0]], &device);
let b = Tensor::<2>::from_floats([[0.5f32, 1.5], [2.5, 0.5]], &device);
let c = relu(a.clone().matmul(b.clone()));
println!("__MARS_RESULT__={:?}", c.into_data().as_slice::<f32>().unwrap());
```

```text
61.140045
(Shape { dims: [2, 2] }, 4)
[5.5, 2.5, 11.5, 6.5]
```

```rust
// nn modules: LinearConfig initializes weights on the device.

let linear = LinearConfig::new(2, 1).init(&device);
let relu = Relu::new();
let x = Tensor::<2>::from_floats([[1.0f32, -2.0]], &device);
let y = relu.forward(linear.forward(x));
println!("__MARS_RESULT__={:?}", y.shape());
```

```text
36.357307
(Shape { dims: [2, 2] }, 4)
[5.5, 2.5, 11.5, 6.5]
Shape { dims: [1, 1] }
```

```rust
// Custom modules derive Module — fields are modules, forward composes them.

#[derive(Module, Debug)]
struct TinyNet {
    hidden: Linear,
    activation: Relu,
    output: Linear,
}

impl TinyNet {
    fn forward(&self, input: Tensor<2>) -> Tensor<2> {
        self.output.forward(self.activation.forward(self.hidden.forward(input)))
    }
}

let net = TinyNet {
    hidden: LinearConfig::new(2, 4).init(&device),
    activation: Relu::new(),
    output: LinearConfig::new(4, 1).init(&device),
};
let out = net.forward(Tensor::<2>::from_floats([[1.0f32, 2.0]], &device));
println!("__MARS_RESULT__={:?}", out.shape());
```

```text
55.383526
(Shape { dims: [2, 2] }, 4)
[5.5, 2.5, 11.5, 6.5]
Shape { dims: [1, 1] }
Shape { dims: [1, 1] }
```

```rust
// Autograd on tensors: require_grad + backward gives a Gradients map.
let w = Tensor::<1>::from_floats([0.5f32, 0.5, 0.5], &device).require_grad();
let x = Tensor::<1>::from_floats([1.0f32, 2.0, 3.0], &device);
let loss = (w.clone() * x).sum();
let grads = loss.backward();
println!("__MARS_RESULT__={:?}", w.grad(&grads).unwrap().into_data().as_slice::<f32>().unwrap());
```

```text
52.432606
(Shape { dims: [2, 2] }, 4)
[5.5, 2.5, 11.5, 6.5]
Shape { dims: [1, 1] }
Shape { dims: [1, 1] }
[1.0, 2.0, 3.0]
```

```rust
// Losses and optimizers: MseLoss + Adam, module moves each step.

let mut net = TinyNet {
    hidden: LinearConfig::new(1, 4).init(&device),
    activation: Relu::new(),
    output: LinearConfig::new(4, 1).init(&device),
};
let mut opt = AdamConfig::new().init();
let loss_fn = MseLoss::new();
let x = Tensor::<2>::from_floats([[1.0f32], [2.0], [3.0], [4.0], [5.0]], &device);
let y = Tensor::<2>::from_floats([[2.1f32], [3.9], [6.2], [7.8], [10.1]], &device);
let mut last = 0.0f32;
for _ in 0..100 {
    let loss = loss_fn.forward(net.forward(x.clone()), y.clone(), Reduction::Mean);
    last = loss.to_data_as::<f32>().as_slice::<f32>().unwrap()[0];
    let grads = GradientsParams::from_grads(loss.backward(), &net);
    net = opt.step(1e-2, net, grads);
}
println!("__MARS_RESULT__={:?}", last);
```

```text
56.003864
(Shape { dims: [2, 2] }, 4)
[5.5, 2.5, 11.5, 6.5]
Shape { dims: [1, 1] }
Shape { dims: [1, 1] }
[1.0, 2.0, 3.0]
0.9499842
```

## When to use each

- **Keras** in Python when you want the fastest path from idea to trained model — huge layer catalogue, callbacks, `model.fit` ergonomics, multi-backend portability.
- **burn** in Rust when you want the same config/init/module ergonomics compiled natively — custom training loops, embedded inference, no Python runtime.

## Try it in Project Mars

Both ecosystems share one `.mars` document: Python cells run Keras (JAX backend) in a persistent interpreter, Rust cells run burn on the replay runtime — same `y ≈ 2x - 1 + noise` regression, `fit`/`predict` on one side, `forward`/`backward`/`step` on the other.

```python
import os
os.environ["KERAS_BACKEND"] = "jax"  # avoid the broken tensorflow backend on this interpreter
# Keras side: the same linear regression.
import numpy as np
import keras

x = np.array([[1.0], [2.0], [3.0], [4.0], [5.0]], dtype="float32")
y = np.array([[2.1], [3.9], [6.2], [7.8], [10.1]], dtype="float32")
model = keras.Sequential([keras.layers.Dense(1, input_shape=(1,))])
model.compile(optimizer="adam", loss="mse")
model.fit(x, y, epochs=100, verbose=0)
model.predict(np.array([[6.0]], dtype="float32")).round(3)
```

```text

[1m1/1[0m [32m━━━━━━━━━━━━━━━━━━━━[0m[37m[0m [1m0s[0m 17ms/step
[1m1/1[0m [32m━━━━━━━━━━━━━━━━━━━━[0m[37m[0m [1m0s[0m 17ms/step
```

```text
array([[8.728]], dtype=float32)
```

```rust
// burn side: Linear layer + Adam, 100 steps.
let mut net = TinyNet {
    hidden: LinearConfig::new(1, 4).init(&device),
    activation: Relu::new(),
    output: LinearConfig::new(4, 1).init(&device),
};
let mut opt = AdamConfig::new().init();
let x = Tensor::<2>::from_floats([[1.0f32], [2.0], [3.0], [4.0], [5.0]], &device);
let y = Tensor::<2>::from_floats([[2.1f32], [3.9], [6.2], [7.8], [10.1]], &device);
for _ in 0..100 {
    let loss = loss_fn.forward(net.forward(x.clone()), y.clone(), Reduction::Mean);
    let grads = GradientsParams::from_grads(loss.backward(), &net);
    net = opt.step(1e-2, net, grads);
}
let pred = net.forward(Tensor::<2>::from_floats([[6.0f32]], &device));
println!("__MARS_RESULT__={:?}", pred.into_data().as_slice::<f32>().unwrap());
```

```text
14.14274
(Shape { dims: [2, 2] }, 4)
[5.5, 2.5, 11.5, 6.5]
Shape { dims: [1, 1] }
Shape { dims: [1, 1] }
[1.0, 2.0, 3.0]
0.2934919
[6.1349487]
```

## How Project Mars supports both

Project Mars runs Python cells through a persistent CPython driver and Rust cells through its replay compiler with Cargo dependencies — so a notebook can prototype in Keras and validate the same architecture natively in burn without leaving the document.

```python
# Recap: Keras in three lines of intent.
model = keras.Sequential([keras.layers.Dense(1, input_shape=(1,))])
model.compile(optimizer="adam", loss="mse")
model.fit(x, y, epochs=5, verbose=0)
model.count_params()
```

```text
2
```

```rust
// Recap: burn in three moves — config, init, step.
// LinearConfig::new → init(&device) → opt.step(lr, model, grads).
println!("__MARS_RESULT__={:?}", "config → init → step");
```

```text
23.946758
(Shape { dims: [2, 2] }, 4)
[5.5, 2.5, 11.5, 6.5]
Shape { dims: [1, 1] }
Shape { dims: [1, 1] }
[1.0, 2.0, 3.0]
1.5196756
[7.742773]
"config → init → step"
```
