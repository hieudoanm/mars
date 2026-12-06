---
title: 'Julia: High-Performance Computing for Data Science'
description: 'Julia walks like Python, runs like C, and makes scientific computing feel fast. Here is why it matters for interactive programming.'
author: ' Project Mars Team'
date: '2026-11-07'
order: 3
tags: ['julia', 'data-science', 'performance', 'multiple-dispatch', 'mars']
---

# Why Julia?

Julia was designed from the ground up for scientific computing. It walks like Python, runs like C, and makes high-performance numerical work feel natural. The reasons it exists say a lot about what data scientists actually need: approachability without sacrificing speed.

## Set up the Julia runtime

Julia cells need the `julia` executable on your PATH:

```bash
brew install julia          # macOS
sudo apt install julia      # Debian / Ubuntu
sudo dnf install julia      # Fedora
sudo pacman -S julia        # Arch Linux
# or download the official installer from https://julialang.org/downloads/
```

Verify with `julia --version`, or run `mars notebook doctor` to check every runtime at once.

## Walks like Python

Julia's syntax is intentionally familiar to Python and MATLAB users. No semicolons, no type annotations required, and a REPL that encourages exploration:

```julia
function moving_average(values, window)
    totals = Float64[]
    for i in 1:length(values)
        chunk = values[max(1, i - window + 1):i]
        push!(totals, sum(chunk) / length(chunk))
    end
    return totals
end
moving_average([1.0, 2.0, 3.0, 4.0], 2)
```

```text
4-element Vector{Float64}:
 1.0
 1.5
 2.5
 3.5
```

A Python user can read this and understand most of it immediately. The differences are minor and intentional: Julia uses 1-based indexing, `push!` for in-place mutation, and `end` instead of indentation. The learning curve is shallow enough that many Julia tutorials start with "if you know Python, you already know Julia."

## Runs like C

The same function runs at near-C speed because Julia compiles through LLVM. The hot loops become native machine code, not bytecode interpretation. A tight numerical loop in Julia does not need to delegate to a C extension — it _is_ compiled to native code from the start.

This changes the tradeoffs:

- **No performance tax for loops.** You can write a naive algorithm and it will be fast enough for many workloads.
- **No boundary between "Python code" and "C code."** The same language handles high-level orchestration and low-level optimization.
- **Just-in-time compilation.** Functions are compiled on first use, so startup is slower but repeated calls are fast.

Julia's designers realized that data scientists write loops, not just high-level library calls. Making those loops fast without leaving the language is a real productivity win.

## Multiple dispatch

Julia's signature feature is multiple dispatch: the language chooses which method to call based on the types of all arguments, not just the first one.

```julia
struct Rectangle
    width::Float64
    height::Float64
end

struct Circle
    radius::Float64
end

# Multiple dispatch picks the method matching the argument types.
area(rectangle::Rectangle) = rectangle.width * rectangle.height
area(circle::Circle) = π * circle.radius^2

area(Rectangle(3.0, 4.0))   # -> 12.0
area(Circle(2.0))           # -> 12.566...
```

```text
12.566370614359172
```

This makes code generic and extensible. You can add a new type with an `area` method without touching the original functions, and the language will route calls correctly. Python can do this with single dispatch and some metaprogramming, but Julia makes it the default and the fast path.

Multiple dispatch enables:

- **Composable libraries.** Different packages can extend the same functions without coordination.
- **Generic algorithms.** One implementation works on many types automatically.
- **No inheritance hierarchies.** You don't need to structure your types around a shared base class.

## The ecosystem is growing

Julia is younger than Python, but its ecosystem has matured rapidly:

- **DataFrames.jl** — tabular data manipulation
- **Flux.jl** — machine learning with automatic differentiation
- **DifferentialEquations.jl** — solving ODEs and PDEs
- **Makie.jl** — plotting and visualization
- **JuliaPy** — calling Python from Julia

Each package benefits from Julia's performance and multiple dispatch. A plotting library can define methods for custom types without knowing them in advance, and a differential equation solver can accept any array-like type.

## What Julia costs

The same design choices that make Julia fast create trade-offs:

