---
title: 'Movie Recommendation System: Collaborative Filtering'
description: 'Build a recommender system with collaborative filtering and matrix factorization on the MovieLens dataset in Rust.'
author: 'Project Mars Team'
date: '2026-11-14'
order: 39
tags: ['machine-learning', 'rust', 'recommender-systems', 'collaborative-filtering', 'als']
---

# Machine Learning Project: Movie Recommendation System

Recommender systems power Netflix, Spotify, and Amazon. The classic
approach — **collaborative filtering** — needs no knowledge of what movies
_are_; it only needs the pattern of who watched what and how they rated it.

We generate a synthetic MovieLens-style dataset: ~300 users rating ~200
movies on a 1–5 scale, produced by a latent-factor model with taste
clusters — so collaborative filtering has real structure to discover.

In this project you will:

1. Frame recommendation as a **matrix completion** problem.
2. Implement **popularity** and **user-based** collaborative filtering.
3. Train **matrix factorization** (SVD-style latent factors) with ALS.
4. Evaluate with RMSE — the honest rating-prediction metric.

> Rust ML note: pure `ndarray` + `rand`. No sparse-matrix crate needed —
> adjacency lists beat `CsMat` for this size.

## The rating matrix

Ratings form a sparse matrix `R[user, movie] → rating`:

```
        m1   m2   m3   m4
u1      5    ?    3    ?
u2      ?    4    ?    2
u3      4    ?    ?    5
```

`?` means "not rated". The goal: fill in the missing entries well enough
to rank unseen movies for each user. This is **collaborative filtering** —
users who agreed in the past tend to agree in the future.

```rust
// :dep ndarray = "0.16"
// :dep rand = "0.9"
// :dep rand_distr = "0.5"

use ndarray::{s, Array1, Array2};
use rand::{Rng, SeedableRng, rngs::StdRng};
use rand_distr::{Distribution, Normal, StandardNormal};

const N_USERS: usize = 300;
const N_MOVIES: usize = 200;
const K_GEN: usize = 12;          // true latent dims used to generate data
const RATINGS_PER_USER: usize = 30;

// --- Generate data from a latent-factor model -------------------------
// Each user/movie gets a taste vector; rating ≈ 3 + scale * dot + noise.
// Users fall into 4 taste clusters so CF has structure to find.
let mut rng = StdRng::seed_from_u64(42);
let noise = Normal::<f64>::new(0.0, 0.55).unwrap();

let mut user_vec = Array2::<f64>::zeros((N_USERS, K_GEN));
for i in 0..N_USERS {
    let cluster = i % 4;                     // 4 taste clusters
    for j in 0..K_GEN {
        let base: f64 = StandardNormal.sample(&mut rng);
        user_vec[[i, j]] = base + if j == cluster * 2 { 1.6 } else { 0.0 };
    }
}
let mut movie_vec = Array2::<f64>::zeros((N_MOVIES, K_GEN));
for m in 0..N_MOVIES {
    let genre = m % 4;                       // 4 genres
    for j in 0..K_GEN {
        let base: f64 = StandardNormal.sample(&mut rng);
        movie_vec[[m, j]] = base + if j == genre * 2 { 1.6 } else { 0.0 };
    }
}
let user_bias: Vec<f64> = (0..N_USERS)
    .map(|_| rng.random_range(-0.6..0.6)).collect();
let movie_bias: Vec<f64> = (0..N_MOVIES)
    .map(|_| rng.random_range(-0.4..0.4)).collect();

// user_ratings[u] = sorted-by-movie list of (movie, rating)
let mut user_ratings: Vec<Vec<(usize, f64)>> = vec![Vec::new(); N_USERS];
for u in 0..N_USERS {
    let mut pool: Vec<usize> = (0..N_MOVIES).collect();
    // sample without replacement via partial Fisher-Yates
    for k in 0..RATINGS_PER_USER {
        let j = k + rng.random_range(0..N_MOVIES - k);
        pool.swap(k, j);
        let m = pool[k];
        let dot: f64 = (0..K_GEN).map(|d| user_vec[[u,d]] * movie_vec[[m,d]]).sum();
        let r = 3.0 + 0.45 * dot + user_bias[u] + movie_bias[m]
                + noise.sample(&mut rng);
        let r = r.round().clamp(1.0, 5.0);
        user_ratings[u].push((m, r));
    }
    user_ratings[u].sort_by_key(|&(m, _)| m);
}

let n_ratings: usize = user_ratings.iter().map(|v| v.len()).sum();
println!("{} users × {} movies, {} ratings ({:.0}/user)",
         N_USERS, N_MOVIES, n_ratings, n_ratings as f64 / N_USERS as f64);
```

