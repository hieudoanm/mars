---
title: 'R: Statistical Computing and Graphics'
description: 'R was built by statisticians, for statisticians. It still owns a huge share of academic research and data analysis — and it has real strengths worth respecting.'
author: 'Project Mars Team'
date: '2026-11-07'
order: 5
tags: ['r', 'statistics', 'data-science', 'tidyverse', 'mars']
---

# Why R?

Python gets most of the attention in data science, but a large share of academic research, biostatistics, and social science still runs on R. That is not inertia — R was designed by statisticians for statistical work, and in that domain it remains genuinely excellent.

## Set up the R runtime

R cells need `Rscript` on your PATH:

```bash
brew install r              # macOS
sudo apt install r-base     # Debian / Ubuntu
sudo dnf install R          # Fedora
sudo pacman -S r            # Arch Linux
# or download a binary from https://cran.r-project.org/bin/
```

Verify with `Rscript --version`. The driver needs the `jsonlite` package — install it once inside an R cell with `install.packages("jsonlite")`, or run `mars notebook doctor` to check all runtimes.

## Built for statistics, not general-purpose code

R's core data structures are statistical objects. A data frame is not a library add-on; it is a native concept. The language was designed around the workflow of applied statistics:

- **Vectorized operations by default.** `x <- c(1, 2, 3)` and `mean(x)` work on whole vectors without loops. Statistical thinking maps directly onto the language.
- **The formula interface.** `lm(y ~ x1 + x2, data = df)` reads like the statistical model it fits. The syntax encodes domain knowledge.
- **Everything is an object.** Models, plots, and tables carry their own print and summary methods, so results display the way a statistician expects.

For someone who thinks in terms of distributions, regressions, and hypothesis tests, R's abstractions line up with the work.

## The tidyverse changed the language's ergonomics

For years R's biggest weakness was ergonomics — base R syntax was idiosyncratic and inconsistent. The **tidyverse** fixed that. `dplyr`, `ggplot2`, `tidyr`, and `readr` gave R a coherent, pipe-friendly data workflow:

```r
library(dplyr)
library(ggplot2)

storms %>%
  filter(wind > 50) %>%
  group_by(year) %>%
  summarise(avg_pressure = mean(pressure)) %>%
  ggplot(aes(x = year, y = avg_pressure)) +
  geom_line()
```

```text
[stderr]
message:
Attaching package: ‘dplyr’


message: The following objects are masked from ‘package:stats’:

    filter, lag


message: The following objects are masked from ‘package:base’:

    intersect, setdiff, setequal, union
```

The tidyverse made R feel modern without changing what it is good at: fast, expressive data manipulation and publication-quality graphics out of the box.

## Where R struggles

Honesty requires acknowledging R's structural weaknesses:

- **Performance.** R is an interpreted language with copy-on-modify semantics. Large datasets mean memory copies; heavy loops mean slow execution. The standard answer is to drop into C++ via `Rcpp`, which works but breaks the illusion that you are writing pure R.
- **Memory model.** Everything is held in memory, and copies are common. A 10 GB dataset on a 16 GB machine is a real problem, not a theoretical one.
- **Package fragmentation.** R has multiple package ecosystems (CRAN, Bioconductor, r-universe) with their own conventions, and dependency conflicts are a recurring headache.
- **Deployment.** Shipping an R analysis means shipping an R environment. There is no equivalent of a single compiled binary for the whole workflow.

These are not reasons to dismiss R — they are reasons R and Python both lean on native extensions for the heavy lifting.

## Try it in Project Mars

R cells share a single R session per notebook. Assignments persist across cells, `cat()`/`print()` stream to cell output, and plots render inline — the same workflow as RStudio, inside a `.mars` document.

```r
# Cells share one R session; bindings persist across cells.
sepal_lengths <- c(5.1, 4.9, 4.7, 4.6, 5.0)

# R is vectorized by default — summary stats are one-liners.
summary(sepal_lengths)
```

```text
   Min. 1st Qu.  Median    Mean 3rd Qu.    Max.
   4.60    4.70    4.90    4.86    5.00    5.10
```

```r
# <<- assigns into .GlobalEnv explicitly when needed inside functions.
iris_means <- data.frame(
  feature = c("sepal_length", "sepal_width"),
  mean    = c(mean(sepal_lengths), mean(c(3.5, 3.0, 3.2, 3.1, 3.6)))
)
iris_means
```

