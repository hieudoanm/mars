---
title: 'Python: The Data Science Standard'
description: 'Python became the language of data science almost by accident. Here is why it won, what it costs, and why it still matters.'
author: 'Project Mars Team'
date: '2026-11-07'
order: 4
tags: ['python', 'data-science', 'ecosystem', 'history', 'mars']
---

# Why Python?

Python was not designed for data science. It was designed in the late 1980s as a general-purpose scripting language — readable, batteries-included, friendly to beginners. It became the default language for scientific computing anyway, and the reasons say a lot about what people actually need from a tool.

## Set up the Python runtime

Python cells need `python3` (3.10 or newer) on your PATH:

```bash
brew install python                  # macOS
sudo apt install python3 python3-venv python3-pip   # Debian / Ubuntu
sudo dnf install python3 python3-pip # Fedora
sudo pacman -S python python-pip     # Arch Linux
winget install Python.Python.3       # Windows
```

Verify with `python3 --version`, or run `mars notebook doctor`. Packages for a notebook go through `%pip install …` inside a cell — no environment setup needed.

## Readability as a feature

Python's most famous design choice is that it uses whitespace for structure. There are no curly braces, no `end` keywords, no semicolons. A function looks like what it does:

```python
def moving_average(values, window):
    totals = []
    for i in range(len(values)):
        chunk = values[max(0, i - window + 1) : i + 1]
        totals.append(sum(chunk) / len(chunk))
    return totals

print(moving_average([1, 2, 3, 4], 2))
```

```text
[1.0, 1.5, 2.5, 3.5]
```

For a language people read as much as they write — in notebooks, in tutorials, in code review — that matters more than it looks. Python lowered the barrier to entry so far that "I can read this" became "I can write this."

## The ecosystem did the rest

A language is only as useful as its libraries, and Python's ecosystem compounded over three decades:

- **NumPy** made array math fast by pushing the hot loops into C.
- **pandas** made tabular data feel like a first-class object.
- **scikit-learn, PyTorch, TensorFlow** made machine learning accessible to people who are not compiler engineers.
- **Jupyter** gave all of it an interactive home.

Each layer made the next one easier to adopt. By the time a serious alternative appeared, Python had a decade of tutorials, Stack Overflow answers, and institutional knowledge behind it.

## What Python costs

The same properties that made Python approachable create real structural costs:

- **The interpreter.** Python executes bytecode through a virtual machine. A tight loop in pure Python is slow — so slow that numerical code quietly delegates to C extensions. The "Python" in a data science stack is often a thin orchestration layer over native code.
- **The GIL.** The Global Interpreter Lock means only one thread executes Python bytecode at a time. Parallelism requires multiprocessing (with its own memory and serialization costs) or a different runtime entirely.
- **Dynamic typing.** Types are checked at runtime, so a wrong assumption surfaces as an exception mid-analysis — often after expensive computation has already run.
- **Dependency weight.** A "simple" Python environment is rarely simple. Versions conflict, binaries need compiling, and reproducing someone else's analysis means reproducing their entire environment.

None of this made Python a bad choice — it made it a _specific_ choice, optimized for approachability and ecosystem breadth rather than raw performance or deployment simplicity.

## Try it in Project Mars

Python cells in Mars run in a **persistent interpreter session**: bindings survive across cells, the last expression of each cell is displayed automatically, and `display()` publishes MIME bundles for rich output. `%pip install …` adds packages, `!command` escapes to the shell, and `input()` asks the kernel for a line.

This notebook keeps state between cells — `sepal_lengths` defined here is still available in the next cell:

```python
# One shared session: this binding is visible to every later cell.
sepal_lengths = [5.1, 4.9, 4.7, 4.6, 5.0]
species = ["setosa"] * len(sepal_lengths)

mean_sepal = sum(sepal_lengths) / len(sepal_lengths)
mean_sepal
```

```text
4.86
```

