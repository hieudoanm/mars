---
title: 'Plotly vs plotly: Interactive Visualization Libraries'
description: "Compare Python's Plotly with Rust's plotly for interactive, publication-quality charts in notebook environments."
author: 'Project Mars Team'
date: '2026-11-14'
order: 19
tags: ['data-science', 'plotly', 'rust', 'python', 'interactive', 'mars']
---

# Plotly vs plotly: Interactive Charts Compared

Plotly is widely used for interactive, shareable visualizations in Python. The Rust **`plotly`** crate provides a similar path to interactive charts, helping notebook users explore data visually and communicate results clearly.

## What Plotly does

Plotly provides an interactive charting ecosystem:

- **Interactive charts** (line, scatter, bar, pie, 3D plots)
- **Hover tooltips** and zoom/pan capabilities
- **Web-based rendering** via HTML/JavaScript
- **Export** to PNG, SVG, and PDF
- **Dash integration** for building dashboards
- **Collaborative sharing** via Plotly Cloud

It became the default library for interactive visualization in Python, especially for dashboards and exploratory analysis.

## What plotly brings to Rust

**`plotly`** is a Rust library for creating interactive charts:

- **Chart types**: line, scatter, bar, pie, heatmap, 3D
- **Interactive features**: zoom, pan, hover tooltips
- **HTML/JS rendering** for web deployment
- **Export** to static images
- **Type-safe** chart construction
- **Native performance** without Python overhead

The key difference: plotly generates interactive charts from Rust code and renders them in web browsers, combining Rust's performance with Plotly's interactivity.

## Comparison

| Feature       | Plotly (Python)                   | plotly (Rust)             |
| ------------- | --------------------------------- | ------------------------- |
| Line plot     | `fig = px.line(df, x='x', y='y')` | `Plot::new().line(x, y)`  |
| Interactivity | Zoom, pan, hover tooltips         | Zoom, pan, hover tooltips |
| Rendering     | HTML/JavaScript                   | HTML/JavaScript           |
| Type safety   | Runtime                           | Compile-time              |
| Performance   | Python + JavaScript               | Rust + JavaScript         |
| Integration   | pandas, NumPy, Dash, etc.         | ndarray, polars, etc.     |

## Example: Plotly

```python
import plotly.express as px

df = px.data.iris()
fig = px.scatter(df, x='sepal_width', y='sepal_length', color='species')
fig
```

<div>                        
                        <div></div>                    </div>

## Example: plotly

```rust
// The Rust plotly crate builds the same Plotly.js JSON spec, typed.
use plotly::{Bar, Histogram, Layout, Plot, Scatter, Scatter3D, Traces};
use plotly::common::Mode;
use plotly::layout::Frame;

let mut plot = Plot::new();
plot.add_trace(Scatter::new(vec![1, 2, 3, 4], vec![10, 15, 13, 17]));
plot.set_layout(Layout::new().title("quick plot"));
plot.to_json()
```

```text
"{\"data\":[{\"type\":\"scatter\",\"x\":[1,2,3,4],\"y\":[10,15,13,17]}],\"layout\":{\"title\":{\"text\":\"quick plot\"}},\"config\":{},\"frames\":null}"
```

# Plotly basics

```python
# plotly.express: one call turns a DataFrame into a figure.
import plotly.express as px

df = px.data.tips()
fig = px.scatter(df, x="total_bill", y="tip", color="sex",
                 size="size", hover_data=["day", "time"])
fig
```

<div>                        
                        <div></div>                    </div>

```python
# Line, bar, and histogram charts through the express API.
import plotly.express as px

tips = px.data.tips()
line = px.line(tips.groupby("day", as_index=False)["total_bill"].mean(),
               x="day", y="total_bill", title="avg bill by day")
bar = px.bar(tips.groupby("day", as_index=False)["tip"].sum(),
             x="day", y="tip", title="total tips by day")
hist = px.histogram(tips, x="total_bill", nbins=20, title="bill distribution")
line; bar; hist
```

<div>                        
                        <div></div>                    </div>

```python
# make_subplots + graph_objects for multi-panel figures.
import plotly.graph_objects as go
from plotly.subplots import make_subplots
import numpy as np

fig = make_subplots(rows=1, cols=2, subplot_titles=("line", "scatter"))
x = np.linspace(0, 4 * np.pi, 100)
fig.add_trace(go.Scatter(x=x, y=np.sin(x), name="sin"), row=1, col=1)
rng = np.random.default_rng(0)
fig.add_trace(go.Scatter(x=rng.random(30), y=rng.random(30),
                         mode="markers", name="noise"), row=1, col=2)
fig.update_layout(height=350)
fig
```

<div>                        
                        <div></div>                    </div>

```python
# 3D and geographic traces extend the same trace API.
import plotly.express as px

iris = px.data.iris()
fig = px.scatter_3d(iris, x="sepal_length", y="sepal_width",
                    z="petal_width", color="species")
fig
```

<div>                        
                        <div></div>                    </div>

```python
# Animation: gapminder frames play as a slideshow.
import plotly.express as px

gap = px.data.gapminder().query("continent == 'Oceania'")
fig = px.scatter(gap, x="gdpPercap", y="lifeExp",
                 animation_frame="year", animation_group="country",
                 size="pop", color="country", log_x=True,
                 range_x=[100, 100000], range_y=[25, 90])
fig
```

<div>                        
                        <div></div>                    </div>

