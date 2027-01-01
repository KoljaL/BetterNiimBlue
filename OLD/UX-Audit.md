# BetterNiimBlue — Color, Responsive & UX Audit

This report reviews the current UI, CSS design tokens, light/dark color contrast, responsiveness on large and small screens, header and sidebar structure, and overall usability of **BetterNiimBlue**. All findings are based on the current codebase (`index.html`, `styles.css`, `src/main.js`, `src/ui/*`, `src/render/*`, `img/*.svg`, `tests/theme.test.js`). Contrast ratios are computed using the WCAG 2.1 relative luminance formula.

---

## Executive Summary

**What already works well**
- Strong core body/muted text contrast in both light and dark modes (AAA for `--lp-text` and `--lp-text-muted` on app surfaces).
- Clean, lightweight architecture with zero framework bloat, built-in keyboard shortcuts, undo/redo, smart guides, live tooltip system, and `prefers-reduced-motion` support.
- Instant theme initialization via `src/ui/theme.js` (no flash of wrong theme), cross-tab `storage` sync, and accessible focus-visible outlines.

**Top issues to fix first (P0)**
1. **Header button overlap bug**: `#pwa-install` (`right: 96px`) directly overlaps `#help-toggle` (`right: 54px`) and spills past `.toolbar`'s `padding-right: 150px` even on desktop.
2. **Dark mode contrast failures on the white label canvas**: Because `.label-bg` is always `#FFFFFF`, dark-mode editor tokens (`.hint-text`, `rect.hint`, `rect.hint-error`, `text.hint-error`, `.margins`, `.warn-badge`, `.die-cut`, `.guide`) drop to **1.67:1–2.77:1** and become hard or impossible to read.
3. **Dark mode primary button contrast failure**: `#FFFFFF` on `--lp-accent` (`#9A60D4`) is **4.20:1** and on hover (`#B07CE8`) is **3.05:1** — both fail WCAG AA (4.5:1) for normal 13px button text.
4. **Severe small-screen header & statusbar clipping**: The permanent `padding-right: 150px` on `.toolbar` leaves only ~228px of usable width on a 390px phone; `.statusbar` uses `white-space: nowrap; overflow: hidden` with no wrapping or mobile layout.
5. **Accessibility bug from tooltip stripping**: `src/ui/tooltips.js` removes `title` attributes from controls that lack `aria-label` (such as `↶`, `↷`, `⤒ Vorn`, `↑`, `↓`, `⤓ Hinten`, `↻`), leaving them without an accessible name before hover/focus.

---

## 1. Color & Contrast Audit (Light and Dark Mode)

> **Note on existing tests**: `tests/theme.test.js` (lines 43–46) currently asserts exact token strings for dark-mode `--lp-bg`, `--lp-surface`, `--lp-surface-muted`, and `--lp-toast-bg`. Update those assertions if you adjust the dark-mode surface values below.

### 1.1 Light Mode (`:root`)