```python
# Later cell — the earlier bindings are still here.
f"{species[0]}: mean sepal length = {mean_sepal:.2f} cm over {len(sepal_lengths)} flowers"
```

```text
'setosa: mean sepal length = 4.86 cm over 5 flowers'
```

```python
# display() publishes MIME bundles; rich objects can define _repr_html_.
display({
    "text/plain": "mean sepal length = 4.86 cm",
    "text/html": "<b>mean sepal length = 4.86 cm</b>",
}, raw=True)
```

<b>mean sepal length = 4.86 cm</b>

## Python basics

A guided tour of the core syntax — variables, control flow, functions, and the standard library. Every cell runs live in this notebook, in order.

## Your first code cell

The next cell defines a tiny `report()` helper that prints labelled output.
It stays available to every later cell, just like a function defined at the
top of a script.

```python
def report(title, *lines):
    print(title)
    for line in lines:
        print("  " + str(line))

report("Project Mars Python kernel is alive", "python", "shared session")
```

```text
Project Mars Python kernel is alive
  python
  shared session
```

## Variables and types

Python is dynamically typed: names bind to objects, and types are inferred.
The built-in scalar types are `int`, `float`, `str`, `bool`, and `None`.

```python
language = "Python"
year = 2026
pi = 3.141592653589793
is_fun = True
nothing = None

report(
    "variables",
    f"language = {language} ({type(language).__name__})",
    f"year = {year} ({type(year).__name__})",
    f"pi = {pi} ({type(pi).__name__})",
    f"is_fun = {is_fun} ({type(is_fun).__name__})",
    f"nothing = {nothing} ({type(nothing).__name__})",
)
```

```text
variables
  language = Python (str)
  year = 2026 (int)
  pi = 3.141592653589793 (float)
  is_fun = True (bool)
  nothing = None (NoneType)
```

## Operators and arithmetic

Python has the usual arithmetic operators plus `//` (floor division), `%`
(modulo), `**` (power), and `@` (matrix multiply for libraries like NumPy).
Comparisons return `bool`, and `and`/`or`/`not` work on truthiness.

```python
a = 17
b = 5

report(
    "arithmetic",
    f"{a} + {b} = {a + b}",
    f"{a} - {b} = {a - b}",
    f"{a} * {b} = {a * b}",
    f"{a} / {b} = {a / b}  (true division -> float)",
    f"{a} // {b} = {a // b}  (floor division)",
    f"{a} % {b} = {a % b}  (remainder)",
    f"{a} ** {b} = {a ** b}  (power)",
    f"{a} > {b} and {b} > 0 -> {a > b and b > 0}",
    f"not is_fun -> {not is_fun}",
)
```

```text
arithmetic
  17 + 5 = 22
  17 - 5 = 12
  17 * 5 = 85
  17 / 5 = 3.4  (true division -> float)
  17 // 5 = 3  (floor division)
  17 % 5 = 2  (remainder)
  17 ** 5 = 1419857  (power)
  17 > 5 and 5 > 0 -> True
  not is_fun -> False
```

## Strings

Strings are immutable sequences of characters. f-strings (`f"..."`) are the
idiomatic way to interpolate values, and strings have a rich set of methods
for searching, splitting, replacing, and formatting.

```python
name = "mars"
shout = name.upper()
slug = shout.lower().replace(" ", "-")
words = "interactive notebooks are fun".split()
joined = " | ".join(words)

report(
    "strings",
    f"name = {name!r}",
    f"shout = {shout!r}",
    f"slug = {slug!r}",
    f"words = {words}",
    f"joined = {joined!r}",
    f"count of 'o' in joined: {joined.count('o')}",
    f"first 10 chars: {joined[:10]!r}",
)
```

```text
strings
  name = 'mars'
  shout = 'MARS'
  slug = 'mars'
  words = ['interactive', 'notebooks', 'are', 'fun']
  joined = 'interactive | notebooks | are | fun'
  count of 'o' in joined: 3
  first 10 chars: 'interactiv'
```

