# Hydration Mismatch Handling

## Method
The `HydrationCheckDirective` compares server-rendered text content against client-side DOM after hydration.

## Example Mismatch Log

### Case 1: Browser-Specific Date Formatting
**Element:** `span.timestamp`
- **Server:** "12/16/2025, 2:00:00 PM" (Node.js Locale)
- **Client:** "16/12/2025, 14:00:00" (User Browser Locale)
- **Severity:** Warning
- **Resolution:** Use a fixed locale or transmit formatted string from server.

### Case 2: Invalid HTML Structure
**Element:** `p > div` (Invalid nesting)
- **Server:** Renders correctly stringified.
- **Client:** Browser auto-corrects by closing `p` early, leaving `div` as sibling.
- **Result:** Angular cannot map DOM nodes to Virtual DOM.
- **Severity:** Error (Hydration Failed).

## Consistency Checker
The app includes a custom directive `[appHydrationCheck]` that:
1.  Calculates a checksum (FNV-1a) of `innerHTML` on the Server.
2.  Embeds it in `data-server-checksum`.
3.  Recalculates on the Client.
4.  Logs errors to the console and Debug dashboard if they differ.