| Pairing | Foreground | Background | Ratio | WCAG 2.1 Result | Notes |
| --- | --- | --- | --- | --- | --- |
| Primary text on canvas | `#261610` | `#F6F4F9` | 15.96:1 | AAA | Excellent |
| Primary text on surface | `#261610` | `#FFFFFF` | 17.43:1 | AAA | Excellent |
| Muted text on surface | `#5C4B59` | `#FFFFFF` | 8.06:1 | AAA | Excellent |
| Muted text on muted surface | `#5C4B59` | `#ECE6F3` | 6.59:1 | AA | Good |
| Primary button text | `#FFFFFF` | `#6A359C` | 8.07:1 | AAA | Excellent |
| Primary button hover | `#FFFFFF` | `#4A2270` | 11.97:1 | AAA | Excellent |
| Success on surface / bg | `#1F7A4C` | `#FFFFFF` / `#E8F5ED` | 5.32:1 / 4.74:1 | AA | Good |
| Warning on surface / bg | `#9A5B00` | `#FFFFFF` / `#FFF4E5` | 5.43:1 / 4.99:1 | AA | Good |
| Danger on surface / bg | `#B42318` | `#FFFFFF` / `#FDEBEA` | 6.57:1 / 5.71:1 | AA | Good |
| Toast text / error toast | `#FFFFFF` | `#261610` / `#B42318` | 17.43:1 / 6.57:1 | AAA / AA | Good |
| **Control border on surface** | `#D4C8E3` | `#FFFFFF` | **1.59:1** | **Fail (UI 3:1)** | Inputs/buttons blend softly into white panels |
| **Editor outline on canvas** | `#8A8F98` | `#F6F4F9` | **2.97:1** | **Fail (UI 3:1)** | Just under 3:1 on canvas background |
| **Editor hint on white label** | `#98A2B3` | `#FFFFFF` | **2.58:1** | **Fail (UI 3:1)** | Dashed empty-element boxes are faint |
| Guide on white label | `#E0007A` | `#FFFFFF` | 4.72:1 | AA | Good |
| Footer `LK-Logo.svg` on surface | `#3366CC` | `#FFFFFF` | 5.37:1 | AA | Passes, but blue clashes with violet/brown palette |
| Footer `LK-Logo.svg` on muted | `#3366CC` | `#ECE6F3` | 4.39:1 | AA-lg/UI | Slightly below 4.5:1 if rendered on muted bg |

### 1.2 Dark Mode (`:root[data-theme='dark']`)

Resolved HSL values in `styles.css:55–57`:
- `--lp-bg`: `hsl(270 40% 2.5%)` → **`#060409`**
- `--lp-surface`: `hsl(270 40% 3.7%)` → **`#09060D`**
- `--lp-surface-muted`: `hsl(270 38% 9.6%)` → **`#180F22`**

| Pairing | Foreground | Background | Ratio | WCAG 2.1 Result | Notes |
| --- | --- | --- | --- | --- | --- |
| Primary text on bg / surface | `#F3EEF8` | `#060409` / `#09060D` | 17.88:1 / 17.63:1 | AAA | Slightly harsh (very high contrast on near-black) |
| Muted text on bg / surface | `#C2B3D1` | `#060409` / `#09060D` | 10.36:1 / 10.22:1 | AAA | Very readable |
| **Primary button text** | `#FFFFFF` | `#9A60D4` | **4.20:1** | **Fail (AA 4.5:1)** | Normal 13px white text is under AA |
| **Primary button hover** | `#FFFFFF` | `#B07CE8` | **3.05:1** | **Fail (AA 4.5:1)** | Gets *worse* on hover |
| Accent text on surface | `#9A60D4` | `#09060D` | 4.79:1 | AA | Barely passes |
| **Accent on muted surface** | `#9A60D4` | `#180F22` | **4.42:1** | **Fail (AA 4.5:1)** | Barely fails on hover/tab states |
| Success on surface / bg | `#4ADE80` | `#09060D` / `#203C2E` | 11.55:1 / 6.90:1 | AAA / AA | Good |
| Warning on surface / bg | `#FBBF24` | `#09060D` / `#4A351C` | 12.06:1 / 6.92:1 | AAA / AA | Good on UI surfaces |
| Danger on surface / bg | `#F87171` | `#09060D` / `#482322` | 7.28:1 / 4.93:1 | AAA / AA | Good on UI surfaces |
| **UI border on surface** | `#4D3563` | `#09060D` | **1.92:1** | **Fail (UI 3:1)** | Weak input/button/panel delineation |
| **Canvas vs. panel separation** | `#060409` | `#09060D` | **1.01:1** | **Virtually identical** | Workspace and panels blur together on OLED/matte displays |
| **Toast vs. canvas bg** | `#180F22` | `#060409` | **1.10:1** | **Very flat** | `.toast` has no border or `box-shadow` |
| **Hint text on white label** | `#C2B3D1` | `#FFFFFF` | **1.97:1** | **Fail (AA 4.5:1)** | `‹placeholder›`, `leer`, `Code zu klein` nearly invisible |
| **Hint box on white label** | `#C2B3D1` | `#FFFFFF` | **1.97:1** | **Fail (UI 3:1)** | Dashed box fades into white paper |
| **Error hint on white label** | `#F87171` | `#FFFFFF` | **2.77:1** | **Fail** | Red error hint/box loses urgency on white label |
| **Margins & warn badge on white label** | `#FBBF24` | `#FFFFFF` | **1.67:1** | **Fail** | Margin dashed line & `⚠` badge almost vanish |
| **Die-cut outline on white label** | `#AEB6C2` | `#FFFFFF` | **2.04:1** | **Fail (UI 3:1)** | Fine outside, faint on label edge |
| **Smart guide / sim outline on white label** | `#FF66B3` | `#FFFFFF` | **2.69:1** | **Fail (UI 3:1)** | Fine on dark outer stage, faint across white label |
| **Selection box on white label** | `#9A60D4` | `#FFFFFF` | **4.20:1** | AA-lg/UI | Acceptable for stroke, softer than light mode |
| Footer `LK-Logo.svg` on surface | `#3366CC` | `#09060D` | 3.75:1 | AA-lg/UI | Lower contrast; black SVG stroke disappears on dark bg |