## Lists

`list` is Python's workhorse mutable sequence. Lists are ordered,
heterogeneous, and support indexing, slicing, `append`, `extend`, `insert`,
`pop`, `remove`, and `sort`.

```python
numbers = [1, 2, 3, 4, 5]
numbers.append(6)
numbers.extend([7, 8])
evens = [n for n in numbers if n % 2 == 0]
squared = [n * n for n in numbers]
first_three = numbers[:3]
last = numbers.pop()

report(
    "lists",
    f"numbers = {numbers}",
    f"len = {len(numbers)}",
    f"sum = {sum(numbers)}",
    f"evens = {evens}",
    f"squared = {squared}",
    f"first_three = {first_three}",
    f"popped = {last}",
)
```

```text
lists
  numbers = [1, 2, 3, 4, 5, 6, 7]
  len = 7
  sum = 28
  evens = [2, 4, 6, 8]
  squared = [1, 4, 9, 16, 25, 36, 49, 64]
  first_three = [1, 2, 3]
  popped = 8
```

## Tuples, dicts, and sets

- `tuple` — immutable ordered sequence, often used for fixed records.
- `dict` — hash map from keys to values; preserves insertion order.
- `set` — unordered collection of unique hashable items.

```python
point = (3, 4)
config = {"language": "python", "version": 3, "kernel": "mars"}
unique = {1, 2, 2, 3, 3, 3}
lookup = dict(alpha=1, beta=2)
lookup["gamma"] = 3

report(
    "collections",
    f"point = {point}, unpacked x,y = {point[0]},{point[1]}",
    f"config['kernel'] = {config['kernel']!r}",
    f"config.get('missing', 'fallback') = {config.get('missing', 'fallback')!r}",
    f"unique = {sorted(unique)}",
    f"lookup keys = {sorted(lookup)}",
    f"lookup['beta'] = {lookup['beta']}",
)
```

```text
collections
  point = (3, 4), unpacked x,y = 3,4
  config['kernel'] = 'mars'
  config.get('missing', 'fallback') = 'fallback'
  unique = [1, 2, 3]
  lookup keys = ['alpha', 'beta', 'gamma']
  lookup['beta'] = 2
```

## Control flow

`if`/`elif`/`else`, `for`, `while`, and the conditional expression
`x if cond else y` cover branching and iteration. There is no `switch`;
use `if`/`elif` chains or dict dispatch.

```python
score = 87

def grade(s):
    if s >= 90:
        return "A"
    elif s >= 80:
        return "B"
    elif s >= 70:
        return "C"
    else:
        return "F"

count = 0
while count < 3:
    count += 1

label = "pass" if score >= 60 else "fail"

report(
    "control flow",
    f"grade({score}) = {grade(score)}",
    f"while loop ran {count} times",
    f"label = {label!r}",
)
```

```text
control flow
  grade(87) = B
  while loop ran 3 times
  label = 'pass'
```

## Functions

`def` creates functions with positional, keyword, default, `*args`, and
`**kwargs` parameters. Functions are first-class objects: they can be
passed, returned, stored, and decorated. Docstrings document them.

```python
def greet(name, greeting="Hello", punctuation="!", **extra):
    '''Return a greeting; extra kwargs are ignored for now.'''
    return f"{greeting}, {name}{punctuation}"

def apply_twice(fn, value):
    return fn(fn(value))

def shout(text):
    return text.upper()

report(
    "functions",
    greet("Project Mars"),
    greet("Project Mars", greeting="Hi", punctuation="?"),
    f"apply_twice(shout, 'hey') = {apply_twice(shout, 'hey')!r}",
    f"greet.__doc__ = {greet.__doc__!r}",
)
```

```text
functions
  Hello, Project Mars!
  Hi, Project Mars?
  apply_twice(shout, 'hey') = 'HEY'
  greet.__doc__ = 'Return a greeting; extra kwargs are ignored for now.'
```