- **Compilation latency.** The first call to a function triggers JIT compilation, which can be slow for complex functions. Warm runs are fast, but startup time is higher than interpreted languages.
- **Package loading time.** Julia packages can take time to precompile on first use, especially when using many dependencies.
- **Smaller community.** The ecosystem is growing but still smaller than Python's; fewer libraries and less Stack Overflow knowledge.
- **1-based indexing.** Coming from Python or R requires adjusting mental models for array and string indexing.

None of this made Julia a bad choice — it made it a _different_ choice, optimized for performance-first development without sacrificing the REPL experience.

## Try it in Project Mars

Julia cells evaluate inside the `MarsKernel` module in a persistent session. The last expression of a cell is displayed via its MIME representations, `display()` publishes rich mime bundles, and `readline()` asks the kernel for input.

```julia
# Cells share the MarsKernel module; the last expression displays automatically.
sepal_lengths = [5.1, 4.9, 4.7, 4.6, 5.0]

sum(sepal_lengths) / length(sepal_lengths)   # -> 4.86
```

```text
4.859999999999999
```

```julia
# display() publishes MIME bundles; `ans` holds the last displayed value.
display("MarsKernel: hello from Julia")
ans
```

```text
4.859999999999999
```

![Notebook output](data:image/svg+xml;base64,MarsKernel: hello from Julia)

## Julia basics

A guided tour of the core syntax — variables, control flow, functions, and the standard library. Every cell runs live in this notebook, in order.

## Your first code cell

The next cell defines a tiny `report()` helper that prints labelled output.
It stays available to every later cell, just like a function defined at the
top of a script.

```julia
function report(title, lines...)
    println(title)
    for line in lines
        println("  ", line)
    end
end

report("Project Mars Julia kernel is alive", "julia", "shared session")
```

```text
Project Mars Julia kernel is alive
  julia
  shared session
```

## Values and types

Julia values carry concrete types: `Int64`, `Float64`, `String`, `Bool`,
and `Nothing` (`nothing`). Types are inferred; annotate with `::` when you
want to be explicit.

```julia
language = "Julia"
year = 2026
pi = 3.141592653589793
is_fun = true
nothing_val = nothing

report(
    "values",
    string("language = ", language, " (", typeof(language), ")"),
    string("year = ", year, " (", typeof(year), ")"),
    string("pi = ", pi, " (", typeof(pi), ")"),
    string("is_fun = ", is_fun, " (", typeof(is_fun), ")"),
    string("nothing_val = ", nothing_val, " (", typeof(nothing_val), ")"),
)
```

```text
values
  language = Julia (String)
  year = 2026 (Int64)
  pi = 3.141592653589793 (Float64)
  is_fun = true (Bool)
  nothing_val = nothing (Nothing)
```

## Operators and arithmetic

Julia has the usual arithmetic operators plus `÷` (division), `\` (integer
division), `%` (remainder), `^` (power), and rational/irrational literals
like `1//3` and `sqrt(2)`. Integer overflow wraps; use `BigInt` for
arbitrary precision.

```julia
a = 17
b = 5

report(
    "arithmetic",
    string("a + b = ", a + b),
    string("a - b = ", a - b),
    string("a * b = ", a * b),
    string("a / b = ", a / b, "  (true division -> float)"),
    string("div(a, b) = ", div(a, b), "  (integer division)"),
    string("a % b = ", a % b, "  (remainder)"),
    string("a ^ b = ", a ^ b, "  (power)"),
    string("1 // 3 = ", 1 // 3, "  (rational)"),
    string("a > b && b > 0 -> ", a > b && b > 0),
    string("!is_fun -> ", !is_fun),
)
```

```text
arithmetic
  a + b = 22
  a - b = 12
  a * b = 85
  a / b = 3.4  (true division -> float)
  div(a, b) = 3  (integer division)
  a % b = 2  (remainder)
  a ^ b = 1419857  (power)
  1 // 3 = 1//3  (rational)
  a > b && b > 0 -> true
  !is_fun -> false
```

## Strings

Strings are immutable UTF-8 sequences. Interpolation with `$name` and
`$(expr)` is the idiomatic way to build text; `repr` shows the quoted form.

