# System Architecture

## Overview
Lumina Gallery is a server-side rendered (SSR) Angular application designed for high performance, SEO, and visual fidelity.

## Key Components

### 1. Angular SSR (Server-Side Rendering)
- **Engine:** Angular CommonEngine (Express.js wrapper).
- **Hydration:** Non-destructive hydration enabled for flicker-free loading.
- **TransferState:** Prevents double-fetching of API data. Data fetched on the server (Cluster metrics, Photos) is serialized into the HTML and restored on the client.

### 2. Service Layer
- **PhotoService:** Handles data fetching with `HttpClient`. Implements exponential backoff retry logic and 429 Rate Limit handling.
- **ClusteringService:** Encapsulates the multi-stage clustering algorithm. Shared between Server and Client.
- **PerformanceService:** Manages Web Workers for CPU-intensive tasks.
- **MemoryTrackerService:** Monitors heap usage (Chrome-only) and detects leaks via navigation events.

### 3. Compute Offloading (Web Workers)
- Heavy CPU tasks (Prime Number calculation) are offloaded to `prime-calculator.worker.ts`.
- Keeps the main UI thread responsive (INP < 200ms).
- Uses message-passing architecture to report progress and results.

### 4. UI/UX Architecture
- **Framework:** Tailwind CSS for utility-first styling.
- **Design System:** Glassmorphism (backdrop-blur, translucent backgrounds) with "Inter" and "Outfit" typography.
- **Image Optimization:** `NgOptimizedImage` (`ngSrc`) handles lazy loading, preconnecting, and proper sizing to minimize LCP.

## Data Flow
1.  **Request:** User requests `/`.
2.  **Server:** Express receives request. Angular bootstraps the app.
3.  **Fetch:** `PhotoService` fetches JSON from upstream.
4.  **Compute:** `ClusteringService` computes metrics (Stage 1-3).
5.  **Render:** HTML generated with critical CSS inline.
6.  **Response:** HTML sent to browser (FCP).
7.  **Hydrate:** Angular takes over in browser. State restored from `TransferState`.
8.  **Interactive:** Web Workers and Interactions become active.
