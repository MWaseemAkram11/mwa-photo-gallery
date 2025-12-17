import { Injectable, inject, PLATFORM_ID } from '@angular/core';
import { isPlatformServer } from '@angular/common';
import { TransferState, makeStateKey } from '@angular/core';

export interface Photo {
  albumId: number;
  id: number;
  title: string;
  url: string;
  thumbnailUrl: string;
}

export interface ClusterMetrics {
  complexity: number;
  weightedScore: number;
  cluster: 'A' | 'B' | 'C' | 'D';
}

export interface PhotoWithCluster extends Photo {
  metrics: ClusterMetrics;
}

const CLUSTER_DATA_KEY = makeStateKey<PhotoWithCluster[]>('cluster_data');

/**
 * Multi-Stage Clustering Algorithm
 * 
 * This algorithm analyzes photos using a custom complexity scoring system
 * that combines multiple dimensional metrics:
 * 
 * 1. Title Entropy (40% weight): Measures information density in title text
 *    - Uses Shannon entropy formula: H = -Σ(p(x) * log2(p(x)))
 *    - Higher entropy = more diverse character distribution
 * 
 * 2. ID Distribution Score (30% weight): Analyzes position in dataset
 *    - Formula: (id % prime_seed) / max_modulo
 *    - Creates non-linear distribution pattern
 * 
 * 3. Album Variance Score (20% weight): Measures album-level clustering
 *    - Formula: 1 - (album_frequency / max_frequency)
 *    - Rewards photos in less common albums
 * 
 * 4. URL Hash Spread (10% weight): Pseudorandom distribution factor
 *    - Uses simple hash function on thumbnailUrl
 *    - Adds controlled randomness to prevent patterns
 * 
 * Non-linear Weighting Function:
 *   weighted = (base_score^1.5) * log(1 + album_frequency)
 *   
 * This formula:
 *   - Amplifies differences via power of 1.5
 *   - Applies logarithmic dampening for album frequency
 *   - Prevents extreme values while maintaining spread
 * 
 * Clustering Boundaries (normalized 0-100):
 *   A: 75-100  (High complexity, diverse content)
 *   B: 50-74.9 (Medium-high complexity)
 *   C: 25-49.9 (Medium-low complexity)
 *   D: 0-24.9  (Low complexity, repetitive patterns)
 * 
 * Time Complexity: O(n log n)
 *   - O(n) for initial iteration and frequency counting
 *   - O(n log n) for sorting during normalization
 *   - O(n) for final cluster assignment
 * 
 * Space Complexity: O(n)
 *   - Stores album frequency map
 *   - Maintains metrics for each photo
 *   - No auxiliary data structures that scale beyond input size
 */
@Injectable({
  providedIn: 'root'
})
export class ClusteringService {
  private transferState = inject(TransferState);
  private platformId = inject(PLATFORM_ID);

  /**
   * Stage 1: Server-Side Pre-computation
   * Runs on SSR to calculate expensive metrics once
   */
  private computeServerMetrics(photos: Photo[]) {
    const albumFrequency = new Map<number, number>();
    let maxFrequency = 0;
    const titleLengths: number[] = [];

    photos.forEach(photo => {
      const freq = (albumFrequency.get(photo.albumId) || 0) + 1;
      albumFrequency.set(photo.albumId, freq);
      maxFrequency = Math.max(maxFrequency, freq);
      titleLengths.push(photo.title.length);
    });

    return { albumFrequency, maxFrequency };
  }

  /**
   * Calculate Shannon entropy for text
   * Measures information density in title
   */
  private calculateEntropy(text: string): number {
    const freq = new Map<string, number>();
    const len = text.length;

    for (const char of text.toLowerCase()) {
      freq.set(char, (freq.get(char) || 0) + 1);
    }

    let entropy = 0;
    for (const count of freq.values()) {
      const p = count / len;
      entropy -= p * Math.log2(p);
    }

    return entropy;
  }

  /**
   * Simple hash function for URL
   * Creates pseudorandom distribution
   */
  private hashUrl(url: string): number {
    let hash = 0;
    for (let i = 0; i < url.length; i++) {
      hash = ((hash << 5) - hash) + url.charCodeAt(i);
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash) / 2147483647; // Normalize to 0-1
  }