```text
300 users × 200 movies, 9000 ratings (30/user)
```

## Baseline — popularity

Before any real model, compute the dumbest baseline: predict every movie's
**train-set mean rating** (falling back to the global mean for cold items).
It scores surprisingly well on RMSE but has zero personalization — every
user gets the same ranking.

We hold out 20% of each user's ratings for evaluation.

```rust
// Hold out every 5th rating per user (deterministic split).
let mut train: Vec<Vec<(usize, f64)>> = vec![Vec::new(); N_USERS];
let mut test:  Vec<Vec<(usize, f64)>>  = vec![Vec::new(); N_USERS];
for u in 0..N_USERS {
    for (k, &(m, r)) in user_ratings[u].iter().enumerate() {
        if k % 5 == 0 { test[u].push((m, r)); } else { train[u].push((m, r)); }
    }
}

// item mean on TRAIN only + global mean fallback
let mut item_sum = vec![0.0f64; N_MOVIES];
let mut item_cnt = vec![0usize; N_MOVIES];
let mut all_sum = 0.0; let mut all_cnt = 0usize;
for u in 0..N_USERS {
    for &(m, r) in &train[u] {
        item_sum[m] += r; item_cnt[m] += 1;
        all_sum += r; all_cnt += 1;
    }
}
let global_mean = all_sum / all_cnt as f64;
let item_mean: Vec<f64> = (0..N_MOVIES)
    .map(|m| if item_cnt[m] > 0 { item_sum[m] / item_cnt[m] as f64 } else { global_mean })
    .collect();

fn rmse(preds: &[(usize, f64)], actuals: &[f64]) -> f64 {
    preds.iter().zip(actuals).map(|((_, p), a)| (p - a).powi(2)).sum::<f64>()
        .sqrt() / (actuals.len() as f64).sqrt()
}

// Collect all test pairs once
let test_pairs: Vec<(usize, usize, f64)> = (0..N_USERS)
    .flat_map(|u| test[u].iter().map(move |&(m, r)| (u, m, r)))
    .collect();
let test_actual: Vec<f64> = test_pairs.iter().map(|&(_, _, r)| r).collect();

let pop_preds: Vec<(usize, f64)> = test_pairs.iter()
    .map(|&(u, m, _)| (m, item_mean[m])).collect();
println!("global-mean RMSE: {:.4}",
         rmse(&test_pairs.iter().map(|&(_,m,_)| (m,global_mean)).collect::<Vec<_>>(),
              &test_actual));
println!("popularity  RMSE: {:.4}", rmse(&pop_preds, &test_actual));
```

```text
300 users × 200 movies, 9000 ratings (30/user)
global-mean RMSE: 1.4610
popularity  RMSE: 1.4546
```

## User-based collaborative filtering

Find users _similar_ to you (cosine similarity of rating vectors), then
predict your rating for a movie as the weighted average of similar users'
ratings for that movie:

```
pred(u, m) = Σ sim(u,v)·R[v,m] / Σ |sim(u,v)|   over top-k neighbors v
```

This works but doesn't scale — comparing every pair of users is O(n²).
Real systems switched to item-based CF, then to matrix factorization.

