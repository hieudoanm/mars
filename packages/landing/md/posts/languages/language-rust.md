---
title: 'Rust: The Systems Programming Language for Data Science'
description: 'Rust is fast, memory-safe, and predictable. Here is why that matters for data science, ML, and the tools we build on top of it.'
author: 'Project Mars Team'
date: '2026-11-06'
order: 2
tags: ['rust', 'performance', 'safety', 'ml', 'systems']
---

# Why Rust?

Rust is a systems programming language that compiles to native machine code, runs without a garbage collector, and prevents a whole class of bugs at compile time. It is not a new idea — its design borrows from ML, C++, and functional programming — but it packages those ideas into something that _just works_.

## Set up the Rust runtime

Rust cells need `rustc` and `cargo` on your PATH. Install the toolchain with rustup:

```bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
source "$HOME/.cargo/env"

# or via your package manager
brew install rustup-init        # macOS
sudo apt install rustc cargo    # Debian / Ubuntu
sudo dnf install rust cargo     # Fedora
sudo pacman -S rust             # Arch Linux
```

Verify with `rustc --version && cargo --version`, or run `mars notebook doctor` to check every runtime at once.

## What makes Rust different

Three properties show up in every Rust program:

1. **Memory safety without a garbage collector.** The borrow checker enforces rules about who owns a value and how long references to it live. Use-after-free, double frees, and dangling pointers are compile-time errors, not runtime surprises.
2. **Zero-cost abstractions.** Iterators, closures, generics, and pattern matching compile down to tight loops. You pay for what you use, so expressive code does not mean slow code.
3. **Fearless concurrency.** The type system guarantees that mutable data is either exclusively owned or immutably shared. You cannot have a data race, because a data race is a type error.

## Rust vs Python

Python is a fantastic glue language. Its interpreter is forgiving, its standard library is warm, and its ecosystem (NumPy, pandas, scikit-learn) is the largest in data science. But Python has two structural costs:

- **Dynamic typing and the interpreter overhead** make hot loops slow. Numerical workloads get pushed into C extensions, which means you are really writing C and gluing it together with Python.
- **The GIL** serializes Python threads, so true parallelism requires multiprocessing or a different runtime.

Rust flips the trade-off. You write safe, expressive code that compiles to a single binary with no runtime, no interpreter, and no garbage collection. You can call into C, use WebAssembly, or embed Rust directly in a Python process with PyO3. The result is a language that behaves like C for performance while staying as ergonomic as modern Python.

|             | Python                 | Rust                   |
| ----------- | ---------------------- | ---------------------- |
| Runtime     | Interpreter + GIL      | Compiled native binary |
| Memory      | GC                     | Ownership + borrowing  |
| Hot loops   | Slow (push to C)       | Fast, inlined          |
| Concurrency | Threads limited by GIL | True parallelism       |
| Deployment  | Runtime + deps         | Single static binary   |
| Error model | Exceptions             | `Result`               |

## Why Rust should be used in ML more

Machine learning workloads are _systems workloads in disguise_. Training a model means moving gigabytes of data through matrix kernels, managing GPU memory, and coordinating distributed workers. The bottlenecks are not algorithmic elegance — they are memory bandwidth, cache behavior, and parallelism.

Rust is the only language that gives you:

- **Predictable performance** with no GC pauses during training epochs.
- **Safe parallelism** for data-parallel and model-parallel training without locks or atomics everywhere.
- **First-class FFI** to CUDA, ROCm, BLAS, and C++ libraries, so you do not have to write your own kernels from scratch.
- **Reproducible builds** with `Cargo.lock`, which matters when you want a model trained in 2026 to be retrainable in 2027.

The Rust ML ecosystem is young — `ndarray`, `linfa`, `burn`, `tch-rs`, and `tensors` are all under active development — but it is growing fast. Every Python library in ML has a Rust counterpart, and the Rust versions are faster and safer by construction.

## Try it in Project Mars