## Lambdas and comprehensions

`lambda` makes small anonymous functions. Comprehensions build collections
in one expression: `[expr for x in it if cond]`, plus dict and set
variants.

```python
words = ["alpha", "beta", "gamma", "delta"]
lengths = {w: len(w) for w in words}
long_words = {w for w in words if len(w) > 4}
square = lambda x: x * x
nested = [(x, y) for x in range(3) for y in range(3) if x != y]

report(
    "comprehensions",
    f"lengths = {lengths}",
    f"long_words = {sorted(long_words)}",
    f"square(9) = {square(9)}",
    f"pairs = {nested}",
)
```

```text
comprehensions
  lengths = {'alpha': 5, 'beta': 4, 'gamma': 5, 'delta': 5}
  long_words = ['alpha', 'delta', 'gamma']
  square(9) = 81
  pairs = [(0, 1), (0, 2), (1, 0), (1, 2), (2, 0), (2, 1)]
```

## Exceptions

Errors raise exceptions. `try`/`except`/`else`/`finally` handles them;
`raise` re-raises or creates new ones. Catch specific exceptions, not bare
`except`.

```python
def parse_int(text):
    try:
        return int(text)
    except ValueError as exc:
        return f"not a number: {exc}"

results = []
for value in ["42", "3.14", "mars", ""]:
    results.append(f"{value!r} -> {parse_int(value)!r}")

try:
    risky = 1 / 0
except ZeroDivisionError as exc:
    report(
        "exceptions",
        *results,
        f"1/0 raised {type(exc).__name__}: {exc}",
    )
```

```text
exceptions
  '42' -> 42
  '3.14' -> "not a number: invalid literal for int() with base 10: '3.14'"
  'mars' -> "not a number: invalid literal for int() with base 10: 'mars'"
  '' -> "not a number: invalid literal for int() with base 10: ''"
  1/0 raised ZeroDivisionError: division by zero
```

## Classes

`class` defines types with `__init__`, methods, and attributes. Python uses
duck typing and convention-based "dunder" methods (`__repr__`, `__len__`,
`__eq__`, ...) for nice behaviour.

```python
class Notebook:
    def __init__(self, title, cells=None):
        self.title = title
        self.cells = cells if cells is not None else []

    def add(self, source):
        self.cells.append(source)
        return len(self.cells)

    def __len__(self):
        return len(self.cells)

    def __repr__(self):
        return f"Notebook({self.title!r}, {len(self)} cells)"

nb = Notebook("Demo")
nb.add("x = 1")
nb.add("x + 1")

report(
    "classes",
    repr(nb),
    f"len(nb) = {len(nb)}",
    f"nb.cells = {nb.cells}",
)
```

```text
classes
  Notebook('Demo', 2 cells)
  len(nb) = 2
  nb.cells = ['x = 1', 'x + 1']
```

## Modules and imports

The standard library is large. `import module` binds the module;
`from module import name` binds names directly. Common modules: `math`,
`json`, `collections`, `itertools`, `functools`, `datetime`, `pathlib`,
`re`.

```python
import math
import json
from collections import Counter, defaultdict
from itertools import islice, chain
from functools import reduce
from datetime import date

counter = Counter("mississippi")
groups = defaultdict(list)
for word in ["a", "bb", "ccc", "dd"]:
    groups[len(word)].append(word)
first_five_primes = list(islice((n for n in range(2, 100) if all(n % p for p in range(2, int(n**0.5) + 1))), 5))
total = reduce(lambda acc, n: acc + n, [1, 2, 3, 4, 5], 0)

report(
    "modules",
    f"math.factorial(6) = {math.factorial(6)}",
    f"math.gcd(48, 36) = {math.gcd(48, 36)}",
    f"Counter('mississippi') = {dict(counter)}",
    f"groups = {dict(groups)}",
    f"first five primes = {first_five_primes}",
    f"reduce sum = {total}",
    f"json.dumps({{'a': 1}}) = {json.dumps({'a': 1})}",
    f"today = {date.today()}",
)
```

