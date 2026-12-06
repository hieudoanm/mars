---
title: 'MNIST Digit Recognition: Computer Vision Project'
description: 'Recognize handwritten digits from 28x28 pixel images using a convolutional neural network trained with burn in Rust.'
author: 'Project Mars Team'
date: '2026-11-14'
order: 37
tags: ['machine-learning', 'rust', 'deep-learning', 'cnn', 'mnist', 'burn']
---

# Machine Learning Project: MNIST Handwritten Digit Recognition

**MNIST** is the "Hello World" of deep learning: 70,000 grayscale images of
handwritten digits (28×28 pixels), labelled 0–9. It is small enough to train
on a laptop, hard enough to teach real concepts, and the dataset every
neural network tutorial starts with.

In this project you will:

1. Understand what a pixel matrix actually is.
2. Build a **convolutional neural network (CNN)** — the architecture that
   made image recognition practical.
3. Train it with the **burn** deep learning framework in Rust.
4. Evaluate accuracy and visualize predictions.

> Rust ML note: burn is Rust's PyTorch equivalent — tensor operations,
> autograd, and a module API. The code mirrors `torchvision`/PyTorch idioms.

## What the data looks like

Each image is a 28×28 matrix of pixel intensities, 0 (black) to 255 (white).
After normalization they live in roughly `[0, 1]`. A digit "7" might look
like:

```
0 0 0 0 1 1 1 0 0
0 0 0 1 1 1 1 0 0
0 0 1 1 0 0 0 0 0
...
```

Fully-connected networks can solve MNIST, but CNNs are better because they
exploit **spatial structure**: a digit is made of local strokes, and a
convolution kernel detects the same stroke anywhere in the image.

```rust
// :dep burn = { version = "0.19", features = ["ndarray", "autodiff", "dataset", "vision"] }

use burn::backend::{Autodiff, NdArray};
use burn::module::Module;
use burn::nn::modules::conv::{Conv2d, Conv2dConfig};
use burn::nn::{Linear, LinearConfig};
use burn::tensor::{Int, Tensor, TensorData, activation, backend::Backend};

type B = Autodiff<NdArray<f32>>;

// A tiny CNN: conv → relu → conv → relu → flatten → linear.
// Both convs use stride 2, so spatial dims shrink fast:
//   28 → 13 → 6, giving 16 * 6 * 6 = 576 flattened features.
#[derive(Module, Debug)]
struct DigitNet<B: Backend> {
    conv1: Conv2d<B>,
    conv2: Conv2d<B>,
    fc1:   Linear<B>,
}

impl<B: Backend> DigitNet<B> {
    fn new(device: &B::Device) -> Self {
        Self {
            conv1: Conv2dConfig::new([1, 8], [3, 3])
                .with_stride([2, 2])
                .init(device),
            conv2: Conv2dConfig::new([8, 16], [3, 3])
                .with_stride([2, 2])
                .init(device),
            fc1:   LinearConfig::new(16 * 6 * 6, 10).init(device),
        }
    }

    fn forward(&self, x: Tensor<B, 4>) -> Tensor<B, 2> {
        // x: [batch, 1, 28, 28]
        let x = activation::relu(self.conv1.forward(x));
        let x = activation::relu(self.conv2.forward(x));
        let x = x.flatten(1, 3);            // [batch, 16*6*6]
        self.fc1.forward(x)
    }
}
```

## Data loading

`burn-dataset` ships a `MnistDataset` that downloads the IDX files from the
CVDF mirror and decodes them for you. Each item is a `MnistItem` with a
`[[f32; 28]; 28]` image (pixel values 0–255) and a `u8` label.

```rust
use burn::data::dataset::{Dataset, vision::{MnistDataset, MnistItem}};

let train_set = MnistDataset::train();
let test_set  = MnistDataset::test();
println!("train: {} images", train_set.len());
println!("test:  {} images", test_set.len());

// Work on a subset so the demo trains quickly on CPU.
let n_train = 2048usize.min(train_set.len());
let n_test  = 512usize.min(test_set.len());
let train_items: Vec<MnistItem> = (0..n_train).filter_map(|i| train_set.get(i)).collect();
let test_items:  Vec<MnistItem> = (0..n_test ).filter_map(|i| test_set .get(i)).collect();
println!("using {} train / {} test images", train_items.len(), test_items.len());

// One image is a 28×28 matrix of f32 pixels in [0, 255];
// normalize to [0, 1] and reshape to [1, 1, 28, 28] for the CNN.
fn batch_images(items: &[MnistItem], device: &<B as Backend>::Device) -> Tensor<B, 4> {
    let n = items.len();
    let mut data = Vec::with_capacity(n * 784);
    for item in items {
        data.extend(item.image.iter().flatten().map(|&p| p / 255.0));
    }
    Tensor::<B, 4>::from_data(TensorData::new(data, [n, 1, 28, 28]), device)
}

fn batch_labels(labels: &[u8], device: &<B as Backend>::Device) -> Tensor<B, 1, Int> {
    let data: Vec<i64> = labels.iter().map(|&l| i64::from(l)).collect();
    Tensor::<B, 1, Int>::from_data(TensorData::new(data, [labels.len()]), device)
}

fn image_tensor(item: &MnistItem, device: &<B as Backend>::Device) -> Tensor<B, 4> {
    batch_images(std::slice::from_ref(item), device)
}
```