Rust cells run on Mars's **replay runtime**: each cell is compiled with `rustc` against Cargo dependencies declared in the notebook's `metadata.dependencies`, and the notebook's `Cargo.lock` snapshot keeps reruns reproducible. rust-analyzer diagnostics, hover, and completion work inside the editor through `mars-lsp`.

The cell below pulls in `ndarray` — the same crate used across Mars's own ML examples — and multiplies two small matrices:

```rust
// :dep ndarray = "0.16"

use ndarray::Array2;

// ndarray is the Rust counterpart of NumPy's ndarray.
let a = Array2::from_shape_vec((2, 2), vec![1.0, 2.0, 3.0, 4.0]).unwrap();
let product = a.dot(&a);

println!("{product:?}");
```

```text
[[7.0, 10.0],
 [15.0, 22.0]], shape=[2, 2], strides=[2, 1], layout=Cc (0x5), const ndim=2
```

```rust
// :dep serde_json = "1"

use serde_json::json;

// Structured data stays type-checked end to end — no dynamic surprises.
let payload = json!({ "mean_sepal_length": 5.84, "samples": 150 });
println!("{}", payload["mean_sepal_length"]);
```

```text
[[7.0, 10.0],
 [15.0, 22.0]], shape=[2, 2], strides=[2, 1], layout=Cc (0x5), const ndim=2
5.84
```

## Rust basics

A guided tour of the core syntax — variables, control flow, functions, and the standard library. Every cell runs live in this notebook, in order.

## Your first code cell

The next cell sets up a tiny `Report` helper. It wraps formatted text and
implements `Debug`, so multi-line output prints exactly as written instead of
being wrapped in quotes.

The helper is defined once and stays available to every later cell.

```rust
use std::fmt;

struct Report(String);

impl fmt::Debug for Report {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        formatter.write_str(&self.0)
    }
}

fn report(text: impl Into<String>) -> Report {
    Report(text.into())
}
```

```text
[[7.0, 10.0],
 [15.0, 22.0]], shape=[2, 2], strides=[2, 1], layout=Cc (0x5), const ndim=2
5.84
```

## Variables and types

Rust infers types, but you can annotate them. Names use `snake_case`, and
bindings are immutable unless declared with `mut`.

```rust
let language = "Rust";
let year: u32 = 2024;
let pi = 3.141_592_653_589_793;
let is_fun = true;
let initial = 'M';

report(format!(
    "language = {language}\nyear = {year}\npi = {pi}\nis_fun = {is_fun}\ninitial = {initial}"
))
```

```text
[[7.0, 10.0],
 [15.0, 22.0]], shape=[2, 2], strides=[2, 1], layout=Cc (0x5), const ndim=2
5.84
language = Rust
year = 2024
pi = 3.141592653589793
is_fun = true
initial = M
```

## Arithmetic and operators

Rust distinguishes integer division (`/`) from floating-point division and uses
`%` for the remainder.

```rust
let sum = 7 + 5;
let difference = 7 - 5;
let product = 7 * 5;
let quotient = 7 / 5;
let remainder = 7 % 5;
let float_quotient = 7.0 / 5.0;
let power = 2_i32.pow(10);

(sum, difference, product, quotient, remainder, float_quotient, power)
```

```text
[[7.0, 10.0],
 [15.0, 22.0]], shape=[2, 2], strides=[2, 1], layout=Cc (0x5), const ndim=2
5.84
(12, 2, 35, 1, 2, 1.4, 1024)
```

## Mutability and shadowing

Use `mut` when a binding changes. Shadowing creates a new binding with the same
name, which is handy for changing a value's type.

```rust
let mut counter = 0;
counter += 1;
counter *= 10;
counter -= 5;

let answer = 21;
let answer = answer * 2;
let answer: f64 = answer as f64 + 0.5;

report(format!("counter = {counter}\nanswer = {answer}"))
```

```text
[[7.0, 10.0],
 [15.0, 22.0]], shape=[2, 2], strides=[2, 1], layout=Cc (0x5), const ndim=2
5.84
counter = 5
answer = 42.5
```

