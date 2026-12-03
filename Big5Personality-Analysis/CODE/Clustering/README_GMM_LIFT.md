# Personality Types and Countries (Big Five)

The question: **do countries with similar average Big Five traits also have a similar mix of individual personality types?**

## Setup

Runs on Python 3.12. Run the following in terminal/venv:

```
pip install numpy pandas scipy scikit-learn matplotlib joblib
```

### 1. Load and clean

- Read the 50 item answers (`EXT1`…`OPN10`, each 1–5) from `respondent_full.csv`.
- Drop respondents who gave the same answer to all 50 items (731 rows).
- Reverse-keyed items (from `question_reference.csv`) are flipped with `6 − answer`.

### 2. Factor analysis: 50 answers → 5 traits

- The items are z-scored, then `FactorAnalysis` is fitted. With z-scored items, each loading is the item's correlation with its factor.
- Each factor is labelled with the trait whose items load on it most strongly, and its sign is flipped if needed so those items load positively.
- The factor scores are z-scored. `Z` is (N × 5) matrix with columns `EXT, EST, AGR, CSN, OPN`.

### 3. Gaussian mixture sweep and BIC

- A full-covariance `GaussianMixture` is fitted for every cluster count `Nc` in BIC range and stability range.
- Bootstrap: resample the data, refit for each `Nc`, and record the BIC. The "optimal" `Nc` is the smallest one whose bootstrap BIC cannot be told apart from the minimum using a two-sided t-test, where p = 0.05.
- The GMM is only a way to propose candidate cluster centres. Step 4 decides which of them are real.

### 4. Density test against a shuffled null model

For every Gaussian centre from every fitted GMM:

- **ρ** is the Gaussian kernel density estimate at the centre. The bandwidth `h` is the mean nearest-neighbour distance. Distances are computed in chunks with ‖x−y‖².
- **Null model** shuffles each trait column independently to keep each trait's distribution but removes the correlations between traits. Recompute ρ, and repeat `n_shuffle` times.
- **enrichment** = ρ / mean(null ρ), and **p** = (1 + number of shuffles with ρ at least as high) / (1 + `n_shuffle`).
- A cluster is meaningful if p < 0.01 and enrichment > 1.25.

### 5. Consensus types (stability across `Nc`)

The number of meaningful clusters jumps around as `Nc` changes, so no single `Nc` gives the answer. Instead:

1. Pool the meaningful clusters from every `Nc` in the stability range.
2. Group them with average-linkage hierarchical clustering, cut at a distance of 1 SD (`d_match`).
3. Each group is a candidate **type**. Its center is the mean of its members' centers, and its **recurrence** is the share of `Nc` values in which it appears.
4. A type with recurrence ≥ 0.5 is robust/stable.

### 6. Country lift

Uses all respondents.

- Each respondent is assigned to the closest of the `map_types`, provided that type's centre is within `radius` = 1.5 SD.
- Only countries with at least `min_resp` = 1,000 respondents are included.
- Normalized lift = P(type | country, typed) / P(type | typed). This shows which type/cluster a country belongs to. Use normalized lift rather than raw lift since some countries such as `MY` and `PH` look over-represented in every type due to concentration.
- **z** = (observed − expected) / binomial SD. Result is significant if lift > 1 and z > 3.