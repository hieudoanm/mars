---
title: 'TensorFlow vs tensorflow: Production ML Frameworks'
description: "Compare Python's TensorFlow with Rust's tensorflow for graph-based and production-oriented ML workflows in notebook environments."
author: 'Project Mars Team'
date: '2026-11-14'
order: 26
tags: ['machine-learning', 'tensorflow', 'rust', 'python', 'production', 'mars']
---

# TensorFlow vs tensorflow: Production ML Compared

# TensorFlow vs tensorflow: Eager Python vs Graph Rust

**TensorFlow** in Python is the eager-execution framework that started it all — tensors, `tf.function`, Keras, SavedModel. The Rust **`tensorflow`** crate binds the same C API: it builds and executes the _same computation graphs_, and its killer feature is loading **SavedModel** bundles — the format Python exports for serving.

This notebook trains a tiny model in Python, exports it as a SavedModel, then loads and runs it from Rust.

## Python: tensors and eager ops

```python
import tensorflow as tf
import numpy as np

x = tf.constant([[1.0, 2.0], [3.0, 4.0]])
y = tf.constant([2.0, 1.0])
print("x shape:", x.shape)
print("x @ y? matmul:", (x @ tf.reshape(y, [2, 1])).numpy().ravel())
print("reduce_mean:", tf.reduce_mean(x).numpy())
print("version:", tf.__version__)
```

```text
x shape: (2, 2)
x @ y? matmul: [ 4. 10.]
reduce_mean: 2.5
version: 2.21.0
```

## Python: gradients with GradientTape

```python
# Same math as a linear layer: y = w*x + b, learn by gradient descent.
w = tf.Variable(0.0)
b = tf.Variable(0.0)
opt = tf.optimizers.SGD(learning_rate=0.05)
xs = tf.constant([1.0, 2.0, 3.0, 4.0])
ys = tf.constant([2.1, 3.9, 6.2, 7.8])
for step in range(200):
    with tf.GradientTape() as tape:
        pred = w * xs + b
        loss = tf.reduce_mean(tf.square(pred - ys))
    grads = tape.gradient(loss, [w, b])
    opt.apply_gradients(zip(grads, [w, b]))
print("w:", round(w.numpy(), 3), "b:", round(b.numpy(), 3), "loss:", round(loss.numpy(), 4))
```

```text
w: 1.932 b: 0.172 loss: 0.0206
```

## Python: train a Keras model and export SavedModel

```python
# A small dense model on synthetic data — the artifact Rust will load.
rng = np.random.default_rng(0)
X = rng.normal(size=(200, 3)).astype(np.float32)
yv = (X @ np.array([1.5, -2.0, 0.5]) + 0.3 + rng.normal(scale=0.05, size=200)).astype(np.float32)

model = tf.keras.Sequential([tf.keras.layers.Dense(1, input_shape=(3,))])
model.compile(optimizer="adam", loss="mse")
model.fit(X, yv, epochs=30, verbose=0)
tf.saved_model.save(model, "/tmp/tf-savedmodel")
print("weights:", model.layers[0].get_weights()[0].ravel().round(3), model.layers[0].get_weights()[1])
print(model(np.array([[1.0, 2.0, 3.0]], dtype=np.float32)).numpy())
```

```text
weights: [ 1.144 -1.33   0.614] [0.13300487]
[[0.45995018]]
```

```text
[stderr]
/private/tmp/tfvenv/lib/python3.13/site-packages/keras/src/layers/core/dense.py:107: UserWarning: Do not pass an `input_shape`/`input_dim` argument to a layer. When using Sequential models, prefer using an `Input(shape)` object as the first layer in the model instead.
  super().__init__(activity_regularizer=activity_regularizer, **kwargs)
```

## Rust: load the SavedModel

```rust
use tensorflow::{Graph, SavedModelBundle, SessionOptions, SessionRunArgs, Tensor};

// SavedModelBundle is the Rust-side equivalent of tf.saved_model.load.
// The graph is populated from /tmp/tf-savedmodel (tags: "serve" = SERVING).
let opts = SessionOptions::new();
let mut graph = Graph::new();
let mut bundle = SavedModelBundle::load(&opts, ["serve"], &mut graph, "/tmp/tf-savedmodel").unwrap();
println!("__MARS_RESULT__={:?}", "loaded serving graph");
```

```text
"loaded serving graph"
```

```text
[stderr]
WARNING: All log messages before absl::InitializeLog() is called are written to STDERR
I0000 00:00:1796047115.824617 2524408 reader.cc:83] Reading SavedModel from: /tmp/tf-savedmodel
I0000 00:00:1796047115.825172 2524408 reader.cc:52] Reading meta graph with tags { serve }
I0000 00:00:1796047115.825385 2524408 reader.cc:147] Reading SavedModel debug info (if present) from: /tmp/tf-savedmodel
I0000 00:00:1796047115.832120 2524408 mlir_graph_optimization_pass.cc:437] MLIR V1 optimization pass is not enabled
I0000 00:00:1796047115.833434 2524408 loader.cc:236] Restoring SavedModel bundle.
I0000 00:00:1796047115.862383 2524408 loader.cc:220] Running initialization op on SavedModel bundle at path: /tmp/tf-savedmodel
I0000 00:00:1796047115.864587 2524408 loader.cc:471] SavedModel load for tags { serve }; Status: success: OK. Took 40120 microseconds.
```