## Strings

`&str` is a borrowed string slice, while `String` owns its contents. Both can
be formatted with `format!`, and many string methods return new values.

```rust
let name = String::from("Project Mars");
let greeting = format!("Hello, {name}!");
let shout = greeting.to_uppercase();
let words: Vec<&str> = greeting.split(' ').collect();
let character_count = greeting.chars().count();
let replaced = greeting.replace("Project Mars", "notebooks");

report(format!(
    "greeting = {greeting}\nshout = {shout}\nwords = {words:?}\ncharacters = {character_count}\nreplaced = {replaced}"
))
```

```text
[[7.0, 10.0],
 [15.0, 22.0]], shape=[2, 2], strides=[2, 1], layout=Cc (0x5), const ndim=2
5.84
greeting = Hello, Project Mars!
shout = HELLO, PROJECT MARS!
words = ["Hello,", "Project", "Mars!"]
characters = 20
replaced = Hello, notebooks!
```

## Control flow

`if` is an expression, so it can produce a value. `match` compares patterns and
can bind parts of the value.

```rust
let temperature = 21;

let advice = if temperature > 25 {
    "Wear something light"
} else if temperature >= 15 {
    "A jacket is enough"
} else {
    "Bring a coat"
};

let description = match temperature {
    value if value < 0 => "freezing",
    0..=14 => "cold",
    15..=24 => "mild",
    _ => "warm",
};

report(format!("{temperature} C is {description}: {advice}"))
```

```text
[[7.0, 10.0],
 [15.0, 22.0]], shape=[2, 2], strides=[2, 1], layout=Cc (0x5), const ndim=2
5.84
21 C is mild: A jacket is enough
```

## Loops

`for` walks an iterator, `while` repeats while a condition holds, `while let`
repeats while a pattern matches, and `loop` repeats until `break`.

```rust
let mut countdown = Vec::new();
for number in (1..=5).rev() {
    countdown.push(number);
}

let mut doubled = 0;
while doubled < 10 {
    doubled += 2;
}

let mut stack = vec![1, 2, 3];
let mut popped = Vec::new();
while let Some(value) = stack.pop() {
    popped.push(value);
}

let mut loop_count = 0;
loop {
    loop_count += 1;
    if loop_count == 3 {
        break;
    }
}

report(format!(
    "countdown = {countdown:?}\ndoubled = {doubled}\npopped = {popped:?}\nloop_count = {loop_count}"
))
```

```text
[[7.0, 10.0],
 [15.0, 22.0]], shape=[2, 2], strides=[2, 1], layout=Cc (0x5), const ndim=2
5.84
countdown = [5, 4, 3, 2, 1]
doubled = 10
popped = [3, 2, 1]
loop_count = 3
```

## Functions

Functions declare their parameter and return types. A function's final
expression is its return value when there is no semicolon.

```rust
fn square(value: i32) -> i32 {
    value * value
}

fn average(values: &[f64]) -> f64 {
    values.iter().sum::<f64>() / values.len() as f64
}

report(format!(
    "square(9) = {}\naverage([2, 4, 6, 8]) = {}",
    square(9),
    average(&[2.0, 4.0, 6.0, 8.0])
))
```

```text
[[7.0, 10.0],
 [15.0, 22.0]], shape=[2, 2], strides=[2, 1], layout=Cc (0x5), const ndim=2
5.84
square(9) = 81
average([2, 4, 6, 8]) = 5
```

## Tuples, arrays, and slices

Tuples group values of different types. Arrays have a fixed length. Slices
borrow a contiguous range from an array or vector.

```rust
let point = (3, 4);
let (x, y) = point;
let array = [10, 20, 30, 40];
let slice = &array[1..3];
let array_total: i32 = array.iter().sum();

report(format!(
    "point = {point:?}\nx = {x}, y = {y}\narray = {array:?}\nslice = {slice:?}\ntotal = {array_total}"
))
```