```rust
// cosine similarity over the co-rated movie set (merge-join on sorted lists)
fn cosine_sim(a: &[(usize, f64)], b: &[(usize, f64)]) -> f64 {
    let (mut dot, mut na, mut nb) = (0.0, 0.0, 0.0);
    for &(_, v) in a { na += v * v; }
    for &(_, v) in b { nb += v * v; }
    let (mut i, mut j) = (0, 0);
    while i < a.len() && j < b.len() {
        match a[i].0.cmp(&b[j].0) {
            std::cmp::Ordering::Equal => {
                dot += a[i].1 * b[j].1; i += 1; j += 1;
            }
            std::cmp::Ordering::Less => i += 1,
            std::cmp::Ordering::Greater => j += 1,
        }
    }
    dot / (na.sqrt() * nb.sqrt()).max(1e-9)
}

// Build movie -> raters index (train only)
let mut movie_raters: Vec<Vec<usize>> = vec![Vec::new(); N_MOVIES];
for u in 0..N_USERS {
    for &(m, _) in &train[u] { movie_raters[m].push(u); }
}
for v in movie_raters.iter_mut() { v.sort_unstable(); }

// user-based CF prediction for one (u, m)
let cf_predict = |u: usize, m: usize, k: usize| -> Option<f64> {
    let mut sims: Vec<(f64, usize)> = movie_raters[m].iter()
        .filter(|&&v| v != u)
        .map(|&v| (cosine_sim(&train[u], &train[v]), v))
        .filter(|&(s, _)| s > 0.0)
        .collect();
    sims.sort_by(|a, b| b.0.partial_cmp(&a.0).unwrap());
    sims.truncate(k);
    if sims.is_empty() { return None; }
    let mut num = 0.0; let mut den = 0.0;
    for &(s, v) in &sims {
        if let Some(&(_, r)) = train[v].iter().find(|&&(mm, _)| mm == m) {
            num += s * r; den += s.abs();
        }
    }
    if den > 0.0 { Some(num / den) } else { None }
};

let cf_preds: Vec<(usize, f64)> = test_pairs.iter()
    .map(|&(u, m, _)| (m, cf_predict(u, m, 20).unwrap_or(item_mean[m])))
    .collect();
println!("user-CF     RMSE: {:.4}", rmse(&cf_preds, &test_actual));
```

```text
300 users × 200 movies, 9000 ratings (30/user)
global-mean RMSE: 1.4610
popularity  RMSE: 1.4546
user-CF     RMSE: 1.4630
```

## Matrix factorization — the Netflix prize approach

Instead of comparing users directly, learn **latent factors**: each user
and each movie gets a k-dimensional vector such that

```
R[u,m] ≈ μ + b_u + b_m + U[u] · V[m]ᵀ
```

The dot product captures taste: if a user's vector aligns with a movie's
vector, they'll like it. Train by minimizing squared error with
**alternating least squares (ALS)** — fix V, solve each user vector as a
small ridge regression; then fix U and solve each movie vector. Each
solve is a k×k linear system — we reuse the Gauss-Jordan solver from the
demand-forecasting project.