### 1.3 Additional Color & Surface Findings
- **Hardcoded `#fff` preview frames in dark mode**: `.carrier-preview canvas` (`styles.css:388`) and `button.preview` (`styles.css:655`) stay stark `#FFFFFF` with no subtle surrounding matte/padding, creating bright "flashlights" in dark mode.
- **Hardcoded canvas overlay colors in `src/ui/editorCanvas.js`**: Lines 281, 301, and 335 hardcode `rgba(255, 170, 0, 0.18)`, `rgba(220, 0, 0, 0.85)`, and `rgba(80, 80, 80, 0.55)`. Centralizing them as CSS tokens keeps simulation overlays consistent with the theme.
- **Static `<meta name="theme-color" content="#4A2270">`**: Browser/PWA title bar stays deep violet (`1.68:1` vs dark `#09060D` surface) regardless of light/dark toggle.
- **Disabled state readability**: `button:disabled { opacity: 0.45 }` drops contrast to ~3.95:1 (light) / ~4.03:1 (dark) while looking slightly murky; fine for disabled controls, though slightly higher background distinction helps distinguish disabled from enabled states.
- **Color-only warning cues**: In print simulation, margin violations rely on red pixels over white/black labels, and job table rows use only pale green/red backgrounds (`.entry-printed`, `.entry-failed`). Adding clear icon/text indicators ensures usability for color-blind users.

### 1.4 Verified Color Recommendations
- **Separate paper-canvas tokens from UI-theme tokens**: Because thermal labels are always white paper (`#FFFFFF`), introduce dedicated on-label tokens that stay dark-on-white in *both* themes:
  - `--lp-label-hint-text: #5C4B59` (**8.06:1** on `#FFFFFF`)
  - `--lp-label-outline: #6B7280` (**4.83:1** on `#FFFFFF`)
  - `--lp-label-warning: #9A5B00` (**5.43:1** on `#FFFFFF`)
  - `--lp-label-danger: #B42318` (**6.57:1** on `#FFFFFF`)
  - `--lp-label-guide: #C8006C` (**5.72:1** on `#FFFFFF`)
- **Fix dark-mode primary button contrast**:
  - Option A (keep white text): `--lp-accent: #7C3FBD` (**6.36:1** with `#FFFFFF`), `--lp-accent-hover: #6A359C` (**8.07:1**) or `#824BC0` (**5.65:1**).
  - Option B (keep light violet button): use dark ink `#1A0E24` on `#B07CE8` (**6.09:1**).