```text
[[7.0, 10.0],
 [15.0, 22.0]], shape=[2, 2], strides=[2, 1], layout=Cc (0x5), const ndim=2
5.84
point = (3, 4)
x = 3, y = 4
array = [10, 20, 30, 40]
slice = [20, 30]
total = 100
```

## Vectors

`Vec<T>` is a growable list. You can push values, read them by index, borrow a
range, and inspect the first or last item safely with `Option`.

```rust
let mut primes = vec![2, 3, 5, 7, 11];
primes.push(13);

let first = primes.first().copied();
let last = primes.last().copied();
let middle = &primes[1..4];

report(format!(
    "primes = {primes:?}\nfirst = {first:?}\nlast = {last:?}\nmiddle = {middle:?}"
))
```

```text
[[7.0, 10.0],
 [15.0, 22.0]], shape=[2, 2], strides=[2, 1], layout=Cc (0x5), const ndim=2
5.84
primes = [2, 3, 5, 7, 11, 13]
first = Some(2)
last = Some(13)
middle = [3, 5, 7]
```

## Iterators

Iterator chains are the idiomatic way to transform collections. Methods such
as `map`, `filter`, `sum`, `product`, `max`, and `collect` consume or build
iterators without writing manual loops.

```rust
let numbers = vec![1, 2, 3, 4, 5, 6];

let squares: Vec<i32> = numbers.iter().map(|value| value * value).collect();
let evens: Vec<i32> = numbers
    .iter()
    .copied()
    .filter(|value| *value % 2 == 0)
    .collect();
let total: i32 = numbers.iter().sum();
let product: i32 = numbers.iter().product();
let maximum = numbers.iter().max();

report(format!(
    "numbers = {numbers:?}\nsquares = {squares:?}\nevens = {evens:?}\nsum = {total}\nproduct = {product}\nmax = {maximum:?}"
))
```

```text
[[7.0, 10.0],
 [15.0, 22.0]], shape=[2, 2], strides=[2, 1], layout=Cc (0x5), const ndim=2
5.84
numbers = [1, 2, 3, 4, 5, 6]
squares = [1, 4, 9, 16, 25, 36]
evens = [2, 4, 6]
sum = 21
product = 720
max = Some(6)
```

## Hash maps

`HashMap` stores key-value pairs and provides fast lookup. The `entry` API
inserts a default value and returns a mutable reference, which makes counting
simple.

```rust
use std::collections::HashMap;

let text = "to be or not to be";
let mut word_counts = HashMap::new();

for word in text.split_whitespace() {
    *word_counts.entry(word).or_insert(0) += 1;
}

let mut counts: Vec<(&str, i32)> = word_counts.into_iter().collect();
counts.sort();

report(format!("{counts:?}"))
```

```text
[[7.0, 10.0],
 [15.0, 22.0]], shape=[2, 2], strides=[2, 1], layout=Cc (0x5), const ndim=2
5.84
[("be", 2), ("not", 1), ("or", 1), ("to", 2)]
```

## Structs and methods

A `struct` groups related fields. An `impl` block adds methods, and `&self`
borrows the value without taking ownership.

```rust
#[derive(Debug)]
struct Rectangle {
    width: f64,
    height: f64,
}

impl Rectangle {
    fn area(&self) -> f64 {
        self.width * self.height
    }

    fn perimeter(&self) -> f64 {
        2.0 * (self.width + self.height)
    }
}

let rectangle = Rectangle {
    width: 3.0,
    height: 4.0,
};

report(format!(
    "rectangle = {rectangle:?}\narea = {}\nperimeter = {}",
    rectangle.area(),
    rectangle.perimeter()
))
```

```text
[[7.0, 10.0],
 [15.0, 22.0]], shape=[2, 2], strides=[2, 1], layout=Cc (0x5), const ndim=2
5.84
rectangle = Rectangle { width: 3.0, height: 4.0 }
area = 12
perimeter = 14
```

## Enums and pattern matching

An `enum` represents one of several variants. Variants can carry data, and
`match` handles every case explicitly.