```text
       feature mean
1 sepal_length 4.86
2  sepal_width 3.28
```

## R basics

A guided tour of the core syntax — variables, control flow, functions, and the standard library. Every cell runs live in this notebook, in order.

## Your first code cell

The next cell defines a tiny `report()` helper that prints labelled output.
It stays available to every later cell, just like a function defined at the
top of a script.

```r
report <- function(title, ...) {
  cat(title, "\n", sep = "")
  for (line in list(...)) cat("  ", line, "\n", sep = "")
}

report("Project Mars R kernel is alive", "R", "shared session")
```

```text
Project Mars R kernel is alive
  R
  shared session
```

## Values and types

R is vectorized: almost everything is a vector. The atomic vector types are
`logical`, `integer`, `double` (numeric), `character`, and `complex`, plus
`raw` bytes and `list` for heterogeneous data. Scalars are length-1
vectors.

```r
language <- "R"
year <- 2026L
pi <- 3.141592653589793
is_fun <- TRUE
nothing <- NULL

report(
  "values",
  paste0("language = ", language, " (", typeof(language), ")"),
  paste0("year = ", year, " (", typeof(year), ")"),
  paste0("pi = ", pi, " (", typeof(pi), ")"),
  paste0("is_fun = ", is_fun, " (", typeof(is_fun), ")"),
  paste0("nothing = ", ifelse(is.null(nothing), "NULL", "not NULL"), " (", typeof(nothing), ")")
)
```

```text
values
  language = R (character)
  year = 2026 (integer)
  pi = 3.14159265358979 (double)
  is_fun = TRUE (logical)
  nothing = NULL (NULL)
```

## Vectors

`c()` combines values into a vector; `:` makes sequences; `seq()` and
`rep()` build vectors too. `length()` gives size, `names()` labels
elements.

```r
numbers <- c(1, 2, 3, 4, 5)
evens <- seq(2, 10, by = 2)
repeated <- rep(c("a", "b"), times = 2)
letters_named <- c(first = 1, second = 2)

report(
  "vectors",
  paste0("numbers = ", paste(numbers, collapse = ", "), " length = ", length(numbers)),
  paste0("evens = ", paste(evens, collapse = ", ")),
  paste0("repeated = ", paste(repeated, collapse = ", ")),
  paste0("names(letters_named) = ", paste(names(letters_named), collapse = ", "))
)
```

```text
vectors
  numbers = 1, 2, 3, 4, 5 length = 5
  evens = 2, 4, 6, 8, 10
  repeated = a, b, a, b
  names(letters_named) = first, second
```

## Vectorized arithmetic

R's superpower: arithmetic and most functions operate elementwise on
vectors automatically. `+`, `-`, `*`, `/`, `^`, `%%`, and comparisons all
vectorize; `sum()`, `mean()`, `max()` reduce.

```r
a <- 17
b <- 5
xs <- c(1, 2, 3, 4, 5)
ys <- c(10, 20, 30, 40, 50)

report(
  "vectorized arithmetic",
  paste0(a, " + ", b, " = ", a + b),
  paste0(a, " / ", b, " = ", a / b),
  paste0(a, " %% ", b, " = ", a %% b, " (remainder)"),
  paste0(a, " ^ ", b, " = ", a ^ b),
  paste0("xs + ys = ", paste(xs + ys, collapse = ", ")),
  paste0("xs * 2 = ", paste(xs * 2, collapse = ", ")),
  paste0("xs > 3 = ", paste(xs > 3, collapse = ", ")),
  paste0("sum(xs) = ", sum(xs), ", mean(xs) = ", mean(xs))
)
```

```text
vectorized arithmetic
  17 + 5 = 22
  17 / 5 = 3.4
  17 %% 5 = 2 (remainder)
  17 ^ 5 = 1419857
  xs + ys = 11, 22, 33, 44, 55
  xs * 2 = 2, 4, 6, 8, 10
  xs > 3 = FALSE, FALSE, FALSE, TRUE, TRUE
  sum(xs) = 15, mean(xs) = 3
```

## Indexing and subsetting

R indexing is 1-based. `x[i]` selects, `x[-i]` excludes, `x[a:b]` slices,
`x[cond]` filters by a logical vector, and `x["name"]` selects by name.