```julia
name = "mars"
shout = uppercase(name)
slug = replace(lowercase(shout), " " => "-")
words = split("interactive notebooks are fun")
joined = join(words, " | ")

report(
    "strings",
    string("name = ", repr(name)),
    string("shout = ", shout),
    string("slug = ", slug),
    string("words = ", words),
    string("joined = ", repr(joined)),
    string("count of 'o' in joined = ", count(==('o'), joined)),
    string("first 10 chars = ", first(joined, 10)),
)
```

```text
strings
  name = "mars"
  shout = MARS
  slug = mars
  words = SubString{String}["interactive", "notebooks", "are", "fun"]
  joined = "interactive | notebooks | are | fun"
  count of 'o' in joined = 3
  first 10 chars = interactiv
```

## Arrays

`Vector` is Julia's 1-D array; `Matrix` is 2-D; `Array{T,N}` is N-D.
Indexing is 1-based: `v[1]` is the first element. Arrays are mutable and
can hold any type, but homogeneous arrays are faster.

```julia
numbers = [1, 2, 3, 4, 5]
push!(numbers, 6)
append!(numbers, [7, 8])
evens = [n for n in numbers if iseven(n)]
squares = [n^2 for n in numbers]
first_three = numbers[1:3]
last = pop!(numbers)

report(
    "arrays",
    string("numbers = ", numbers),
    string("length = ", length(numbers)),
    string("sum = ", sum(numbers)),
    string("evens = ", evens),
    string("squares = ", squares),
    string("first_three = ", first_three),
    string("popped = ", last),
)
```

```text
arrays
  numbers = [1, 2, 3, 4, 5, 6, 7]
  length = 7
  sum = 28
  evens = [2, 4, 6, 8]
  squares = [1, 4, 9, 16, 25, 36, 49, 64]
  first_three = [1, 2, 3]
  popped = 8
```

## Broadcasting

Julia's killer feature: `f.(x)` applies `f` elementwise, and arithmetic
operators broadcast too — `xs .+ ys`, `xs .* 2`. No explicit loops needed
for elementwise math.

```julia
xs = [1.0, 2.0, 3.0, 4.0]
ys = [10.0, 20.0, 30.0, 40.0]

twice = xs .* 2
sums = xs .+ ys
products = xs .* ys
sines = sin.(xs)

report(
    "broadcasting",
    string("xs = ", xs),
    string("xs .* 2 = ", twice),
    string("xs .+ ys = ", sums),
    string("xs .* ys = ", products),
    string("sin.(xs) = ", round.(sines; digits=4)),
)
```

```text
broadcasting
  xs = [1.0, 2.0, 3.0, 4.0]
  xs .* 2 = [2.0, 4.0, 6.0, 8.0]
  xs .+ ys = [11.0, 22.0, 33.0, 44.0]
  xs .* ys = [10.0, 40.0, 90.0, 160.0]
  sin.(xs) = [0.8415, 0.9093, 0.1411, -0.7568]
```

## Ranges and tuples

`a:b` and `a:b:c` are lazy `UnitRange`/`StepRange` values — memory-free
sequences. Tuples `(1, 2)` are immutable fixed-size collections; named
tuples `(x=1, y=2)` add field access.

```julia
r = 1:5
step = 0:2:10
point = (3, 4)
pair = (x = 3, y = 4)
materialized = collect(r)

report(
    "ranges and tuples",
    string("1:5 = ", r, " (", typeof(r), ")"),
    string("0:2:10 = ", step),
    string("collect(1:5) = ", materialized),
    string("point = ", point, ", sum = ", sum(point)),
    string("pair.y = ", pair.y, ", pair[2] = ", pair[2]),
)
```

```text
ranges and tuples
  1:5 = 1:5 (UnitRange{Int64})
  0:2:10 = 0:2:10
  collect(1:5) = [1, 2, 3, 4, 5]
  point = (3, 4), sum = 7
  pair.y = 4, pair[2] = 4
```

## Dictionaries and sets

`Dict` maps keys to values; `Set` stores unique items. Both are unordered
hash collections with fast lookup.

```julia
config = Dict("language" => "julia", "version" => 1, "kernel" => "mars")
lookup = Dict(:alpha => 1, :beta => 2)
lookup[:gamma] = 3
unique = Set([1, 2, 2, 3, 3, 3])

report(
    "dicts and sets",
    string("config[\"kernel\"] = ", config["kernel"]),
    string("get(config, \"missing\", \"fallback\") = ", get(config, "missing", "fallback")),
    string("lookup[:beta] = ", lookup[:beta]),
    string("unique = ", sort!(collect(unique))),
    string("haskey(config, \"language\") = ", haskey(config, "language")),
)
```

