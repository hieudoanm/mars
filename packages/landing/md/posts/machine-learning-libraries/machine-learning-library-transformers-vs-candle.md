---
title: 'Transformers vs candle: HuggingFace Models in Pure Rust'
description: "Compare Python's Transformers with Rust's candle for running pretrained HuggingFace transformer models without a Python runtime."
author: 'Project Mars Team'
date: '2026-11-14'
order: 32
tags: ['machine-learning', 'transformers', 'candle', 'rust', 'python', 'nlp', 'mars']
---

# Transformers vs candle: HuggingFace Models in Pure Rust

HuggingFace **Transformers** is the standard way to run BERT and friends — `pipeline()` gives you sentiment analysis in three lines. **`candle`** is HuggingFace's own pure-Rust ML framework: `candle-transformers` implements the same architectures and reads the same `model.safetensors` weights, with `tokenizers` providing the identical tokenizer — no Python, no LibTorch.

This notebook runs **the same DistilBERT-SST2 sentiment model** on both sides.

## Python: the sentiment pipeline

```python
import os
os.environ["USE_TF"]="0"  # python3.13 TF build is broken; force torch backend
from transformers import pipeline

# First run downloads distilbert-base-uncased-finetuned-sst-2-english (~260MB).
classifier = pipeline("sentiment-analysis",
                      model="distilbert-base-uncased-finetuned-sst-2-english")

texts = [
    "I absolutely loved this movie, it was fantastic!",
    "The plot was predictable and the acting was wooden.",
    "An okay film, nothing special but not bad either.",
]
for text, result in zip(texts, classifier(texts)):
    print(f"{result['label']:>8} ({result['score']:.3f})  {text[:50]}")
```

```text
POSITIVE (1.000)  I absolutely loved this movie, it was fantastic!
NEGATIVE (1.000)  The plot was predictable and the acting was wooden
POSITIVE (0.992)  An okay film, nothing special but not bad either.
```

```text
[stderr]
Device set to use mps:0
```

## Python: tokenizer + model directly

```python
import os
os.environ["USE_TF"]="0"
from transformers import AutoTokenizer, AutoModelForSequenceClassification
import torch

name = "distilbert-base-uncased-finetuned-sst-2-english"
tokenizer = AutoTokenizer.from_pretrained(name)
model = AutoModelForSequenceClassification.from_pretrained(name)
model.eval()

text = "This restaurant was absolutely wonderful!"
inputs = tokenizer(text, return_tensors="pt", truncation=True, max_length=512)
with torch.no_grad():
    logits = model(**inputs).logits
probs = torch.softmax(logits, dim=-1)[0]
print("neg:", round(probs[0].item(), 4), "pos:", round(probs[1].item(), 4))
print("tokens:", tokenizer.convert_ids_to_tokens(inputs["input_ids"][0])[:10])
```

```text
neg: 0.0001 pos: 0.9999
tokens: ['[CLS]', 'this', 'restaurant', 'was', 'absolutely', 'wonderful', '!', '[SEP]']
```

## Rust: download the same HF model

```rust
use candle_core::{DType, Device, Tensor, D};
use candle_nn::{VarBuilder, Module, linear, ops::softmax};
use candle_transformers::models::distilbert::{Config, DistilBertModel};
use hf_hub::api::sync::Api;
use tokenizers::Tokenizer;

// Same repo Transformers used — hf-hub caches under ~/.cache/huggingface.
let api = Api::new().unwrap();
let repo = api.model("distilbert/distilbert-base-uncased-finetuned-sst-2-english".to_string());
let cfg_path = repo.get("config.json").unwrap();
let tok_path = repo.get("onnx/tokenizer.json").unwrap();
let weights_path = repo.get("model.safetensors").unwrap();

let config: Config = serde_json::from_str(&std::fs::read_to_string(cfg_path).unwrap()).unwrap();
let tokenizer = Tokenizer::from_file(tok_path).unwrap();
let device = Device::Cpu;

// VarBuilder memory-maps the safetensors file — same weights, zero copy.
let vb = unsafe { VarBuilder::from_mmaped_safetensors(&[weights_path], DType::F32, &device) }.unwrap();
let model = DistilBertModel::load(vb.clone(), &config).unwrap();
// The classification head: CLS -> pre_classifier -> ReLU -> classifier.
let pre_classifier = linear(config.dim, config.dim, vb.pp("pre_classifier")).unwrap();
let classifier = linear(config.dim, 2, vb.pp("classifier")).unwrap();
println!("__MARS_RESULT__={:?}", "model + heads loaded");
```