```r
v <- c(10, 20, 30, 40, 50)
named <- c(alpha = 1, beta = 2, gamma = 3)

report(
  "indexing",
  paste0("v[1] = ", v[1], " (first element)"),
  paste0("v[2:4] = ", paste(v[2:4], collapse = ", ")),
  paste0("v[-1] = ", paste(v[-1], collapse = ", ")),
  paste0("v[v > 25] = ", paste(v[v > 25], collapse = ", ")),
  paste0('named["beta"] = ', named["beta"]),
  paste0("which(v == 30) = ", which(v == 30))
)
```

```text
indexing
  v[1] = 10 (first element)
  v[2:4] = 20, 30, 40
  v[-1] = 20, 30, 40, 50
  v[v > 25] = 30, 40, 50
  named["beta"] = 2
  which(v == 30) = 3
```

## Strings

Character vectors hold text. `paste()`/`paste0()` concatenate, `sprintf()`
formats, `nchar()`/`substr()`/`grepl()` inspect, and `strsplit()` splits.

```r
name <- "mars"
shout <- toupper(name)
slug <- gsub(" ", "-", tolower(shout))
words <- strsplit("interactive notebooks are fun", " ")[[1]]
joined <- paste(words, collapse = " | ")

report(
  "strings",
  paste0("name = ", sQuote(name)),
  paste0("shout = ", shout),
  paste0("slug = ", slug),
  paste0("words = ", paste(words, collapse = ", ")),
  paste0("joined = ", sQuote(joined)),
  paste0("nchar(joined) = ", nchar(joined)),
  paste0("substr(joined, 1, 10) = ", substr(joined, 1, 10))
)
```

```text
strings
  name = ‘mars’
  shout = MARS
  slug = mars
  words = interactive, notebooks, are, fun
  joined = ‘interactive | notebooks | are | fun’
  nchar(joined) = 35
  substr(joined, 1, 10) = interactiv
```

## Factors

`factor()` encodes categorical data as levels — the foundation of R's
statistical modelling. `levels()`, `table()`, and `reorder()` work with
them.

```r
sizes <- factor(c("S", "M", "L", "M", "S", "L"), levels = c("S", "M", "L"))
colors <- factor(c("red", "blue", "red", "green"))

report(
  "factors",
  paste0("sizes = ", paste(as.character(sizes), collapse = ", ")),
  paste0("levels(sizes) = ", paste(levels(sizes), collapse = ", ")),
  paste0("table(sizes) = ", paste(names(table(sizes)), table(sizes), sep = ":", collapse = " ")),
  paste0("colors = ", paste(as.character(colors), collapse = ", "))
)
```

```text
factors
  sizes = S, M, L, M, S, L
  levels(sizes) = S, M, L
  table(sizes) = S:2 M:2 L:2
  colors = red, blue, red, green
```

## Matrices and arrays

`matrix()` builds 2-D arrays; `array()` builds N-D. `dim()` sets/reads
dimensions, `t()` transposes, `%*%` multiplies, and `[i, j]` indexes.

```r
m <- matrix(1:6, nrow = 2)
colnames(m) <- c("a", "b", "c")
transpose <- t(m)
product <- m %*% t(m)
arr <- array(1:8, dim = c(2, 2, 2))

report(
  "matrices",
  paste0("m[1,] = ", paste(m[1, ], collapse = ", ")),
  paste0('m[,"b"] = ', paste(m[, "b"], collapse = ", ")),
  paste0("t(m)[1,] = ", paste(transpose[1, ], collapse = ", ")),
  paste0("m %*% t(m) = ", paste(as.vector(product), collapse = " ")),
  paste0("dim(arr) = ", paste(dim(arr), collapse = "x"))
)
```

```text
matrices
  m[1,] = 1, 3, 5
  m[,"b"] = 3, 4
  t(m)[1,] = 1, 2
  m %*% t(m) = 35 44 44 56
  dim(arr) = 2x2x2
```

## Data frames

`data.frame()` is R's table type — a named list of equal-length vectors.
`$` and `[["name"]]` access columns, `[rows, cols]` subsets, and
`str()`/`summary()` inspect.

```r
df <- data.frame(
  name = c("alpha", "beta", "gamma"),
  score = c(87, 92, 78),
  passed = c(TRUE, TRUE, FALSE),
  stringsAsFactors = FALSE
)

report(
  "data frames",
  paste0("nrow(df) = ", nrow(df), ", ncol(df) = ", ncol(df)),
  paste0("df$score = ", paste(df$score, collapse = ", ")),
  paste0('df[df$score > 80, "name"] = ', paste(df[df$score > 80, "name"], collapse = ", ")),
  paste0("mean(df$score) = ", round(mean(df$score), 2))
)
```