```text
dicts and sets
  config["kernel"] = mars
  get(config, "missing", "fallback") = fallback
  lookup[:beta] = 2
  unique = [1, 2, 3]
  haskey(config, "language") = true
```

## Control flow

`if`/`elseif`/`else`, `for`, `while`, and the ternary `cond ? a : b` cover
branching and iteration. `for` works over any iterable, including ranges
and generators.

```julia
function grade(s)
    if s >= 90
        return "A"
    elseif s >= 80
        return "B"
    elseif s >= 70
        return "C"
    else
        return "F"
    end
end

score = 87
count = 0
while count < 3
    global count
    count += 1
end
label = score >= 60 ? "pass" : "fail"

report(
    "control flow",
    string("grade(", score, ") = ", grade(score)),
    string("while loop ran ", count, " times"),
    string("label = ", label),
)
```

```text
control flow
  grade(87) = B
  while loop ran 3 times
  label = pass
```

## Functions

`function name(args) ... end` or the short form `f(x) = expr` defines
functions. Keyword arguments use `;`, defaults use `=`, and `...` splats.
Julia's multiple dispatch picks the method by argument _types_.

```julia
function greet(name; greeting="Hello", punctuation="!")
    return greeting * ", " * name * punctuation
end

square(x) = x^2
apply_twice(f, x) = f(f(x))

report(
    "functions",
    greet("Project Mars"),
    greet("Project Mars"; greeting="Hi", punctuation="?"),
    string("apply_twice(square, 3) = ", apply_twice(square, 3)),
    string("typeof(square) = ", typeof(square)),
)
```

```text
functions
  Hello, Project Mars!
  Hi, Project Mars?
  apply_twice(square, 3) = 81
  typeof(square) = typeof(Main.MarsKernel.square)
```

## Multiple dispatch

Julia picks methods by the types of _all_ arguments — no classes needed.
Define the same function name for different signatures and Julia chooses
at call time.

```julia
describe(x::Number) = "a number: " * string(x)
describe(x::AbstractString) = "a string: " * x
describe(x) = "something else: " * sprint(show, x)

report(
    "multiple dispatch",
    describe(42),
    describe("hello"),
    describe([1, 2]),
    describe(3.14),
)
```

```text
multiple dispatch
  a number: 42
  a string: hello
  something else: [1, 2]
  a number: 3.14
```

## Anonymous functions and do-blocks

`x -> x^2` is an anonymous function. `do` syntax passes a function as the
last argument — common with `open`, `foreach`, and friends.

```julia
anon_square = x -> x^2
map_twice = f -> x -> f(f(x))

foreach(println, ["a", "b", "c"])

report(
    "anonymous functions",
    string("anon_square(9) = ", anon_square(9)),
    string("map_twice(anon_square)(2) = ", map_twice(anon_square)(2)),
)
```

```text
a
b
c
anonymous functions
  anon_square(9) = 81
  map_twice(anon_square)(2) = 16
```

## Structs

`struct` defines composite types with typed fields. `mutable struct` allows
field assignment. Constructors are just functions; add outer constructors
for validation.

```julia
struct Point
    x::Float64
    y::Float64
end

mutable struct Counter
    value::Int
end

function Point(x::Real, y::Real)
    return Point(Float64(x), Float64(y))
end

p = Point(3, 4)
c = Counter(0)
c.value += 1

report(
    "structs",
    string("p = ", p, " typeof = ", typeof(p)),
    string("p.x + p.y = ", p.x + p.y),
    string("c.value = ", c.value),
)
```

```text
structs
  p = Main.MarsKernel.Point(3.0, 4.0) typeof = Main.MarsKernel.Point
  p.x + p.y = 7.0
  c.value = 1
```

## Exceptions

Errors raise exceptions. `try`/`catch`/`finally` handles them; `catch e`
binds the exception. `error("msg")` raises an `ErrorException`.