  /**
   * Stage 2: Calculate Base Complexity Score
   * Combines all metrics with defined weights
   */
  private calculateComplexity(
    photo: Photo,
    albumFreq: number,
    maxFreq: number,
    maxId: number
  ): number {
    // Title entropy (40% weight)
    const titleEntropy = this.calculateEntropy(photo.title);
    const normalizedEntropy = Math.min(titleEntropy / 5, 1); // Max entropy ~5 for English
    const entropyScore = normalizedEntropy * 0.4;

    // ID distribution (30% weight)
    const primeSeed = 997; // Large prime for good distribution
    const idScore = ((photo.id % primeSeed) / primeSeed) * 0.3;

    // Album variance (20% weight)
    const albumScore = (1 - (albumFreq / maxFreq)) * 0.2;

    // URL hash spread (10% weight)
    const hashScore = this.hashUrl(photo.thumbnailUrl) * 0.1;

    return entropyScore + idScore + albumScore + hashScore;
  }

  /**
   * Stage 3: Apply Non-linear Weighting
   * Amplifies differences while preventing extremes
   */
  private applyWeighting(baseScore: number, albumFreq: number): number {
    return Math.pow(baseScore, 1.5) * Math.log(1 + albumFreq);
  }

  /**
   * Stage 4: Client-Side Normalization
   * Normalizes scores to 0-100 range for consistent clustering
   */
  private normalizeScores(photos: PhotoWithCluster[]): void {
    const scores = photos.map(p => p.metrics.weightedScore);
    const min = Math.min(...scores);
    const max = Math.max(...scores);
    const range = max - min;

    photos.forEach(photo => {
      photo.metrics.weightedScore = ((photo.metrics.weightedScore - min) / range) * 100;
    });
  }

  /**
   * Stage 5: Cluster Assignment
   * Assigns photos to clusters based on normalized scores
   */
  private assignCluster(score: number): 'A' | 'B' | 'C' | 'D' {
    if (score >= 75) return 'A';
    if (score >= 50) return 'B';
    if (score >= 25) return 'C';
    return 'D';
  }

  /**
   * Main clustering pipeline
   * Orchestrates all stages of the algorithm
   */
  clusterPhotos(photos: Photo[]): PhotoWithCluster[] {
    // Check if we have cached cluster data from SSR
    if (!isPlatformServer(this.platformId)) {
      const cached = this.transferState.get(CLUSTER_DATA_KEY, null);
      if (cached) {
        this.transferState.remove(CLUSTER_DATA_KEY);
        return cached;
      }
    }

    // Stage 1: Server-side pre-computation
    const { albumFrequency, maxFrequency } = this.computeServerMetrics(photos);
    const maxId = Math.max(...photos.map(p => p.id));

    // Stage 2 & 3: Calculate and weight complexity scores
    const photosWithMetrics: PhotoWithCluster[] = photos.map(photo => {
      const albumFreq = albumFrequency.get(photo.albumId)!;
      const complexity = this.calculateComplexity(photo, albumFreq, maxFrequency, maxId);
      const weightedScore = this.applyWeighting(complexity, albumFreq);

      return {
        ...photo,
        metrics: {
          complexity,
          weightedScore,
          cluster: 'D' // Temporary, will be assigned after normalization
        }
      };
    });

    // Stage 4: Client-side normalization
    this.normalizeScores(photosWithMetrics);

    // Stage 5: Final cluster assignment
    photosWithMetrics.forEach(photo => {
      photo.metrics.cluster = this.assignCluster(photo.metrics.weightedScore);
    });

    // Cache for SSR
    if (isPlatformServer(this.platformId)) {
      this.transferState.set(CLUSTER_DATA_KEY, photosWithMetrics);
    }

    return photosWithMetrics;
  }

  /**
   * Get cluster statistics for analysis
   */
  getClusterStats(clusteredPhotos: PhotoWithCluster[]) {
    const stats = {
      A: { count: 0, avgScore: 0, photos: [] as PhotoWithCluster[] },
      B: { count: 0, avgScore: 0, photos: [] as PhotoWithCluster[] },
      C: { count: 0, avgScore: 0, photos: [] as PhotoWithCluster[] },
      D: { count: 0, avgScore: 0, photos: [] as PhotoWithCluster[] }
    };

    clusteredPhotos.forEach(photo => {
      const cluster = photo.metrics.cluster;
      stats[cluster].count++;
      stats[cluster].photos.push(photo);
      stats[cluster].avgScore += photo.metrics.weightedScore;
    });

    // Calculate averages
    Object.keys(stats).forEach(key => {
      const cluster = stats[key as keyof typeof stats];
      if (cluster.count > 0) {
        cluster.avgScore = cluster.avgScore / cluster.count;
      }
    });

    return stats;
  }
}