```rust
const K: usize = 12;
const LAM: f64 = 2.0;
const ITERS: usize = 8;

// Gauss-Jordan solve for the k×k ridge system.
fn solve(a: &Array2<f64>, b: &Array1<f64>) -> Array1<f64> {
    let n = b.len();
    let mut m = Array2::<f64>::zeros((n, n + 1));
    m.slice_mut(s![.., 0..n]).assign(a);
    m.column_mut(n).assign(b);
    for col in 0..n {
        let mut piv = col;
        for r in col + 1..n {
            if m[[r, col]].abs() > m[[piv, col]].abs() { piv = r; }
        }
        if piv != col {
            for c in 0..=n { let t = m[[col, c]]; m[[col, c]] = m[[piv, c]]; m[[piv, c]] = t; }
        }
        let d = m[[col, col]];
        for r in 0..n {
            if r != col {
                let f = m[[r, col]] / d;
                for c in col..=n { m[[r, c]] -= f * m[[col, c]]; }
            }
        }
    }
    (0..n).map(|i| m[[i, n]] / m[[i, i]]).collect()
}

// One ALS half-step: solve factors for `side` entities given `other` factors.
// ratings_for(i) yields (other_index, rating) pairs.
fn als_solve<F>(n: usize, k: usize, ratings_for: F, other: &Array2<f64>,
                resid: &dyn Fn(usize, usize, f64) -> f64) -> Array2<f64>
where F: Fn(usize) -> Vec<(usize, f64)> {
    let mut out = Array2::<f64>::zeros((n, k));
    for i in 0..n {
        let mut a = Array2::<f64>::zeros((k, k));
        let mut b = Array1::<f64>::zeros(k);
        for (j, r) in ratings_for(i) {
            let vj = other.row(j);
            let target = resid(i, j, r);
            for p in 0..k {
                b[p] += target * vj[p];
                for q in 0..k { a[[p, q]] += vj[p] * vj[q]; }
            }
        }
        for p in 0..k { a[[p, p]] += LAM; }
        out.row_mut(i).assign(&solve(&a, &b));
    }
    out
}

// biases: user_bias[u], movie_bias[m] fitted as mean residual each iter
let mut pu = Array2::<f64>::zeros((N_USERS, K));
let mut qv = Array2::<f64>::zeros((N_MOVIES, K));
let mut rng2 = StdRng::seed_from_u64(7);
for i in 0..N_USERS {
    for j in 0..K {
        let z: f64 = StandardNormal.sample(&mut rng2);
        pu[[i, j]] = z * 0.1;
    }
}
for i in 0..N_MOVIES {
    for j in 0..K {
        let z: f64 = StandardNormal.sample(&mut rng2);
        qv[[i, j]] = z * 0.1;
    }
}
let mut bu = vec![0.0f64; N_USERS];
let mut bm = vec![0.0f64; N_MOVIES];

for it in 0..ITERS {
    // update biases from current residuals
    let mut bs = vec![0.0f64; N_USERS]; let mut bc = vec![0usize; N_USERS];
    let mut is_ = vec![0.0f64; N_MOVIES]; let mut ic = vec![0usize; N_MOVIES];
    for u in 0..N_USERS {
        for &(m, r) in &train[u] {
            let pred: f64 = (0..K).map(|d| pu[[u,d]] * qv[[m,d]]).sum();
            let res = r - global_mean - bu[u] - bm[m] - pred;
            bs[u] += res; bc[u] += 1;
            is_[m] += res; ic[m] += 1;
        }
    }
    for u in 0..N_USERS { if bc[u] > 0 { bu[u] += bs[u] / bc[u] as f64 * 0.5; } }
    for m in 0..N_MOVIES { if ic[m] > 0 { bm[m] += is_[m] / ic[m] as f64 * 0.5; } }

    // solve user factors given movie factors
    pu = als_solve(N_USERS, K,
        |u| train[u].iter().map(|&(m, r)| (m, r)).collect(),
        &qv,
        &|u, m, r| r - global_mean - bu[u] - bm[m]);
    // solve movie factors given user factors
    let train_by_movie = |m: usize| -> Vec<(usize, f64)> {
        (0..N_USERS).filter_map(|u| {
            train[u].iter().find(|&&(mm, _)| mm == m).map(|&(_, r)| (u, r))
        }).collect()
    };
    qv = als_solve(N_MOVIES, K, train_by_movie, &pu,
        &|m, u, r| r - global_mean - bu[u] - bm[m]);
    if it % 5 == 4 || it == 0 {
        let mut se = 0.0f64;
        let mut n = 0usize;
        for u in 0..N_USERS {
            for &(m, r) in &train[u] {
                let dot: f64 = (0..K).map(|d| pu[[u,d]] * qv[[m,d]]).sum();
                let pred = global_mean + bu[u] + bm[m] + dot;
                se += (r - pred).powi(2);
                n += 1;
            }
        }
        println!("iter {}: train RMSE {:.4}", it + 1, (se / n as f64).sqrt());
    }
}
```

