# Memory Snapshot Logs

## Overview
The `MemoryTrackerService` monitors the JS Heap size across route navigations.

## Examples

### 1. Stable Navigation
```json
{
  "timestamp": 1715093200000,
  "route": "/details/5",
  "memory": {
    "usedJSHeapSize": 45000000,
    "totalJSHeapSize": 80000000,
    "jsHeapSizeLimit": 4294000000,
    "usedPercent": 1.05
  },
  "delta": {
    "absolute": 150000,
    "percent": 0.33,
    "fromRoute": "/"
  }
}
```

### 2. Potential Leak Pattern (Warning)
```json
{
  "timestamp": 1715093250000,
  "route": "/details/6",
  "memory": {
    "usedJSHeapSize": 56000000,
    "totalJSHeapSize": 90000000,
    "jsHeapSizeLimit": 4294000000,
    "usedPercent": 1.30
  },
  "delta": {
    "absolute": 11000000,
    "percent": 24.4,
    "fromRoute": "/details/5"
  },
  "warning": "WARNING: Memory increased by 10.49 MB"
}
```
*Note: Large jumps are flagged if they exceed the 10MB threshold.*

## Leak Detection Strategy
The system identifies routes as "High Suspicion" if:
1.  Memory increases on >50% of visits to that route.
2.  Total accumulated increase exceeds 50% of baseline.