```text
train: 60000 images
test:  10000 images
using 2048 train / 512 test images
```

## Training loop

The training loop is the same in every deep learning framework:

```
for epoch in 1..=epochs {
    for (images, labels) in batches {
        logits  = model.forward(images)
        loss    = cross_entropy(logits, labels)
        grads   = loss.backward()
        optimizer.step(grads)
    }
    evaluate on test set
}
```

**Cross-entropy** is the standard classification loss: it heavily penalizes
confident wrong predictions and barely penalizes correct ones.

```rust
use burn::nn::loss::CrossEntropyLossConfig;
use burn::optim::{AdamConfig, GradientsParams, Optimizer};
use burn::tensor::ElementConversion;

let device = Default::default();
let mut model = DigitNet::<B>::new(&device);
let mut optim = AdamConfig::new().init::<B, DigitNet<B>>();
let criterion = CrossEntropyLossConfig::new().init(&device);

let epochs = 3;
let batch_size = 64;

for epoch in 1..=epochs {
    let mut total_loss = 0.0f32;
    let mut n_batches = 0usize;

    for chunk in train_items.chunks(batch_size) {
        let images_t = batch_images(chunk, &device);
        let labels: Vec<u8> = chunk.iter().map(|item| item.label).collect();
        let labels_t = batch_labels(&labels, &device);

        let logits = model.forward(images_t);
        let loss   = criterion.forward(logits, labels_t);

        let grads = GradientsParams::from_grads(loss.backward(), &model);
        model = optim.step(0.001, model, grads);

        total_loss += loss.into_scalar().elem::<f32>();
        n_batches += 1;
    }

    println!("epoch {}: avg loss {:.4}", epoch, total_loss / n_batches as f32);
}
```

```text
train: 60000 images
test:  10000 images
using 2048 train / 512 test images
epoch 1: avg loss 2.1954
epoch 2: avg loss 1.4836
epoch 3: avg loss 0.6720
```

## Evaluation

After training, run the model on the 10,000-image test set and compute
**accuracy** — fraction of images where `argmax(logits) == label`. State-of-
the-art on MNIST is ~99.8%; our small CNN should land around 90%+ — a deeper net with pooling
reaches ~99%.

```rust
fn evaluate(model: &DigitNet<B>, items: &[MnistItem], device: &<B as Backend>::Device) -> f64 {
    let mut correct = 0usize;
    for item in items {
        let x = image_tensor(item, device);
        let logits = model.forward(x);
        let pred = logits.argmax(1).into_data().to_vec::<i64>().unwrap()[0];
        if pred as u8 == item.label { correct += 1; }
    }
    correct as f64 / items.len() as f64
}

let acc = evaluate(&model, &test_items, &device);
let correct = (acc * test_items.len() as f64).round() as usize;
println!("test accuracy: {:.2}% ({}/{} images)", acc * 100.0, correct, test_items.len());

// Confusion matrix: which digits get confused?
// Typical confusions: 4↔9, 3↔5, 7↔9 — visually similar shapes.
```

```text
train: 60000 images
test:  10000 images
using 2048 train / 512 test images
epoch 1: avg loss 2.1339
epoch 2: avg loss 1.1974
epoch 3: avg loss 0.5760
test accuracy: 81.64% (418/512 images)
```

## Why CNNs beat fully-connected nets here

A dense network treats pixel (0,0) and pixel (27,27) as unrelated inputs —
it must learn every position of every stroke separately. A convolutional
layer slides a small kernel (e.g. 3×3) across the image, so the same edge-
detector fires anywhere. This **translation invariance** is why CNNs need
far fewer parameters and generalize far better.

## Next steps

- Add **max-pooling** layers and a second fully-connected layer — accuracy
  jumps to ~99%.
- Try **data augmentation**: random rotations/shifts of training images.
- Swap `NdArray` for `Wgpu` backend to train on GPU — burn makes this a
  one-line type change.
- For real projects, start from a pretrained model (ResNet/EfficientNet via
  `tch-rs`) instead of training from scratch — see the cats-vs-dogs project.

**Key takeaway:** CNNs are the right tool whenever your data has spatial
structure. The same conv → pool → flatten → dense pattern works for CIFAR-10,
medical images, and satellite imagery.
