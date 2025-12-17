# Final Notes & Trade-offs

## Challenges
1.  **SSR Consistency:** Ensuring hydration didn't fail required strict checks on date formatting and random number generation (seeded randoms used).
2.  **Image Optimization:** Handling external images from `jsonplaceholder` (via placeholder) required careful config of `NgOptimizedImage`.

## Trade-offs
-   **CSS Columns for Masonry:** Used CSS columns for the masonry layout. This is efficient and requires no JS, but the visual order is top-to-bottom, left-to-right (column-major) rather than strictly left-to-right (row-major). This was deemed acceptable for a photo gallery.
-   **Inline Styles/Tailwind:** Extensive use of Tailwind utilities might clutter the HTML, but it allows for rapid "Premium" styling without large stylesheets.

## Future Improvements
-   Implement virtual scrolling for the grid to handle >1000 items (currently slices to first 50).
-   Add real backend for persistent storage of cluster results.
