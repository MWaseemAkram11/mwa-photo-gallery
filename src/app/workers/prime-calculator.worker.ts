/// <reference lib="webworker" />

/**
 * Prime Number Calculator Web Worker
 * 
 * Calculates all prime numbers up to 350,000 using the Sieve of Eratosthenes.
 * Runs in a separate thread to avoid blocking the main UI thread.
 * 
 * Algorithm: Sieve of Eratosthenes
 * Time Complexity: O(n log log n)
 * Space Complexity: O(n)
 * 
 * Performance metrics calculated:
 * - Execution time (milliseconds)
 * - Number of primes found
 * - CPU utilization estimate
 * - Operations per second
 * 
 * CPU Utilization Formula (custom):
 * utilization = (execution_time / theoretical_optimal_time) × 100
 * 
 * Where theoretical_optimal_time is estimated as:
 * (n log log n) / operations_per_ms_baseline
 * 
 * The baseline is calibrated against known benchmarks.
 */

interface WorkerRequest {
  type: 'calculate';
  limit: number;
}

interface WorkerResponse {
  type: 'result' | 'progress' | 'error';
  primes?: number[];
  executionTime?: number;
  cpuUtilization?: number;
  operationsPerSecond?: number;
  primeCount?: number;
  progress?: number;
  error?: string;
}

// Listen for messages from main thread
addEventListener('message', ({ data }: MessageEvent<WorkerRequest>) => {
  if (data.type === 'calculate') {
    try {
      calculatePrimes(data.limit);
    } catch (error) {
      const response: WorkerResponse = {
        type: 'error',
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      };
      postMessage(response);
    }
  }
});

/**
 * Calculate all prime numbers up to limit using Sieve of Eratosthenes
 */
function calculatePrimes(limit: number): void {
  const startTime = performance.now();
  
  // Validate input
  if (limit < 2) {
    const response: WorkerResponse = {
      type: 'error',
      error: 'Limit must be at least 2'
    };
    postMessage(response);
    return;
  }

  if (limit > 10000000) {
    const response: WorkerResponse = {
      type: 'error',
      error: 'Limit too large (max 10,000,000 for performance)'
    };
    postMessage(response);
    return;
  }

  // Send initial progress
  sendProgress(0);

  // Initialize sieve array
  // true = potentially prime, false = composite
  const sieve = new Array(limit + 1).fill(true);
  sieve[0] = false;
  sieve[1] = false;

  // Sieve of Eratosthenes algorithm
  const sqrtLimit = Math.sqrt(limit);
  let processedCount = 0;
  const totalToProcess = Math.floor(sqrtLimit);

  for (let p = 2; p <= sqrtLimit; p++) {
    if (sieve[p]) {
      // Mark all multiples of p as composite
      // Optimization: start from p², as smaller multiples already marked
      for (let multiple = p * p; multiple <= limit; multiple += p) {
        sieve[multiple] = false;
      }
    }

    // Send progress updates every 1000 iterations
    processedCount++;
    if (processedCount % 1000 === 0) {
      const progress = (processedCount / totalToProcess) * 90; // Reserve last 10% for collection
      sendProgress(progress);
    }
  }

  // Collect all primes
  sendProgress(90);
  const primes: number[] = [];
  for (let i = 2; i <= limit; i++) {
    if (sieve[i]) {
      primes.push(i);
    }
  }

  const endTime = performance.now();
  const executionTime = endTime - startTime;

  // Calculate performance metrics
  const cpuUtilization = estimateCPUUtilization(executionTime, limit, primes.length);
  const operationsPerSecond = calculateOpsPerSecond(limit, executionTime);

  // Send final result
  const response: WorkerResponse = {
    type: 'result',
    primes,
    executionTime,
    cpuUtilization,
    operationsPerSecond,
    primeCount: primes.length
  };

  sendProgress(100);
  postMessage(response);
}

/**
 * Estimate CPU utilization based on execution time
 * 
 * Formula:
 * utilization = (actual_time / theoretical_optimal_time) × 100
 * 
 * Theoretical optimal time is based on:
 * - Algorithm complexity: O(n log log n)
 * - Known baseline: ~1M operations/ms on modern CPU
 * - Calibration factor from benchmarks
 */
function estimateCPUUtilization(
  executionTime: number,
  limit: number,
  primeCount: number
): number {
  // Theoretical complexity operations for Sieve of Eratosthenes
  const logLogN = Math.log(Math.log(limit));
  const theoreticalOperations = limit * logLogN;

  // Baseline operations per millisecond (calibrated)
  // This is derived from benchmark data:
  // - Modern CPU (2-3 GHz): ~1-2M simple ops/ms
  // - Array operations have overhead: ~0.5M ops/ms
  const baselineOpsPerMs = 500000;

  // Calculate theoretical optimal time
  const theoreticalOptimalTime = theoreticalOperations / baselineOpsPerMs;

  // CPU utilization = actual / theoretical
  // Higher value = more CPU-intensive / less efficient
  // Lower value = less CPU-intensive / more efficient
  const utilization = (executionTime / theoreticalOptimalTime) * 100;

  // Cap at reasonable bounds (1-1000%)
  return Math.max(1, Math.min(utilization, 1000));
}

/**
 * Calculate operations per second
 * Based on actual operations performed in the algorithm
 */
function calculateOpsPerSecond(limit: number, executionTime: number): number {
  // Estimate total operations:
  // - Sieve initialization: n operations
  // - Sieve marking: ~n log log n operations
  // - Prime collection: n operations
  const logLogN = Math.log(Math.log(limit));
  const totalOperations = limit + (limit * logLogN) + limit;

  // Convert ms to seconds
  const executionSeconds = executionTime / 1000;

  return Math.round(totalOperations / executionSeconds);
}

/**
 * Send progress update to main thread
 */
function sendProgress(progress: number): void {
  const response: WorkerResponse = {
    type: 'progress',
    progress: Math.min(progress, 100)
  };
  postMessage(response);
}

/**
 * Memory-efficient alternative for very large limits
 * Uses segmented sieve approach
 * 
 * NOT CURRENTLY USED - Included for reference/future enhancement
 */
function calculatePrimesSegmented(limit: number): number[] {
  const segmentSize = 32768; // 32KB segments
  const sqrtLimit = Math.sqrt(limit);
  
  // First, find all primes up to sqrt(limit)
  const basePrimes: number[] = [];
  const baseLimit = Math.floor(sqrtLimit);
  const baseSieve = new Array(baseLimit + 1).fill(true);
  
  for (let p = 2; p <= baseLimit; p++) {
    if (baseSieve[p]) {
      basePrimes.push(p);
      for (let multiple = p * p; multiple <= baseLimit; multiple += p) {
        baseSieve[multiple] = false;
      }
    }
  }

  // Now use segmented sieve for remaining range
  const allPrimes = [...basePrimes];
  
  for (let low = baseLimit + 1; low <= limit; low += segmentSize) {
    const high = Math.min(low + segmentSize - 1, limit);
    const segment = new Array(high - low + 1).fill(true);

    // Use base primes to mark composites in segment
    for (const prime of basePrimes) {
      const start = Math.max(prime * prime, Math.ceil(low / prime) * prime);
      for (let j = start; j <= high; j += prime) {
        segment[j - low] = false;
      }
    }

    // Collect primes from segment
    for (let i = 0; i < segment.length; i++) {
      if (segment[i]) {
        allPrimes.push(low + i);
      }
    }
  }

  return allPrimes;
}

// Export type definitions for TypeScript
export type { WorkerRequest, WorkerResponse };