---
title: 'OpenCV vs opencv: Computer Vision Libraries'
description: "Compare Python's OpenCV with Rust's opencv for computer vision, image processing, and video I/O in notebook environments."
author: 'Project Mars Team'
date: '2026-11-14'
order: 33
tags: ['machine-learning', 'opencv', 'rust', 'python', 'computer-vision', 'mars']
---

# OpenCV vs opencv: Computer Vision Compared

# OpenCV vs opencv: Computer Vision in Python vs Rust

**OpenCV** (`cv2` in Python) is the industry's computer-vision library. The Rust **`opencv`** crate generates bindings over the same C++ OpenCV library, so both sides call literally the same algorithms.

This notebook builds a synthetic test image in Python, then runs identical ops — color conversion, edge detection, blur, contours — through both APIs.

## Setup: a shared test image

```python
import cv2
import numpy as np

# Synthetic image: two-tone background + green box + magenta circle.
img = np.zeros((200, 300, 3), dtype=np.uint8)
img[:, :150] = (60, 120, 200)                       # BGR bluish left half
cv2.rectangle(img, (80, 40), (220, 160), (0, 200, 0), -1)
cv2.circle(img, (150, 100), 30, (200, 0, 200), -1)
cv2.imwrite('/tmp/opencv-test.png', img)
print("shape:", img.shape, "saved /tmp/opencv-test.png")
```

```text
shape: (200, 300, 3) saved /tmp/opencv-test.png
```

```rust
use opencv::core as oc;
use opencv::imgcodecs;
use opencv::prelude::*;
use opencv::imgproc;
use opencv::core::Mat;

// Read the exact same file — same decoder, same pixels.
let img = imgcodecs::imread("/tmp/opencv-test.png", imgcodecs::IMREAD_COLOR).unwrap();
println!("__MARS_RESULT__={:?}", (img.rows(), img.cols(), img.channels()));
```

```text
(200, 300, 3)
```

## Color conversion

```python
gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
print("gray shape:", gray.shape, "mean:", round(gray.mean(), 2))
```

```text
gray shape: (200, 300) mean: 80.83
```

```rust
let mut gray = Mat::default();
imgproc::cvt_color(&img, &mut gray, imgproc::COLOR_BGR2GRAY, 0, oc::AlgorithmHint::ALGO_HINT_DEFAULT).unwrap();
let mean = oc::mean(&gray, &Mat::default()).unwrap();
println!("__MARS_RESULT__={:?}", (gray.rows(), gray.cols(), mean[0]));
```

```text
(200, 300, 3)
(200, 300, 80.83055)
```

## Edge detection

```python
edges = cv2.Canny(gray, 100, 200)
print("edge pixels:", int((edges > 0).sum()))
```

```text
edge pixels: 538
```

```rust
let mut edges = Mat::default();
imgproc::canny(&gray, &mut edges, 100.0, 200.0, 3, false).unwrap();
println!("__MARS_RESULT__={:?}", oc::count_non_zero(&edges).unwrap());
```

```text
(200, 300, 3)
(200, 300, 80.83055)
538
```

## Blur

```python
blurred = cv2.GaussianBlur(img, (9, 9), 1.5)
print("blurred mean BGR:", blurred.mean(axis=(0, 1)).round(1).tolist())
```

```text
blurred mean BGR: [30.9, 90.5, 81.2]
```

```rust
let mut blurred = Mat::default();
imgproc::gaussian_blur(&img, &mut blurred, oc::Size::new(9, 9), 1.5, 1.5, oc::BORDER_DEFAULT, oc::AlgorithmHint::ALGO_HINT_DEFAULT).unwrap();
let m = oc::mean(&blurred, &Mat::default()).unwrap();
println!("__MARS_RESULT__={:?}", (m[0], m[1], m[2]));
```

```text
(200, 300, 3)
(200, 300, 80.83055)
538
(30.9328, 90.5269, 81.16946666666666)
```

## Threshold + contours

```python
_, binary = cv2.threshold(gray, 127, 255, cv2.THRESH_BINARY)
contours, _ = cv2.findContours(binary, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
print("contours found:", len(contours))
```

```text
contours found: 1
```

```rust
let mut binary = Mat::default();
imgproc::threshold(&gray, &mut binary, 127.0, 255.0, imgproc::THRESH_BINARY).unwrap();
let mut contours = oc::Vector::<oc::Vector<oc::Point>>::new();
let mut hierarchy = oc::Vector::<Mat>::new();
imgproc::find_contours(&binary, &mut contours,
                       imgproc::RETR_EXTERNAL, imgproc::CHAIN_APPROX_SIMPLE,
                       oc::Point::new(0, 0)).unwrap();
println!("__MARS_RESULT__={:?}", contours.len());
```

```text
(200, 300, 3)
(200, 300, 80.83055)
538
(30.9328, 90.5269, 81.16946666666666)
1
```

## Drawing results

```python
vis = img.copy()
cv2.drawContours(vis, contours, -1, (0, 255, 255), 2)
cv2.imwrite('/tmp/opencv-python.png', vis)
print("saved /tmp/opencv-python.png")
```

```text
saved /tmp/opencv-python.png
```

```rust
let mut vis = img.clone();
imgproc::draw_contours(&mut vis, &contours, -1, oc::Scalar::new(0.0, 255.0, 255.0, 0.0), // BGR yellow, same as Python
                       2, imgproc::LINE_8, &Mat::default(), 0, oc::Point::new(0, 0)).unwrap();
imgcodecs::imwrite("/tmp/opencv-rust.png", &vis,
                   &oc::Vector::<i32>::new()).unwrap();
println!("__MARS_RESULT__={:?}", "saved /tmp/opencv-rust.png");
```

```text
(200, 300, 3)
(200, 300, 80.83055)
538
(30.9328, 90.5269, 81.16946666666666)
1
"saved /tmp/opencv-rust.png"
```

## Round-trip check

```python
# Read back what Rust wrote — proves the PNGs match pixel-for-pixel-ish.
rust_img = cv2.imread('/tmp/opencv-rust.png')
print("rust output shape:", rust_img.shape)
print("max pixel diff vs python vis:", int(np.abs(vis.astype(int) - rust_img.astype(int)).max()))
```

```text
rust output shape: (200, 300, 3)
max pixel diff vs python vis: 0
```

## Recap

- **Python OpenCV**: `cv2` numpy-based API — the reference implementation everyone learns.
- **Rust opencv**: generated bindings over the same C++ library — identical algorithms, `Result`-based errors, no Python runtime.
- Same function names modulo case (`cvtColor`/`cvt_color`), same underlying code — choose by language, not capability.