```rust
enum Shape {
    Circle { radius: f64 },
    Rectangle { width: f64, height: f64 },
}

impl Shape {
    fn name(&self) -> &str {
        match self {
            Shape::Circle { .. } => "circle",
            Shape::Rectangle { .. } => "rectangle",
        }
    }

    fn area(&self) -> f64 {
        match self {
            Shape::Circle { radius } => std::f64::consts::PI * radius * radius,
            Shape::Rectangle { width, height } => width * height,
        }
    }
}

let shapes = vec![
    Shape::Circle { radius: 2.0 },
    Shape::Rectangle { width: 3.0, height: 4.0 },
];

let summary: Vec<String> = shapes
    .iter()
    .map(|shape| format!("{} = {:.2}", shape.name(), shape.area()))
    .collect();

report(summary.join("\n"))
```

```text
[[7.0, 10.0],
 [15.0, 22.0]], shape=[2, 2], strides=[2, 1], layout=Cc (0x5), const ndim=2
5.84
circle = 12.57
rectangle = 12.00
```

## Option and Result

`Option<T>` models a value that may be missing. `Result<T, E>` models an
operation that may fail. Both can be inspected with `match`, `if let`, `?`, or
combinators such as `map` and `unwrap_or`.

```rust
fn parse_score(text: &str) -> Result<i32, String> {
    text.parse::<i32>()
        .map_err(|_| format!("`{text}` is not a number"))
}

let good = parse_score("42");
let bad = parse_score("forty-two");
let first_even = (1..10).find(|value| value % 2 == 0);
let fallback = bad.clone().unwrap_or(-1);

let parsed = if let Ok(score) = &good {
    format!("parsed {score}")
} else {
    "invalid".to_owned()
};

let category = match &good {
    Ok(score) if *score >= 40 => "pass",
    Ok(_) => "retry",
    Err(_) => "invalid",
};

report(format!(
    "good = {good:?}\nbad = {bad:?}\nfirst_even = {first_even:?}\nfallback = {fallback}\nparsed = {parsed}\ncategory = {category}"
))
```

```text
[[7.0, 10.0],
 [15.0, 22.0]], shape=[2, 2], strides=[2, 1], layout=Cc (0x5), const ndim=2
5.84
good = Ok(42)
bad = Err("`forty-two` is not a number")
first_even = Some(2)
fallback = -1
parsed = parsed 42
category = pass
```

## Closures

Closures are anonymous functions that can capture values from their
environment. They are commonly passed to iterator methods.

```rust
let offset = 10;
let add_offset = |value: i32| value + offset;
let values = vec![1, 2, 3, 4];
let adjusted: Vec<i32> = values.iter().map(|value| add_offset(*value)).collect();

report(format!(
    "offset = {offset}\nvalues = {values:?}\nadjusted = {adjusted:?}"
))
```

```text
[[7.0, 10.0],
 [15.0, 22.0]], shape=[2, 2], strides=[2, 1], layout=Cc (0x5), const ndim=2
5.84
offset = 10
values = [1, 2, 3, 4]
adjusted = [11, 12, 13, 14]
```

## Constants and statics

`const` values are inlined at compile time, evaluated each time they are
used, and cannot be mutated. `static` items live for the entire program and
may be shared across threads. Both require an explicit type annotation.

```rust
const MAX_POINTS: u32 = 100;
static NEXT_ID: u32 = 1;
let constant = MAX_POINTS;
let static_ref: &'static u32 = &NEXT_ID;

report(format!("MAX_POINTS = {MAX_POINTS}\nNEXT_ID = {NEXT_ID}\nstatic_ref = {static_ref}"))
```

```text
[[7.0, 10.0],
 [15.0, 22.0]], shape=[2, 2], strides=[2, 1], layout=Cc (0x5), const ndim=2
5.84
MAX_POINTS = 100
NEXT_ID = 1
static_ref = 1
```

## References and borrowing

