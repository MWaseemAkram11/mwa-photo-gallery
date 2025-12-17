# MWA Photo Gallery - Client Handover Document
**Version:** 2.4.0 (Enterprise Edition)  
**Date:** December 17, 2025

---

## 🚀 Executive Summary
**MWA Photo Gallery** is a cutting-edge, Server-Side Rendered (SSR) application designed for high-performance media delivery and real-time system monitoring. Built with **Angular 18+** and **Tailwind CSS**, it combines a premium "Enterprise" aesthetic with robust technical architecture to ensure speed, SEO friendliness, and visual stability.

This platform has been polished to meet professional standards, featuring a responsive Emerald/Teal design system, advanced data visualization, and granular user controls.

---

## ✨ Key Features Delivered

### 1. Advanced Gallery Experience
*   **Dynamic Layouts:** Integrated **Grid** and **List** views with smooth transitions.
*   **Granular Control:** User-friendly **Limit Filters** (10, 30, 50, All) to manage content density.
*   **Orientation Intelligence:** filters for **Landscape**, **Portrait**, and **Square** photography, automatically adjusting aspect ratios for optimal viewing.
*   **Optimized Delivery:** Powered by Angular's `NgOptimizedImage` for LCP-friendly lazy loading.

### 2. Enterprise UI & Branding
*   **Modern Aesthetic:** A clean, "Lumina" inspired interface using `slate-50` backgrounds and `emerald-600` accents.
*   **Responsive Sidebar:** Collapsible navigation with active state indicators and categorized menus.
*   **Brand Identity:** Custom **"MWA Photo Gallery"** logo and centralized, professional footer.
*   **Interactive Elements:** Custom-styled checkboxes and hover effects for a tactile user experience.

### 3. Performance Command Center
*   **Real-Time Dashboard:** Visual Bars and metrics for **LCP** (Largest Contentful Paint), **CLS** (Cumulative Layout Shift), and **Memory Usage**.
*   **System Health:** Live "System Healthy" indicators and pulse animations to reassure administrators.
*   **Visual History:** A visual chart tracking **Heap Utilization** over time to detect anomalies.

### 4. Debug & Diagnostics Suite
*   **Memory Snapshot Log:** Detailed tabular log of memory allocations with delta tracking (KB/MB changes).
*   **Leak Detection:** Automated heuristic analysis to flag potential memory leaks (High/Low probability).
*   **Operational Controls:**
    *   **Refresh Stats:** Instant manual update of all telemetry.
    *   **Request GC:** Simulated Garbage Collection trigger for testing memory releases.

---

## 🛠️ Technical Architecture

### Core Stack
*   **Framework:** Angular 18 (Standalone Components, Signals)
*   **Styling:** Tailwind CSS (Utility-first, Custom Design System)
*   **Rendering:** Server-Side Rendering (SSR) via Angular Universal / NodeJS
*   **State Management:** Angular Signals for reactive, efficient data flow

### Optimization Highlights
*   **Hydration Mismatch Fixes:** Resolved server/client DOM inconsistencies for smooth startup.
*   **Rate Limiting:** Server-side protection against abuse.
*   **Algorithm Efficiency:** O(1) lookups for photo caching and streamlined DOM updates.

---

## 💻 How to Run the Application

### Prerequisites
*   Node.js (v18 or higher)
*   NPM (v9 or higher)

### 1. Installation
Clone the repository and install dependencies:
```bash
npm install
```

### 2. Development Mode
Run the application locally with hot-reload (Standard Dev Server):
```bash
npm start
# OR
npm run watch
```
> **Access:** Open [http://localhost:4200](http://localhost:4200)

### 3. Production Build (SSR)
Build and run the optimized server-side rendered version:
```bash
# Build the project
npm run build

# Serve the SSR build
npm run serve:ssr
```

---

## 🔮 Future Roadmap Suggestions
*   **Auth Integration:** Connect "User/Pro Plan" stub to a real OIDC provider.
*   **Cloud Storage:** Replace `picsum.photos` with AWS S3/Cloudinary integration.
*   **PWA Support:** Enable offline capabilities for mobile field usage.

---
**© 2025 MWA Photo Gallery.** All Rights Reserved.