```julia
function parse_int(text)
    try
        return parse(Int, text)
    catch e
        return "not a number: " * sprint(showerror, e)
    end
end

results = String[]
for value in ["42", "3.14", "mars", ""]
    push!(results, repr(value) * " -> " * repr(parse_int(value)))
end

try
    error("boom")
catch e
    report(
        "exceptions",
        results...,
        string("error(\"boom\") raised ", typeof(e), ": ", sprint(showerror, e)),
    )
end
```

```text
exceptions
  "42" -> 42
  "3.14" -> "not a number: ArgumentError: invalid base 10 digit '.' in \"3.14\""
  "mars" -> "not a number: ArgumentError: invalid base 10 digit 'm' in \"mars\""
  "" -> "not a number: ArgumentError: input string is empty or only contains whitespace"
  error("boom") raised ErrorException: boom
```

## Iterators

Julia separates iteration from collection: `1:10`, generators, and custom
iterators all work with `for`, `collect`, `map`, `sum`, and friends.
`Iterators` stdlib adds `flatten`, `partition`, `take`, and more.

```julia
function countdown(n)
    return (i for i in n:-1:1)
end

function running_total(values)
    total = 0
    return (total += v for v in values)
end

it = iterate([10, 20, 30])
first_two = Iterators.take(countdown(5), 2) |> collect
totals = collect(running_total([1, 2, 3, 4]))

report(
    "iterators",
    string("iterate([10,20,30]) = ", it),
    string("countdown(5) first two = ", first_two),
    string("running totals = ", totals),
)
```

```text
iterators
  iterate([10,20,30]) = (10, 2)
  countdown(5) first two = [5, 4]
  running totals = [1, 3, 6, 10]
```

## Standard-library tour

Julia Base plus bundled stdlibs cover a lot: `Printf` for formatted
output, `Dates` for dates, `Statistics` for mean/stdev, `Random` for
randomness, `Printf`/`Markdown` for rich display, and `LinearAlgebra` for
vectors and matrices.

```julia
using Printf, Dates, Statistics, Random, LinearAlgebra

Random.seed!(42)
values = rand(1:100, 20)
v = [1.0, 2.0, 3.0]

report(
    "stdlib",
    @sprintf("mean = %.2f, std = %.2f", mean(values), std(values)),
    string("det([1 2; 3 4]) = ", det([1 2; 3 4])),
    string("v' * v = ", v' * v),
    string("today = ", today()),
    string("rand string-ish = ", join(rand('a':'z', 8))),
)
```

```text
stdlib
  mean = 45.65, std = 18.90
  det([1 2; 3 4]) = -2.0
  v' * v = 14.0
  today = 2026-11-30
  rand string-ish = cnfpkilw
```

## Recap

You have seen the core of Julia:

- concrete types: `Int`, `Float64`, `String`, `Bool`, `Nothing`
- `Vector`/`Matrix`/`Array`, ranges, tuples, named tuples
- broadcasting with `.` and comprehensions
- `Dict`, `Set`
- `if`/`for`/`while`, functions, anonymous functions, multiple dispatch
- `struct`, exceptions, iterators, and stdlib tools

Everything ran in one persistent session — variables defined early are
still here.

```julia
sample = [n^2 for n in 1:5]
report(
    "recap",
    string("language = ", language),
    string("sum(numbers) = ", sum(numbers)),
    string("sample squares = ", sample),
    string("config[\"kernel\"] = ", config["kernel"]),
)
```

```text
recap
  language = Julia
  sum(numbers) = 28
  sample squares = [1, 4, 9, 16, 25]
  config["kernel"] = mars
```

## Where Project Mars fits

Project Mars does not ask you to choose Julia over Python. It supports both in the same notebook environment, so you can use the right tool for each cell. What Project Mars offers with Julia is:

- A persistent Julia subprocess with stateful execution
- Interactive `readline()` for user input
- MIME bundle output for rich rendering
- Variable inspection and diagnostics
- A notebook where the Julia code stays fast and readable

Julia is where Python's approach (dynamic, interpreted) meets C's performance (compiled, native speed). Project Mars is where that approach lives in a multi-language notebook with Rust, Python, R, and C++ alongside it.

Julia proved that data scientists want speed without leaving the REPL. Project Mars is for the workloads where that speed matters.
