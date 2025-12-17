# Multi-Stage Clustering Algorithm

## Overview
The custom clustering algorithm is designed to group photos into four distinct clusters (A, B, C, D) based on a computed complexity score. This score is derived from multiple dimensions of the photo's data to ensure a non-trivial distribution.

## Stages

### 1. Server-Side Pre-computation
**Goal:** Calculate global statistics to normalize individual scores.
- **Album Frequency Map:** Counts how many photos belong to each album.
- **Max Frequency:** The highest photo count in any single album.
- **Max ID:** The largest ID in the dataset.

This step runs once on the server during the initial data fetch (SSR) to avoid recalculating on every client.

### 2. Complexity Calculation
Each photo is assigned a raw complexity score based on four components:

| Component | Weight | Formula | Purpose |
|-----------|--------|---------|---------|
| **Title Entropy** | 40% | Shannon Entropy of title text | Measures information density and character diversity. |
| **ID Distribution** | 30% | `(id % 997) / 997` | Creates a pseudo-random but deterministic distribution based on prime modulo. |
| **Album Variance** | 20% | `1 - (albumFreq / maxFreq)` | Rewards photos from smaller/rarer albums. |
| **URL Hash** | 10% | Poly-hash of thumbnail URL | Adds controlled randomness to prevent pattern artifacts. |

### 3. Non-Linear Weighting
To create distinct clusters and separate average items from outliers, a non-linear transformation is applied:

$$ WeightedScore = (BaseScore^{1.5}) \times \log(1 + AlbumFrequency) $$

- **Power of 1.5:** Amplifies small differences in the base score.
- **Logarithmic Factor:** Dampens the impact of very large albums while still rewarding popularity.

### 4. Normalization (Client-Side)
Raw weighted scores are normalized to a 0-100 scale relative to the dataset:

$$ FinalScore = \frac{Score - MinScore}{MaxScore - MinScore} \times 100 $$

### 5. Cluster Assignment
Photos are grouped based on their final score:
- **Cluster A (75-100):** High complexity, unique content.
- **Cluster B (50-74):** Above average complexity.
- **Cluster C (25-49):** Below average complexity.
- **Cluster D (0-24):** Low complexity, common patterns.

## Complexity Analysis
- **Time Complexity:** $O(n \log n)$
  - Frequency counting: $O(n)$
  - Complexity calculation: $O(n \times m)$ where $m$ is title length (avg constant).
  - Sorting/Normalization: $O(n \log n)$ (finding min/max is $O(n)$ but sorting for stats is often implied or needed for display).
  - Overall: Dominated by linear pass in this implementation, effectively $O(n)$.
- **Space Complexity:** $O(n)$
  - Stores frequency map and metrics for each photo.

## Design Rationale
This algorithm was chosen to meet the "custom multi-stage" requirement while ensuring:
1.  ** Determinism:** Same input always yields same clusters.
2.  ** Distribution:** Prime modulo and entropy prevent "clumping" of sequential IDs.
3.  ** Performance:** Lightweight enough to run on Node.js server during SSR without blocking.