```text
data frames
  nrow(df) = 3, ncol(df) = 3
  df$score = 87, 92, 78
  df[df$score > 80, "name"] = alpha, beta
  mean(df$score) = 85.67
```

## Control flow

`if`/`else if`/`else`, `for`, `while`, and `repeat` cover branching and
iteration. R's `if` returns a value, so `x <- if (cond) a else b` works.

```r
grade <- function(s) {
  if (s >= 90) "A"
  else if (s >= 80) "B"
  else if (s >= 70) "C"
  else "F"
}

score <- 87
count <- 0
while (count < 3) {
  count <- count + 1
}
label <- if (score >= 60) "pass" else "fail"

report(
  "control flow",
  paste0("grade(", score, ") = ", grade(score)),
  paste0("while loop ran ", count, " times"),
  paste0("label = ", label)
)
```

```text
control flow
  grade(87) = B
  while loop ran 3 times
  label = pass
```

## The apply family

`lapply()`/`sapply()` map functions over lists/vectors, `vapply()` is the
typed version, `mapply()` iterates over multiple vectors, and
`tapply()`/`aggregate()` summarise by group.

```r
words <- c("alpha", "beta", "gamma", "delta")
squares <- sapply(1:5, function(x) x^2)
lengths <- sapply(strsplit("a bb ccc dddd", " "), length)
combined <- mapply(paste, c("x", "y"), c("1", "2"), sep = "-")

report(
  "apply family",
  paste0("sapply squares = ", paste(squares, collapse = ", ")),
  paste0("sapply lengths = ", paste(lengths, collapse = ", ")),
  paste0("mapply combined = ", paste(combined, collapse = ", ")),
  paste0("toupper(words) = ", paste(toupper(words), collapse = ", "))
)
```

```text
apply family
  sapply squares = 1, 4, 9, 16, 25
  sapply lengths = 4
  mapply combined = x-1, y-2
  toupper(words) = ALPHA, BETA, GAMMA, DELTA
```

## Functions

`function(args) { ... }` defines functions with defaults, `...` for extra
arguments, and lexical scoping. Functions are first-class objects.

```r
greet <- function(name, greeting = "Hello", punctuation = "!") {
  paste0(greeting, ", ", name, punctuation)
}

apply_twice <- function(fn, value) fn(fn(value))
shout <- function(text) toupper(text)

report(
  "functions",
  greet("Project Mars"),
  greet("Project Mars", greeting = "Hi", punctuation = "?"),
  paste0("apply_twice(shout, 'hey') = ", apply_twice(shout, "hey")),
  paste0("typeof(greet) = ", typeof(greet))
)
```

```text
functions
  Hello, Project Mars!
  Hi, Project Mars?
  apply_twice(shout, 'hey') = HEY
  typeof(greet) = closure
```

## Lists

`list()` is the general-purpose container: heterogeneous, named, and
nestable. `[[i]]` extracts elements, `$name` accesses named fields,
`lapply()` iterates.

```r
config <- list(language = "r", version = 1, kernel = "mars", tags = c("a", "b"))
mixed <- list(1, "two", TRUE, c(3, 4))

report(
  "lists",
  paste0("config$kernel = ", config$kernel),
  paste0('config[["version"]] = ', config[["version"]]),
  paste0("length(config) = ", length(config)),
  paste0("mixed[[2]] = ", mixed[[2]]),
  paste0("names(config) = ", paste(names(config), collapse = ", "))
)
```

```text
lists
  config$kernel = mars
  config[["version"]] = 1
  length(config) = 4
  mixed[[2]] = two
  names(config) = language, version, kernel, tags
```

## Environments and scoping

R functions have lexical scope: they see variables from where they were
_defined_. `new.env()` creates environments, `assign()`/`get()` read and
write them.

```r
base <- 10
adder <- function(x) x + base

local_env <- new.env()
assign("secret", 42, envir = local_env)

report(
  "environments",
  paste0("adder(5) = ", adder(5), " (sees base = ", base, ")"),
  paste0("get('secret', envir = local_env) = ", get("secret", envir = local_env)),
  paste0("exists('secret', envir = local_env) = ", exists("secret", envir = local_env))
)
```