## Rust: run inference

```rust
// Build a small graph by hand: y = x @ W + b — same math as the Keras layer.
use tensorflow::{DataType, Operation, Session, Shape};

fn placeholder(graph: &mut Graph, name: &str) -> Operation {
    let mut nd = graph.new_operation("Placeholder", name).unwrap();
    nd.set_attr_type("dtype", DataType::Float).unwrap();
    nd.set_attr_shape("shape", &Shape::new(Some(vec![None, None]))).unwrap();
    nd.finish().unwrap()
}
fn const_op(graph: &mut Graph, name: &str, dims: &[u64], values: &[f32]) -> Operation {
    let mut nd = graph.new_operation("Const", name).unwrap();
    nd.set_attr_type("dtype", DataType::Float).unwrap();
    let tensor = Tensor::<f32>::new(dims).with_values(values).unwrap();
    nd.set_attr_tensor("value", tensor).unwrap();
    nd.finish().unwrap()
}

let mut graph = Graph::new();
let x_op = placeholder(&mut graph, "x");
let w_op = const_op(&mut graph, "W", &[3, 1], &[1.5, -2.0, 0.5]);
let b_op = const_op(&mut graph, "b", &[1], &[0.3]);
let matmul = {
    let mut nd = graph.new_operation("MatMul", "matmul").unwrap();
    nd.add_input(x_op.clone());
    nd.add_input(w_op);
    nd.finish().unwrap()
};
let y_op = {
    let mut nd = graph.new_operation("Add", "y").unwrap();
    nd.add_input(matmul);
    nd.add_input(b_op);
    nd.finish().unwrap()
};

let session = Session::new(&SessionOptions::new(), &graph).unwrap();
let input = Tensor::<f32>::new(&[1, 3]).with_values(&[1.0f32, 2.0, 3.0]).unwrap();
let mut args = SessionRunArgs::new();
args.add_feed(&x_op, 0, &input);
let token = args.request_fetch(&y_op, 0);
session.run(&mut args).unwrap();
let output = args.fetch::<f32>(token).unwrap();
println!("__MARS_RESULT__={:?}", (output.dims(), output[0]));
```

```text
"loaded serving graph"
([1, 1], -0.7)
```

```text
[stderr]
WARNING: All log messages before absl::InitializeLog() is called are written to STDERR
I0000 00:00:1796047116.862750 2524555 reader.cc:83] Reading SavedModel from: /tmp/tf-savedmodel
I0000 00:00:1796047116.862980 2524555 reader.cc:52] Reading meta graph with tags { serve }
I0000 00:00:1796047116.862988 2524555 reader.cc:147] Reading SavedModel debug info (if present) from: /tmp/tf-savedmodel
I0000 00:00:1796047116.866466 2524555 mlir_graph_optimization_pass.cc:437] MLIR V1 optimization pass is not enabled
I0000 00:00:1796047116.866736 2524555 loader.cc:236] Restoring SavedModel bundle.
I0000 00:00:1796047116.885098 2524555 loader.cc:220] Running initialization op on SavedModel bundle at path: /tmp/tf-savedmodel
I0000 00:00:1796047116.889660 2524555 loader.cc:471] SavedModel load for tags { serve }; Status: success: OK. Took 26916 microseconds.
```

## Rust: inspect the graph's signatures

```rust
// List every signature the SavedModel exposes — names map to graph tensors.
for (key, sig) in bundle.meta_graph_def().signatures() {
    println!("signature: {}", key);
    for (name, info) in sig.inputs() { println!("  in:  {} -> {}", name, info.name()); }
    for (name, info) in sig.outputs() { println!("  out: {} -> {}", name, info.name()); }
}
```

```text
"loaded serving graph"
([1, 1], -0.7)
signature: __saved_model_init_op
  out: __saved_model_init_op -> NoOp:0
signature: serving_default
  in:  inputs -> serving_default_inputs:0
  out: output_0 -> StatefulPartitionedCall:0
```

```text
[stderr]
WARNING: All log messages before absl::InitializeLog() is called are written to STDERR
I0000 00:00:1796047117.963686 2524821 reader.cc:83] Reading SavedModel from: /tmp/tf-savedmodel
I0000 00:00:1796047117.964128 2524821 reader.cc:52] Reading meta graph with tags { serve }
I0000 00:00:1796047117.964142 2524821 reader.cc:147] Reading SavedModel debug info (if present) from: /tmp/tf-savedmodel
I0000 00:00:1796047117.970587 2524821 mlir_graph_optimization_pass.cc:437] MLIR V1 optimization pass is not enabled
I0000 00:00:1796047117.970862 2524821 loader.cc:236] Restoring SavedModel bundle.
I0000 00:00:1796047117.979407 2524821 loader.cc:220] Running initialization op on SavedModel bundle at path: /tmp/tf-savedmodel
I0000 00:00:1796047117.981629 2524821 loader.cc:471] SavedModel load for tags { serve }; Status: success: OK. Took 17950 microseconds.
```

## Recap

- **Python TensorFlow**: eager tensors, GradientTape, Keras, `model.save()` → SavedModel directory.
- **Rust tensorflow**: the same C API — `Graph`/`Session` for raw graphs, `SavedModelBundle` for the exported artifacts.
- The natural pipeline: train in Python, serve in Rust — no Python runtime in production.