- **Raise dark-mode surface elevation steps** (e.g., canvas `#100C16`, panel/header `#17121F`, muted/card `#221B2E`) so header, workspace, sidebar, and toasts separate cleanly without heavy borders. Add `border: 1px solid var(--border)` and `box-shadow` to `.toast`.
- **Strengthen interactive control borders** toward ≥ 3:1 (e.g., light `#8B7A9E` = **3.91:1** on `#FFFFFF`; dark `#7E5A9B` = **3.40:1** on `#15101D`) while keeping subtle dividers lighter.
- **Sync `theme-color` meta tag** inside `src/ui/theme.js` whenever theme changes.
- **Optional subtle canvas grid/matte** behind the white label so users can clearly see label boundaries in both modes, especially when labels have rounded corners or white borders.
- **Restyle `img/LK-Logo.svg`** to use `currentColor` or a theme-friendly monochrome/violet variant so it harmonizes with the app palette in both modes.

---

## 2. Large-Screen & Small-Screen Usability

Currently `styles.css` only has **two** media queries: `@media (max-width: 900px)` (lines 894–904) and `@media (max-width: 600px)` (lines 878–892, only for `#help-dialog`).

### 2.1 Small Screens (≤ 900px and Phones 360–430px)

| Issue | Where | Impact |
| --- | --- | --- |
| Permanent `padding-right: 150px` on `.toolbar` | `styles.css:182` | On a 390px phone, only ~228px remains for brand + 7 toolbar groups, creating 7–10 wrapped rows and pushing the canvas off screen. |
| Fixed-position utility buttons collide | `styles.css:208–229` | `.pwa-install` (`right: 96px`) overlaps `.help-toggle` (`right: 54px`) and toolbar controls on narrow and desktop screens alike. |
| Non-wrapping `.statusbar` clips content | `styles.css:479–488` | `white-space: nowrap; overflow: hidden` cuts off `#status-info`, `#status-warnings`, and `.zoom` buttons at narrow widths. |
| Rigid `minmax(420px, 1fr)` row below 900px | `styles.css:897` | In mobile landscape or short viewports, the sidebar is forced completely below the fold; in portrait, users must scroll past everything to inspect/print. |
| `body { height: 100% }` instead of `100dvh` | `styles.css:87–91` | Mobile browser address bars can clip the bottom statusbar/footer. |
| Small touch targets | `styles.css:113–149`, `src/ui/editorCanvas.js:130, 151` | Buttons (~27px tall), inputs (~26px tall), SVG resize handles (`9px`), and hit areas (`10px`) are well below the recommended 44×44px touch target size. |
| No touch multi-select or pan/pinch zoom | `src/ui/editorCanvas.js:389–500` | Multi-select relies on `Shift`/`Ctrl`/`Cmd`-click; touch devices have no marquee drag-select, two-finger pan, or pinch-zoom. |
| Tabs lack overflow handling | `styles.css:268–274` | `"Entwurf"`, `"Drucksimulation"`, `"Serie & Kontaktbogen"` can squeeze or wrap awkwardly on 320–380px screens. |
| Toast positioning collides on mobile | `styles.css:726–743` | `right: 16px; bottom: 16px; max-width: 420px` can sit on top of the zoom controls / statusbar and touch the left edge on small phones. |
| Hover-zoom footer logo | `styles.css:523–531` | `.repo-link img` scales `1.5×` on focus/hover and can overlap adjacent timestamp text on narrow screens. |

**Recommendations for small screens**
- Replace `padding-right: 150px` + `position: absolute` buttons with normal flexbox layout (`flex-wrap`, `margin-left: auto`).
- Below `900px`, switch to a **mobile-friendly layout**: compact single-row top bar + overflow menu (`⋯`) or bottom action bar, horizontal scrollable `.tabs`, and a toggleable bottom sheet/drawer (or top-level tab) so users can jump between **Canvas**, **Properties**, and **Printer** without long scrolling.
- Allow `.statusbar` to wrap cleanly (or move `#status-info` into a compact badge and keep only Record Nav + Zoom pinned).
- Increase touch target sizes under `@media (pointer: coarse)` (e.g., `min-height: 40px–44px` for buttons/inputs, `16–20px` visual handles with `24px+` invisible hit targets in SVG).
- Use `height: 100dvh` on `html, body` (with `100%` fallback).
- On `< 600px`, inset `.toasts` symmetrically (`left: 12px; right: 12px; bottom: 56px`) so they stay readable and clear the statusbar.