```text
environments
  adder(5) = 15 (sees base = 10)
  get('secret', envir = local_env) = 42
  exists('secret', envir = local_env) = TRUE
```

## Errors and conditions

`stop()` raises errors, `warning()` warns, `message()` informs.
`tryCatch()` handles errors, `try()` returns try-error objects, and
`withCallingHandlers()` catches conditions.

```r
parse_int <- function(text) {
  tryCatch(
    {
      value <- suppressWarnings(as.integer(text))
      if (is.na(value)) stop("not an integer")
      value
    },
    error = function(e) paste0("not a number: ", conditionMessage(e))
  )
}

results <- sapply(c("42", "3.14", "mars", ""), parse_int)

report(
  "errors",
  paste0("parse_int('42') = ", parse_int("42")),
  paste0("parse_int('mars') = ", parse_int("mars")),
  paste0("tryCatch results = ", paste(results, collapse = " | "))
)
```

```text
errors
  parse_int('42') = 42
  parse_int('mars') = not a number: not an integer
  tryCatch results = 42 | 3 | not a number: not an integer | not a number: not an integer
```

## Statistics and modelling

Base R's `stats` package does real statistics: `mean`, `sd`, `cor`,
`t.test`, and `lm()` for linear models with `summary()`.

```r
set.seed(42)
x <- 1:20
y <- 2 * x + rnorm(20, sd = 3)
fit <- lm(y ~ x)

report(
  "statistics",
  paste0("mean(y) = ", round(mean(y), 2), ", sd(y) = ", round(sd(y), 2)),
  paste0("cor(x, y) = ", round(cor(x, y), 4)),
  paste0("lm slope = ", round(coef(fit)[2], 4), " (true = 2)"),
  paste0("lm intercept = ", round(coef(fit)[1], 4))
)
```

```text
statistics
  mean(y) = 21.58, sd(y) = 11.07
  cor(x, y) = 0.943
  lm slope = 1.7641 (true = 2)
  lm intercept = 3.0531
```

## Packages

`library()`/`require()` load packages; `install.packages()` installs them
from CRAN. Base + recommended packages (`stats`, `utils`, `datasets`,
`graphics`, `grDevices`, `grid`, `methods`, `splines`, `tcltk`, `tools`,
`utils`) cover most needs.

```r
library(stats)
library(utils)

report(
  "packages",
  paste0("R.version.string = ", R.version.string),
  paste0("sessionInfo()$R.version = ", sessionInfo()$R.version$version.string),
  paste0("rownames(installed.packages())[1:3] = ", paste(head(rownames(installed.packages()), 3), collapse = ", "))
)
```

```text
packages
  R.version.string = R version 4.6.2 (2026-10-29)
  sessionInfo()$R.version = R version 4.6.2 (2026-10-29)
  rownames(installed.packages())[1:3] = cli, cpp11, dplyr
```

## Recap

You have seen the core of R:

- atomic vectors, factors, matrices, data frames, lists
- vectorized arithmetic and subsetting
- `if`/`for`/`while`, `lapply`/`sapply`/`mapply`
- functions, environments, scoping
- errors and conditions, statistics, packages

Everything ran in one persistent session — variables defined early are
still here.

```r
sample <- sapply(1:5, function(n) n^2)
report(
  "recap",
  paste0("language = ", language),
  paste0("sum(numbers) = ", sum(numbers)),
  paste0("sample squares = ", paste(sample, collapse = ", ")),
  paste0("config$kernel = ", config$kernel)
)
```

```text
recap
  language = R
  sum(numbers) = 15
  sample squares = 1, 4, 9, 16, 25
  config$kernel = mars
```

## Why Project Mars is thinking about R

Project Mars's document model was designed to be language-agnostic from the start: a notebook is prose, code cells, and outputs, and the metadata declares which language the code is written in. Supporting R is a natural extension of that design, not a bolt-on.

The case for R in Project Mars is the same case as Python: there is a large community of people whose data lives in R, whose models live in R, and whose notebooks currently force them into Jupyter. Giving them a first-class R runtime — with the same persistent sessions, rich outputs, and `.mars` reproducibility — means Project Mars serves the whole data science community, not just the Rust part of it.

Rust remains Project Mars's primary language. But a notebook platform that only speaks one language is a tool with a ceiling. R is the next language on that list, and the architecture is already shaped to accept it.