```python
# Theming and interactivity: templates, hover, zoom, and select.
import plotly.express as px

df = px.data.iris()
fig = px.scatter(df, x="sepal_width", y="sepal_length", color="species",
                 template="plotly_dark", size="petal_width",
                 hover_data={"species": True, "petal_length": ":.1f"})
fig.update_traces(marker=dict(size=10, opacity=0.7))
fig.update_layout(xaxis_title="sepal width (cm)",
                  yaxis_title="sepal length (cm)")
fig
```

<div>                        
                        <div></div>                    </div>

# plotly (Rust) basics

```rust
// Traces: Scatter, Bar, Histogram, Scatter3D — all serialize to Plotly.js JSON.

let mut plot = Plot::new();
plot.add_trace(
    Scatter::new(vec![1, 2, 3, 4], vec![10, 15, 13, 17])
        .name("trace1")
        .mode(Mode::Markers),
);
plot.add_trace(
    Scatter::new(vec![2, 3, 4, 5], vec![16, 5, 11, 9])
        .name("trace2")
        .mode(Mode::Lines),
);
plot.set_layout(Layout::new().title("two traces"));
plot.data().len()
```

```text
2
```

```rust
// Bar and Histogram traces take the same (x, y) shape.
let mut plot = Plot::new();
plot.add_trace(Bar::new(vec!["a", "b", "c", "d"], vec![3, 7, 5, 9]));
plot.add_trace(Histogram::new(vec![2, 3, 3, 4, 5, 5, 5, 6, 7, 8, 8, 9]));
plot.set_layout(Layout::new().title("bars + histogram"));
plot.to_json().len()
```

```text
185
```

```rust
// Layout controls title and axis labels; to_json emits the figure spec.
let mut plot = Plot::new();
plot.add_trace(Scatter::new(vec![0.0, 1.0, 2.0], vec![0.0, 1.0, 0.5]));
plot.set_layout(Layout::new().title("styled scatter"));
plot.to_json()
```

```text
"{\"data\":[{\"type\":\"scatter\",\"x\":[0.0,1.0,2.0],\"y\":[0.0,1.0,0.5]}],\"layout\":{\"title\":{\"text\":\"styled scatter\"}},\"config\":{},\"frames\":null}"
```

```rust
// Scatter3D covers the third dimension with the same builder pattern.
let mut plot = Plot::new();
plot.add_trace(Scatter3D::new(
    vec![1.0, 2.0, 3.0, 4.0],
    vec![10.0, 15.0, 13.0, 17.0],
    vec![5.0, 8.0, 2.0, 9.0],
));
plot.set_layout(Layout::new().title("3d scatter"));
plot.data().len()
```

```text
1
```

```rust
// Frames animate traces: each frame carries its own data snapshot.

let mut plot = Plot::new();
plot.add_trace(
    Scatter::new(vec![1, 2, 3], vec![1, 4, 2])
        .mode(Mode::Lines)
        .name("wave"),
);
let mut traces = Traces::new();
traces.push(
    Scatter::new(vec![1, 2, 3], vec![2, 3, 1])
        .mode(Mode::Lines)
        .name("wave"),
);
let frame = Frame::new().name("f1").data(traces);
plot.add_frame(frame);
plot.frame_count()
```

```text
1
```

```rust
// to_html wraps the spec in a standalone document; to_inline_html embeds
// just the div + script for notebook pages.
let mut plot = Plot::new();
plot.add_trace(Scatter::new(vec![1, 2, 3, 4], vec![4, 1, 3, 2]));
plot.set_layout(Layout::new().title("inline html"));
let html = plot.to_inline_html(None);
html.len()
```

```text
308
```

## When to use each

- **Plotly** in Python when you need interactive charts, Dash integration, or want to share visualizations via Plotly Cloud.
- **plotly** in Rust when you need interactive charts with type safety and want to avoid the Python interpreter overhead.

## Try it in Project Mars

Both ecosystems share one `.mars` document: Python cells run in a persistent interpreter, Rust cells on the replay runtime with `// :dep` Cargo dependencies — variables persist across cells within each language's own session.

Interactive charts start as data — build the series once per language, renderers take it from there:

```python
# Plotly side: express API, figure captured as output.
import plotly.express as px
import pandas as pd

df = pd.DataFrame({"x": [1, 2, 3, 4], "y": [2, 1, 4, 3]})
fig = px.line(df, x="x", y="y", title="trend")
fig
```

<div>                        
                        <div></div>                    </div>

```rust
// Rust side: the same series as a Plotly.js figure embedded as HTML.
let mut plot = Plot::new();
plot.add_trace(Scatter::new(vec![1, 2, 3, 4], vec![2, 1, 4, 3]).mode(Mode::Lines));
plot.set_layout(Layout::new().title("trend"));
let html = plot.to_inline_html(None);
mars_display_html(&html);
format!("{} bytes of plotly.js figure", html.len())
```

```text
"317 bytes of plotly.js figure"
```

<div></div>

## How Project Mars supports both

Project Mars supports both Plotly versions in their respective language runtimes:

- **Python cells** can use Plotly with HTML output rendering
- **Rust cells** can use plotly via Cargo dependencies with HTML output
- Both can coexist in the same `.mars` notebook
- Interactive chart outputs render as HTML MIME bundles in the notebook

Start with the [getting started guide](/docs/getting-started) to explore Plotly in Project Mars notebooks.