A reference (`&T`) borrows a value without taking ownership. `&mut T` grants
exclusive, mutable borrow access. Rust's borrow checker prevents a mutable
reference from coexisting with any other reference to the same data.

```rust
let total = 100;
let reference = &total;
let mut counter = 5;
let mut_ref = &mut counter;
*mut_ref += 1;

report(format!("total = {total}\nreference = {reference}\ncounter = {counter}"))
```

```text
[[7.0, 10.0],
 [15.0, 22.0]], shape=[2, 2], strides=[2, 1], layout=Cc (0x5), const ndim=2
5.84
total = 100
reference = 100
counter = 6
```

## Modules

A `mod` groups related items and can be nested. `pub` makes items visible
outside the module, and `use` brings names into the current scope.

```rust
mod math {
    pub fn double(value: i32) -> i32 {
        value * 2
    }
}

report(format!("math::double(21) = {}", math::double(21)))
```

```text
[[7.0, 10.0],
 [15.0, 22.0]], shape=[2, 2], strides=[2, 1], layout=Cc (0x5), const ndim=2
5.84
math::double(21) = 42
```

## Macros

Declarative macros (`macro_rules!`) expand at compile time using pattern
matching. They generate code from code, which is why their output can look
very different from the invocation.

```rust
macro_rules! greet {
    ($name:expr) => {
        format!("hello, {name}")
    };
}

report(greet!("Project Mars"))
```

```text
[[7.0, 10.0],
 [15.0, 22.0]], shape=[2, 2], strides=[2, 1], layout=Cc (0x5), const ndim=2
5.84
hello, Project Mars
```

## Attributes

Attributes like `#[derive(...)]` attach metadata to items. The compiler uses
them to generate code, enforce rules, or control warnings.

```rust
#[derive(Debug, PartialEq)]
struct Point2D {
    x: i32,
    y: i32,
}

let origin = Point2D { x: 0, y: 0 };
let other = Point2D { x: 0, y: 0 };

report(format!("origin = {origin:?}\norigin == other: {}", origin == other))
```

```text
[[7.0, 10.0],
 [15.0, 22.0]], shape=[2, 2], strides=[2, 1], layout=Cc (0x5), const ndim=2
5.84
origin = Point2D { x: 0, y: 0 }
origin == other: true
```

## Lifetimes, generics, and type aliases

Generics let you write functions and types that work for many types.
Lifetimes are a special kind of generic that describe how references relate
to each other. `type` aliases give a fresh name to an existing type.

```rust
type Meters = f64;
fn pick_first<'a>(items: &'a [i32]) -> &'a i32 {
    &items[0]
}
fn identity<T>(value: T) -> T {
    value
}

let distance: Meters = 12.5;
let numbers = vec![7, 14, 21];

report(format!(
    "distance = {distance} m\nidentity(3) = {}\nfirst = {}",
    identity(3),
    pick_first(&numbers)
))
```

```text
[[7.0, 10.0],
 [15.0, 22.0]], shape=[2, 2], strides=[2, 1], layout=Cc (0x5), const ndim=2
5.84
distance = 12.5 m
identity(3) = 3
first = 7
```

## Traits

A `trait` defines shared behavior that many types can implement. Trait
objects (`&dyn Trait`) let you work with several different types through one
common interface.

```rust
trait Describe {
    fn describe(&self) -> String;
}

impl Describe for i32 {
    fn describe(&self) -> String {
        format!("integer {self}")
    }
}

let number = 42;

report(number.describe())
```

```text
[[7.0, 10.0],
 [15.0, 22.0]], shape=[2, 2], strides=[2, 1], layout=Cc (0x5), const ndim=2
5.84
integer 42
```

## Summary statistics

The next cell computes count, total, mean, minimum, maximum, and median for a
small list of integers. This is the data-analysis example merged into the tour.