```text
modules
  math.factorial(6) = 720
  math.gcd(48, 36) = 12
  Counter('mississippi') = {'m': 1, 'i': 4, 's': 4, 'p': 2}
  groups = {1: ['a'], 2: ['bb', 'dd'], 3: ['ccc']}
  first five primes = [2, 3, 5, 7, 11]
  reduce sum = 15
  json.dumps({'a': 1}) = {"a": 1}
  today = 2026-11-30
```

## Iterators and generators

Iterables can be consumed lazily. `iter()`/`next()` drive an iterator, and
a function containing `yield` is a generator — memory-efficient pipelines.

```python
def countdown(n):
    while n > 0:
        yield n
        n -= 1

def running_total(values):
    total = 0
    for v in values:
        total += v
        yield total

it = iter([10, 20, 30])
first_two = list(islice(countdown(5), 2))
totals = list(running_total([1, 2, 3, 4]))

report(
    "generators",
    f"next(it) x3 = {[next(it) for _ in range(3)]}",
    f"countdown(5) first two = {first_two}",
    f"running totals = {totals}",
)
```

```text
generators
  next(it) x3 = [10, 20, 30]
  countdown(5) first two = [5, 4]
  running totals = [1, 3, 6, 10]
```

## Standard-library tour

A few more everyday tools: `pathlib` for paths, `re` for regular
expressions, `statistics` for quick stats, `random` for randomness, and
`textwrap`/`string` for text.

```python
import random
import re
import statistics
import string
from pathlib import Path

random.seed(42)
words = re.findall(r"[a-z]+", "Project Mars notebooks are fun, really!")
path = Path("/tmp/mars-demo") / "notebook.mars"
letters = "".join(random.choices(string.ascii_lowercase, k=8))
values = [random.randint(1, 100) for _ in range(20)]

report(
    "stdlib",
    f"re.findall -> {words}",
    f"path.name = {path.name!r}, suffix = {path.suffix!r}",
    f"random letters = {letters!r}",
    f"statistics.mean(values) = {statistics.mean(values):.2f}",
    f"statistics.stdev(values) = {statistics.stdev(values):.2f}",
)
```

```text
stdlib
  re.findall -> ['roject', 'ars', 'notebooks', 'are', 'fun', 'really']
  path.name = 'notebook.mars', suffix = '.mars'
  random letters = 'qahftrxc'
  statistics.mean(values) = 48.40
  statistics.stdev(values) = 29.86
```

## Recap

You have seen the core of Python:

- dynamic typing with `int`, `float`, `str`, `bool`, `None`
- `list`, `tuple`, `dict`, `set`
- `if`/`for`/`while`, functions, lambdas, comprehensions
- exceptions, classes, modules, generators
- everyday standard-library tools

Everything ran in one persistent session — variables defined early are
still here.

```python
# Everything still works: language, numbers, squared, and the notebook helper.
sample = [n * n for n in range(1, 6)]
report(
    "recap",
    f"language = {language}",
    f"sum(numbers) = {sum(numbers)}",
    f"sample squares = {sample}",
    f"config = {config}",
)
```

```text
recap
  language = Python
  sum(numbers) = 28
  sample squares = [1, 4, 9, 16, 25]
  config = {'language': 'python', 'version': 3, 'kernel': 'mars'}
```

## Where Project Mars fits

Project Mars does not ask you to leave Python behind. It imports and exports `.ipynb` notebooks, so existing Python work keeps working. What Project Mars offers is a notebook where the _code itself_ is compiled Rust — for the cells where you want native speed, memory safety, and a single reproducible binary.

Python earned its place as the glue of data science. Project Mars is for the parts that deserve a sharper tool.