### 2.2 Large Screens (1440px, 1920px, Ultrawide 2560px+)

| Issue | Where | Impact |
| --- | --- | --- |
| Fixed `340px` sidebar width | `styles.css:253` | Cannot resize or collapse; the 5-column Job Protocol table (`src/ui/printerPanel.js:613–624`) constantly overflows horizontally inside ~316px inner width. |
| `fit` zoom capped at `6×` | `src/ui/editorCanvas.js:84` | Tiny labels (e.g., 25×15mm or 30×12mm) stay small in the middle of a large empty viewport on 4K/ultrawide screens (manual zoom goes to `12×`). |
| Forced tab switching on wide screens | `index.html:76–82, 99–103` | Plenty of horizontal room goes unused; users cannot view **Editor + 1-Bit Simulation** or **Inspector + Printer** side by side. |
| Unbounded full-width Batch forms | `styles.css:572–610` | In `"Serie & Kontaktbogen"`, the paste `textarea` and mapping toolbar stretch across 1500–2500px, reducing scannability. |
| Empty right padding on desktop header | `styles.css:182` | When `#pwa-install` is hidden, `padding-right: 150px` leaves unnecessary empty space left of `"Hilfe"`. |

**Recommendations for large screens**
- Make the sidebar resizable (e.g., drag handle, `clamp(320px, 24vw, 480px)`) and collapsible to give the canvas maximum room.
- Raise the auto-fit cap (e.g., up to `10×` or `12×` to match manual zoom) or add a visible zoom percentage readout (`100%`, `400%`) beside `− / Einpassen / +`.
- On `≥ 1440px`, offer an optional **Split View** toggle showing **Entwurf** and **Drucksimulation** side by side so changes to `Schwelle`, `Dichte`, text size, or barcodes can be verified in real time.
- Constrain `.import` and `.mapping` inside `.batch` with a comfortable `max-width` (e.g., `1100px`) or a two-column layout (Import controls on the left, Mapping preview table on the right).

---

## 3. Header (`.toolbar`) UI & UX Review

### Issues Found
1. **Critical overlap bug (`#pwa-install` vs `#help-toggle`)**:
   - `.theme-toggle`: `right: 12px`, `width: 34px` (occupies `12px–46px` from right)
   - `.help-toggle`: `right: 54px`, width ~54px for `"Hilfe"` (occupies `54px–108px` from right)
   - `.pwa-install`: `right: 96px`, width ~95px for `"Installieren"` (occupies `96px–191px` from right)
   - Result: `#pwa-install` **overlaps `#help-toggle` by ~12px** and extends **~41px past `.toolbar`'s `150px` right padding** into the wrapped toolbar buttons.
2. **Overcrowded single-tier bar (~22 controls)**: Brand, size preset, New, Import, Export, built-in template picker, Undo, Redo, 5 Add buttons, 4 Edit buttons, Grid, Guides, Install, Help, and Theme toggle all compete on equal visual weight with **no vertical dividers** between groups.
3. **Irrelevant controls shown in Batch view**: Switching to `"Serie & Kontaktbogen"` leaves `+ Text`, `+ Rechteck`, `+ Linie`, `+ QR`, `+ Barcode`, `Raster`, `Hilfslinien`, `Duplizieren`, `Löschen`, `Gruppieren`, and `Lösen` visible and active even though they only apply to the Editor view (some even yank the user back to `edit` unexpectedly, or do nothing).
4. **Confusing `#preset` vs `"Neu"` pairing**: Selecting a size in `#preset` does *not* resize the active label — it only stores the size for the next click on `"Neu"`. This is non-obvious and only explained on hover.
5. **Stale `#built-in-template` dropdown**: After loading a built-in template, the `<select>` stays stuck on that option even after editing or loading another file. Users can't tell if it's modified, and can't re-select the same template to reset without choosing another option first.
6. **Ambiguous `"Import"` label**: Header `"Import"` only accepts JSON templates (data import is in Batch), while drag-and-drop handles both JSON templates and CSV/TSV/JSON data.
7. **Duplicate actions**: `Duplizieren`, `Löschen`, `Gruppieren`, and `Lösen` appear in both the header and the sidebar Inspector.
8. **Missing template identity & save status**: There is no active document title/filename or unsaved-changes indicator (`•`).
9. **Icon-only accessibility issue**: `↶` / `↷` have no `aria-label`, and `tooltips.js:228` calls `node.removeAttribute('title')`, stripping the fallback accessible name.