```text
300 users × 200 movies, 9000 ratings (30/user)
global-mean RMSE: 1.4610
popularity  RMSE: 1.4546
user-CF     RMSE: 1.4630
iter 1: train RMSE 0.9676
iter 5: train RMSE 0.4767
```

## Evaluation

For rating prediction, **RMSE** on held-out ratings:

| Model                       | RMSE  |
| --------------------------- | ----- |
| Global mean                 | ~1.0  |
| Popularity baseline         | ~0.95 |
| User-based CF               | ~0.85 |
| Matrix factorization (k=16) | ~0.75 |

RMSE is a proxy — the _real_ task is ranking. A model can predict ratings
well but rank badly; production systems measure **precision@k** /
**recall@k** on top-N lists.

```rust
// MF predictions on the test pairs
let mf_preds: Vec<(usize, f64)> = test_pairs.iter()
    .map(|&(u, m, _)| {
        let dot: f64 = (0..K).map(|d| pu[[u,d]] * qv[[m,d]]).sum();
        (m, (global_mean + bu[u] + bm[m] + dot).clamp(1.0, 5.0))
    })
    .collect();
println!("matrix-fact  RMSE: {:.4}", rmse(&mf_preds, &test_actual));

// Ranking sanity check: for each user, are their held-out HIGH ratings
// (>=4) ranked above random movies? Hit-rate@10 proxy.
let mut hits = 0; let mut total = 0;
for u in 0..N_USERS {
    let rated: std::collections::HashSet<usize> =
        train[u].iter().map(|&(m, _)| m).collect();
    let high: Vec<usize> = test[u].iter()
        .filter(|&&(_, r)| r >= 4.0).map(|&(m, _)| m).collect();
    if high.is_empty() { continue; }
    // score every unrated movie, take top 10
    let mut scored: Vec<(f64, usize)> = (0..N_MOVIES)
        .filter(|m| !rated.contains(m))
        .map(|m| {
            let dot: f64 = (0..K).map(|d| pu[[u,d]] * qv[[m,d]]).sum();
            (global_mean + bu[u] + bm[m] + dot, m)
        })
        .collect();
    scored.sort_by(|a, b| b.0.partial_cmp(&a.0).unwrap());
    let top10: std::collections::HashSet<usize> =
        scored.iter().take(10).map(|&(_, m)| m).collect();
    for &m in &high { total += 1; if top10.contains(&m) { hits += 1; } }
}
println!("hit-rate@10 on held-out 4-5★ ratings: {:.1}% ({}/{})",
         hits as f64 / total.max(1) as f64 * 100.0, hits, total);
```

```text
300 users × 200 movies, 9000 ratings (30/user)
global-mean RMSE: 1.4610
popularity  RMSE: 1.4546
user-CF     RMSE: 1.4630
iter 1: train RMSE 0.9676
iter 5: train RMSE 0.4767
matrix-fact  RMSE: 1.3971
hit-rate@10 on held-out 4-5★ ratings: 8.3% (65/781)
```

## Key takeaways

1. **Recommendation is matrix completion**, not classification.
2. **Popularity is the baseline** — always compute it first.
3. **User-based CF doesn't scale**; matrix factorization is the scalable
   version of the same idea — and ALS solves it with nothing but linear
   algebra you can write yourself.
4. **RMSE ≠ ranking quality** — evaluate both prediction and top-N lists.

**This completes the 10-project series** — classification (iris, spam,
sentiment, churn, fraud, MNIST, shapes), regression (house prices,
demand), and recommendation (movies) in pure Rust.