```rust
let values = vec![3_i32, 7, 4, 9, 12, 6];
let total: i32 = values.iter().sum();
let mean = total as f64 / values.len() as f64;
let minimum = values.iter().min().copied();
let maximum = values.iter().max().copied();

let mut sorted = values.clone();
sorted.sort();
let median = if sorted.len() % 2 == 0 {
    let middle = sorted.len() / 2;
    (sorted[middle - 1] + sorted[middle]) as f64 / 2.0
} else {
    sorted[sorted.len() / 2] as f64
};

report(format!(
    "values = {values:?}\ncount = {}\ntotal = {total}\nmean = {mean}\nmin = {minimum:?}\nmax = {maximum:?}\nmedian = {median}",
    values.len()
))
```

```text
[[7.0, 10.0],
 [15.0, 22.0]], shape=[2, 2], strides=[2, 1], layout=Cc (0x5), const ndim=2
5.84
values = [3, 7, 4, 9, 12, 6]
count = 6
total = 41
mean = 6.833333333333333
min = Some(3)
max = Some(12)
median = 6.5
```

## Least-squares regression

A simple linear regression finds the line `y = slope * x + intercept` that
minimizes squared error. The slope is the covariance of `x` and `y` divided by
the variance of `x`. This is the linear-regression example merged into the tour.

```rust
let x = vec![1.0_f64, 2.0, 3.0, 4.0];
let y = vec![2.0_f64, 4.1, 5.9, 8.2];

let x_mean = x.iter().sum::<f64>() / x.len() as f64;
let y_mean = y.iter().sum::<f64>() / y.len() as f64;

let covariance = x
    .iter()
    .zip(&y)
    .map(|(x, y)| (x - x_mean) * (y - y_mean))
    .sum::<f64>();
let variance = x.iter().map(|x| (x - x_mean).powi(2)).sum::<f64>();

let slope = covariance / variance;
let intercept = y_mean - slope * x_mean;

report(format!(
    "x mean = {x_mean}\ny mean = {y_mean}\nslope = {slope}\nintercept = {intercept}\nprediction at x = 5: {:.2}",
    slope * 5.0 + intercept
))
```

```text
[[7.0, 10.0],
 [15.0, 22.0]], shape=[2, 2], strides=[2, 1], layout=Cc (0x5), const ndim=2
5.84
x mean = 2.5
y mean = 5.05
slope = 2.04
intercept = -0.04999999999999982
prediction at x = 5: 10.15
```

## Recap

The final code cell collects the topics from this tour into an aligned summary.

```rust
let topics = vec![
    ("cells", "markdown, code, raw"),
    ("basics", "variables, types, operators"),
    ("flow", "if, match, loops, functions"),
    ("collections", "tuples, arrays, vectors, iterators, maps"),
    ("abstractions", "structs, enums, traits, closures"),
    ("modules", "mod, use, pub"),
    ("macros", "macro_rules!, attributes"),
    ("generics", "lifetimes, generics, type aliases"),
    ("results", "Option and Result"),
    ("analysis", "statistics and regression"),
];

let width = topics.iter().map(|(name, _)| name.len()).max().unwrap_or(0);
let summary: Vec<String> = topics
    .iter()
    .map(|(name, detail)| format!("{name:width$}  {detail}"))
    .collect();

report(summary.join("\n"))
```

```text
[[7.0, 10.0],
 [15.0, 22.0]], shape=[2, 2], strides=[2, 1], layout=Cc (0x5), const ndim=2
5.84
cells         markdown, code, raw
basics        variables, types, operators
flow          if, match, loops, functions
collections   tuples, arrays, vectors, iterators, maps
abstractions  structs, enums, traits, closures
modules       mod, use, pub
macros        macro_rules!, attributes
generics      lifetimes, generics, type aliases
results       Option and Result
analysis      statistics and regression
```

## The catch

Rust has a steeper learning curve. Ownership and borrowing feel alien at first, and the compiler is uncompromising. But that friction is the point: the compiler is an assistant that catches your mistakes before they reach production. Once the borrow checker stops fighting you, you wonder how you ever wrote C++.

If you want to explore Rust without leaving the comfort of a notebook, that is exactly what [Project Mars](/) is for.