```text
"model + heads loaded"
```

## Rust: run inference

```rust
// Tokenize one text, run the encoder, score the CLS token.
let text = "This restaurant was absolutely wonderful!";
let ids = tokenizer.encode(text, true).unwrap().get_ids().to_vec();
let input_ids = Tensor::new(ids.as_slice(), &device).unwrap().unsqueeze(0).unwrap();
// All positions attend (no padding in a single sequence).
let mask = Tensor::zeros((1, 1, 1, ids.len()), DType::U8, &device).unwrap();

let hidden = model.forward(&input_ids, &mask).unwrap();          // [1, seq, dim]
let cls = hidden.narrow(1, 0, 1).unwrap().reshape((1, config.dim)).unwrap();
let pooled = pre_classifier.forward(&cls).unwrap().relu().unwrap();     // [1, dim]
let logits = classifier.forward(&pooled).unwrap();              // [1, 2]
let probs = softmax(&logits, D::Minus1).unwrap();
let p = probs.to_vec2::<f32>().unwrap();
println!("__MARS_RESULT__={:?}", (p[0][0], p[0][1]));   // (NEG, POS)
```

```text
"model + heads loaded"
(0.00011298038, 0.999887)
```

## Rust: batch prediction

```rust
// Predict a batch: pad ids to the longest sequence, mask pads with 1 (= -inf).
let texts = [
    "I absolutely loved this movie, it was fantastic!",
    "The plot was predictable and the acting was wooden.",
    "An okay film, nothing special but not bad either.",
];
let encodings: Vec<_> = texts.iter()
    .map(|t| tokenizer.encode(*t, true).unwrap())
    .collect();
let max_len = encodings.iter().map(|e| e.get_ids().len()).max().unwrap();

let mut ids = Vec::new();
let mut mask = Vec::new();
for e in &encodings {
    let mut row: Vec<u32> = e.get_ids().to_vec();
    row.resize(max_len, 0);
    ids.extend(row);
    let mut m = vec![0u8; max_len];
    for i in e.get_ids().len()..max_len { m[i] = 1; }  // 1 = masked (-inf)
    mask.extend(m);
}
let bs = texts.len();
let input_ids = Tensor::from_vec(ids, (bs, max_len), &device).unwrap();
let attn = Tensor::from_vec(mask, (bs, 1, 1, max_len), &device).unwrap();

let hidden = model.forward(&input_ids, &attn).unwrap();
let cls = hidden.narrow(1, 0, 1).unwrap().reshape((bs, config.dim)).unwrap();
let logits = classifier.forward(&pre_classifier.forward(&cls).unwrap().relu().unwrap()).unwrap();
let probs = softmax(&logits, D::Minus1).unwrap().to_vec2::<f32>().unwrap();
for (text, p) in texts.iter().zip(probs.iter()) {
    let label = if p[1] > p[0] { "POSITIVE" } else { "NEGATIVE" };
    println!("{:>8} ({:.3})  {}", label, p[1].max(p[0]), &text[..40]);
}
```

```text
"model + heads loaded"
(0.00011298038, 0.999887)
POSITIVE (1.000)  I absolutely loved this movie, it was fa
NEGATIVE (1.000)  The plot was predictable and the acting
POSITIVE (0.992)  An okay film, nothing special but not ba
```

## Recap

- **Python Transformers**: `pipeline()`/`AutoModel` — every HF model, every modality, maximum flexibility.
- **Rust candle**: `candle-transformers` + `tokenizers` + `hf-hub` — the same DistilBERT safetensors weights running in pure Rust on CPU.
- The manual head wiring (`pre_classifier` → ReLU → `classifier`) is what `pipeline()` hides — candle gives you the tensors.