### Suggested Header Redesign
Split into **two clear, lightweight tiers** (all flexbox, zero `position: absolute`):
- **Tier 1 — App Bar (always visible, single row)**:
  - Left: Logo + `BetterNiimBlue` + subtle active label name/size badge (e.g., `50 × 30 mm · 203 dpi`).
  - Center/Left: `Neu ▾` (dropdown menu with presets & built-in templates, eliminating the confusing standalone `#preset` + stuck `#built-in-template` selects), `Vorlage importieren`, `Exportieren` (with subtle shortcut badge).
  - Right (`margin-left: auto`): Printer connection status pill + quick `Drucken` primary button (so users don't have to dig inside the Printer tab!), `Installieren` (when available), `Hilfe`, and Theme toggle.
- **Tier 2 — Contextual Canvas Toolbar (shown in `Entwurf` / `Drucksimulation` only, hidden in `Serie & Kontaktbogen`)**:
  - Group 1: `↶` / `↷` (with proper `aria-label="Rückgängig"` / `aria-label="Wiederholen"`).
  - Group 2: `+ Text`, `+ Rechteck`, `+ Linie`, `+ QR`, `+ Barcode`.
  - Group 3: `Duplizieren`, `Gruppieren`, `Lösen`, `Löschen` (or move purely to a floating mini-toolbar near the selected element / Inspector to cut header clutter).
  - Group 4: `Raster` + `Hilfslinien`.
  - Separate groups with crisp `1px` vertical dividers (`border-left: 1px solid var(--border)`).

---

## 4. Sidebar (`.sidebar`) UI & UX Review

### Issues Found
1. **Confusing tab label & fragmented settings**:
   - The **`Etiketten`** tab actually edits *selected element properties* most of the time (and label/print defaults only when nothing is selected).
   - The **`Einstellungen`** tab contains only **2 settings** (tooltip toggle + delay), while other settings live in **3 other places**: printer overrides inside `Drucker` under a *second* heading also called `Einstellungen`, label DPI/density/threshold inside `Etiketten`, and the theme toggle in the header.
2. **Overloaded `Drucker` tab (7 stacked sections, heavy scrolling)**:
   - Connection + Auto-connect + Status/RFID + Diagnostics (`<details>`) + Overrides (`Einstellungen`) + Carrier Layout (`Druckanordnung` + preview + advanced `<details>`) + Print buttons (`Drucken`) + Job Protocol (`Job-Protokoll` 5-column table) + Calibration (5 inputs + preview + buttons) all live in one long scroll column.
   - Frequent action **`Aktuelles Etikett drucken`** is buried halfway down the panel.
3. **150ms tab-switching layout jump**:
   - In `src/main.js:71–89` and `styles.css:286–301`, the outgoing panel remains visible (no `hidden`) for 150ms while the incoming panel becomes visible immediately. Because both are `flex: 1` inside `.sidebar`, **both panels stack vertically at 50% height for 150ms** and then snap back!
4. **No Layers / Elements list**:
   - When overlapping elements exist or a frame/text is hidden behind another, there is no list to inspect z-order, lock status, group membership, or raw IDs (`text-1`, `rect-2`), and no way to click-select by name.
5. **Missing alignment & distribution tools**:
   - Users only get `⤒ Vorn / ↑ / ↓ / ⤓ Hinten` (z-order), with no one-click **Align Left/Center/Right/Top/Middle/Bottom**, **Center on Label**, or **Distribute** controls.
6. **Number inputs ignore declared `step` values**:
   - `src/ui/inspector.js:98` hardcodes `step: 'any'`, ignoring `num(..., { step: 0.5 })`, `0.05`, `0.1`.
   - `src/ui/printerPanel.js:399` also sets `step: 'any'` (putting the real step in `dataset.step`), so keyboard Up/Down and spinner arrows step by `1` instead of `0.1` / `0.001`.
7. **Poorly suited `Job-Protokoll` table width**:
   - 5 columns (`Seite`, `Etikett`, `Gesendet`, `Status`, `↻`) with `white-space: nowrap` overflow a 316px inner sidebar width, requiring horizontal scrolling on nearly every print job.
8. **Tiny/unclear footer timestamp**:
   - `#commit-stand` (`styles.css:518–522`) is `10px` with no label (e.g., `Stand: 31.12.2026 18:44`). `.sidebar .statusbar` uses `align-items: end` which feels slightly off next to the button row.
9. **WAI-ARIA tabs polish**:
   - Workspace tabs (`index.html:76–80`) lack `aria-controls`; neither tablist supports Left/Right arrow keyboard navigation.

### Suggested Sidebar Improvements
- **Rename & rebalance tabs** to match mental models:
  - **`Entwurf`** (or **`Inspektor`**): Element properties when selected, Label + Print (`Dichte`, `Schwelle` as range sliders + number inputs!) + Carrier mode toggle when nothing selected, **plus a collapsible Layers list** at the bottom.
  - **`Drucken`**: Pin **Connection status** + **Copies / Print Current / Print Selected** in a compact **sticky header** so printing is always 1 click away! Group `Kalibrierung`, `Druckanordnung` (or move carrier setup to `Entwurf`), `Erweiterte Geräte-Overrides`, and `Bluetooth-Diagnose` into collapsible `<details>` accordions.
  - **`Einstellungen`**: Consolidate Theme (System / Light / Dark), Tooltips, and Printer Defaults/Overrides here — removing the duplicate `Einstellungen` heading inside `Drucker`.
- **Fix the 150ms tab flicker**: Either switch panels instantly (`hidden` toggle with a crisp fade-in animation only on the incoming panel via `@keyframes`) or stack panels in `display: grid; grid-area: 1 / 1` during transition so they never squish vertically.
- **Upgrade `Job-Protokoll` to compact list cards** (2 lines per entry: `#1 · Label name` + retry button on line 1, `1/1 · gedruckt` status badge on line 2) so nothing scrolls horizontally in 340px.
- **Fix `step` attributes** on inspector and calibration number inputs so spinner buttons and arrow keys step smoothly (`0.1 mm`, `0.5 pt`, `0.05 mm`, `0.001` scale).
- **Add quick alignment buttons** inside the Inspector (`Links`, `Mitte`, `Rechts`, `Oben`, `Mitte V`, `Unten`, plus `Auf Etikett zentrieren`).

---

## 5. General UX & Workflow Suggestions

1. **Protect against accidental data loss**:
   - `Datensätze leeren` in `batchPanel.js:85` calls `store.setRecords([])` with **no undo** and **no confirmation** (`src/state.js:356–362`). Add either undo support for records or a confirmation dialog / "Rückgängig" toast button.
   - `Neu` and built-in template selection replace the canvas immediately. Keep undo working, and consider an inline toast **Rückgängig** action button (clickable, not just text saying `Strg/Cmd+Z`).
2. **Preserve `aria-label` in `src/ui/tooltips.js`**:
   - Before calling `node.removeAttribute('title')` (line 228), ensure icon-only buttons already have `aria-label` (or copy the `title` text into `aria-label` when a button has no readable text).
3. **Add visual zoom readout & Ctrl/Cmd + Scroll zoom**:
   - Users editing precision labels benefit greatly from seeing `250%` between `−` and `+`, plus standard `Ctrl/Cmd + Wheel` zoom and `Space + Drag` panning.
4. **Live `Schwelle` (threshold) slider**:
   - Making `Schwelle (1–254)` a slider next to the number input makes 1-bit dithering/threshold tuning intuitive, especially when paired with Simulation view.
5. **Clearer statusbar alignment & info**:
   - Change `.statusbar { align-items: end; }` (`styles.css:481`) to `align-items: center;`. Keep `#status-warnings` clickable so clicking a warning jumps straight to the Simulation tab or highlights the offending element.
6. **Accessible status badges & empty states**:
   - Add small icons/prefixes (`✓`, `✕`, `⏳`) to Job Protocol rows alongside color highlights.
   - In `Drucksimulation`, explain *why* margins are tinted orange/red via a compact legend (e.g., `■ Orange = Randzone`, `■ Rot = Druck im Rand`).
7. **Consistent button/action vocabulary**:
   - Add `"Stand: "` before the date in `#commit-stand` (`index.html:142`) and bump font size from `10px` to `11px` for readability.
   - Add `Ctrl/Cmd+K` or a subtle tooltip shortcut list in the Help dialog for faster power-user onboarding.
8. **Add a `lint` script**:
   - `package.json` currently has no `lint` script (which showed up during automated checks); adding a lightweight check (e.g., ESLint or `node --check` across `src/`) helps catch UI regressions early.

---

## 6. Prioritized Implementation Roadmap

| Priority | Effort | Change |
| --- | --- | --- |
| **P0** | Low | Replace `position: absolute` header buttons & `padding-right: 150px` with flexbox layout (fixes `#pwa-install` overlap + mobile toolbar width). |
| **P0** | Low | Add dedicated on-label overlay CSS tokens so hints, errors, margins, die-cut, and guides remain ≥ 4.5:1 / 3:1 on `#FFFFFF` in dark mode. |
| **P0** | Low | Fix dark-mode `--lp-accent` / `--lp-accent-hover` contrast for `#FFFFFF` primary buttons (≥ 4.5:1). |
| **P0** | Low | Fix `src/ui/tooltips.js` stripping `title` without preserving `aria-label` on icon-only buttons (`↶`, `↷`, `↑`, `↓`, `⤒ Vorn`, `⤓ Hinten`, `↻`). |
| **P1** | Low | Fix sidebar 150ms tab-switching flex squish bug (`src/main.js` / `styles.css`). |
| **P1** | Low | Fix `.statusbar` alignment (`align-items: center`), mobile wrapping, `100dvh`, and mobile toast insets. |
| **P1** | Low | Respect declared `step` values on Inspector and Calibration number inputs. |
| **P1** | Low | Adjust dark-mode surface elevation steps, borders, `.toast` border/shadow, and `theme-color` meta sync (update `tests/theme.test.js` accordingly). |
| **P1** | Medium | Pin Connection + Print button at top of `Drucker`, collapse secondary sections into `<details>`, and switch Job Protocol to compact list cards. |
| **P1** | Medium | Add undo/confirmation for `Datensätze leeren` and clickable `Rückgängig` action in toasts for `Neu` / template switches. |
| **P2** | Medium | Split header into App Bar + contextual Canvas Toolbar (hidden in Batch mode); unify `#preset` + `#built-in-template` into `Neu ▾`. |
| **P2** | Medium | Rebalance sidebar tabs (`Inspektor`, `Drucken`, `Einstellungen`), add collapsible Layers list and Align/Center-on-label controls. |
| **P2** | Medium | Add mobile drawer/tab toggle below `900px` and increase coarse-pointer touch target sizes. |
| **P2** | High | Large-screen enhancements: resizable sidebar, optional Editor + Simulation split view, zoom `%` readout + `Ctrl/Cmd+Wheel` zoom, `Schwelle` slider. |
