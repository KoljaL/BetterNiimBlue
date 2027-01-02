<div align="center">
  <img src="./img/BNB-Logo.svg" alt="BetterNiimBlue logo" width="120">

  # BetterNiimBlue

  **Design labels for NIIMBOT printers and print them directly from the browser.**

  **English** · [Deutsch](./README.de.md)

  [Open App](https://koljal.github.io/BetterNiimBlue/) · [User Guide](#user-guide) · [JSON Import](./JSON-Import.md)

  <a href="https://github.com/MultiMote"><img src="https://github.com/MultiMote.png?size=40" alt="MultiMote" width="24" height="24"></a>
  With thanks to [MultiMote](https://github.com/MultiMote) for [NiimBlueLib](https://github.com/MultiMote/niimbluelib), which powers printer communication, and for [NiimBlue](https://niim.blue).
</div>

## Contents

- [Quick Start](#quick-start)
- [Printers & Browsers](#printers--browsers)
- [Install as App](#install-as-app)
- [Features](#features)
- [BetterNiimBlue and NiimBlue](#betterniimblue-and-niimblue)
- [Data & Offline Use](#data--offline-use)
- [Feedback & Support](#feedback--support)
- [User Guide](#user-guide)
- [For Developers](#for-developers)

![The BetterNiimBlue editor with a sample label](./img/screenshot-editor.png)

## Quick Start

1. Open [BetterNiimBlue](https://koljal.github.io/BetterNiimBlue/) in Chrome or Edge.
2. Turn on your printer and connect it under **Print** via Bluetooth or USB.
3. Choose a template or design your own label.
4. Check the output in **Print simulation** and run a test print under **Print**. Adjust calibration if needed.

The full [User Guide](#user-guide) below explains every workflow and feature. Clicking **Help** inside the app opens the exact same guide.

## Printers & Browsers

BetterNiimBlue uses NiimBlueLib to communicate with NIIMBOT printers. Supported models are detected automatically whenever possible; built-in presets are also provided for **B1, B21, D11, and D110**. This is not a certified compatibility list: the printing pipeline has been tested with simulated transport rather than exhaustively with physical hardware.

Actual compatibility depends on model, firmware, connection method, and browser. The [NiimBlueLib test list](https://github.com/MultiMote/niimbluelib/issues/1) provides a rough reference for the library but does not guarantee compatibility with BetterNiimBlue. Always start with a test print and verify printed QR codes and barcodes with a scanner.

**Chrome or Edge** are recommended; testing so far has focused on Chromium. Bluetooth and USB support also depend on your operating system and hardware. Web Bluetooth supports Bluetooth Low Energy (BLE) only, not classic Bluetooth SPP. USB uses Web Serial. Safari and Firefox do not expose the required printer APIs out of the box.

## Install as App

In supported browsers, click **Install** in the header to add BetterNiimBlue to your desktop or home screen. The browser controls whether the install prompt is offered.

On iPhone and iPad, Safari lets you add the site via **Share → Add to Home Screen**. Installing does not add missing printer APIs and does not guarantee offline availability.

## Features

- **Design labels:** Combine text, rectangles, ellipses, lines, built-in symbols, custom SVG graphics, QR codes, and Code 128 barcodes.
- **Use templates:** Pick built-in designs, save custom templates in the browser, and export/import them as JSON files.
- **Batch printing:** Import data from JSON, CSV, or TSV and inject values per label with placeholders, sequence numbers, and date fields.
- **Multiple labels per carrier:** Arrange small labels on a continuously printable carrier sheet; a built-in planner suggests layouts for up to five labels.
- **Prepare for printing:** Simulate 1-bit output, calibrate print position, and pause, resume, or retry print jobs.
- **Work precisely:** Snap grid, smart guides, rulers, alignment, grouping, layers, and keyboard shortcuts speed up editing.
- **Export output:** Save templates as JSON and selected labels as PNG contact sheets.
- **Customize the UI:** Switch between English and German (or follow your browser language), toggle light/dark mode, and adjust tooltip behavior.

More details, file formats, and shortcuts are listed in the [User Guide](#user-guide) and [JSON-Import.md](./JSON-Import.md).

## BetterNiimBlue and NiimBlue

[NiimBlue](https://niim.blue) by MultiMote is a separate application that also builds on NiimBlueLib. Both projects provide a label editor along with Bluetooth and USB printing.

- BetterNiimBlue focuses on its own workspace with a template gallery, batch management, calibration, and multi-label carrier layout planning.
- NiimBlue describes itself as offline-capable and offers standalone apps for Android and Windows. BetterNiimBlue can be installed as a web app, but does not guarantee full offline availability.

This list highlights differences rather than providing an exhaustive feature comparison.

## Data & Offline Use

Templates, records, settings, and calibration profiles are stored locally in your browser storage. Other browsers and devices do not share this data, and clearing browser data will delete it. **Export important templates as JSON backups.** Template exports do not include records or calibration profiles.

The installable web app is not a full offline edition: availability after an offline reload is not guaranteed.

## Feedback & Support

Questions, bug reports, or printer test results are welcome via [GitHub Issues](https://github.com/KoljaL/BetterNiimBlue/issues). When reporting printer issues, please include model, firmware, browser, OS, and connection type. Review diagnostic output for personal details and device IDs before sharing.

## User Guide

<!-- BEGIN GENERATED HELP -->
### Quick Start & Orientation

BetterNiimBlue designs labels for NIIMBOT printers directly in the browser. Open https://koljal.github.io/BetterNiimBlue/ in Chrome or Edge. Alternatively, start the app through a local web server.

Opening the HTML file directly (file://) does not work because of ES modules. Safari and Firefox do not support the required printer interfaces.

Click **New ▾** to create a blank template in a preset format or reopen one of your recent drafts. Creating a new template replaces the current draft (after confirmation if there are unsaved changes).

Adjust the sample elements or add text, rectangles, ellipses, lines, QR codes, Code 128 barcodes, symbols, or SVG graphics.

Click **Templates** in the header to browse your custom templates and built-in system templates with live previews and format filters (**All**, “50 × 30”, “2 × 25 × 30”, “Custom”). Custom templates appear above system templates and are stored locally in this browser.

Custom templates can be renamed inline, overwritten after confirmation, deleted (along with linked recent drafts), or imported as JSON files (single or multi-select).

Double templates use multiple mode: set copies to 2 for two identical labels, or print two records. A single label leaves the second slot empty.

Workspace overview:

- **Design** shows the editable workspace with toggleable millimeter rulers.
- **Print simulation** shows the black-and-white print image.
- **Batch** manages data records and their previews.
- On the right, **Element** shows properties for the current selection and **Label** shows label settings and the layer list.
- **Print** contains connection, print jobs, and calibration; **Settings** contains language, appearance, and tooltip options.

**Help** next to the light/dark icon opens this guide. Close it with **Close**, Escape, or clicking the dimmed backdrop.

Tooltips explain controls on hover or keyboard focus. Press Escape to dismiss a tooltip.

The light/dark icon saves your appearance locally without changing the label or printed output.

### Templates, Records & Safe Storage

**Open** lets you pick one or more JSON label template files. A single file is saved as a custom template and opened in the editor; multiple files are imported directly into Custom templates without replacing your current working draft. Duplicate names receive a unique suffix instead of overwriting existing templates.

**Save ▾** offers **Save as custom template (browser)** (local browser storage) and **Export as JSON** (downloads a JSON backup file without records or calibration; Ctrl/Cmd+S).

You can drag template JSON files, a record file (.json, .csv, .tsv, .txt), or a vector SVG file (.svg) into the window. A JSON object is treated as a template, and a JSON array as a record list.

Raster images such as PNG, JPG, GIF, WebP, BMP, or TIFF are rejected on import. Legacy templates containing “version” or text “inverted” are intentionally rejected with an error message.

The full template and record format with examples is documented in JSON-Import.md in the repository.

Your active draft, recent drafts, custom templates, records, settings, calibration, and last paired Bluetooth device are stored in this browser’s LocalStorage. Autosave keeps your draft locally and updates the status indicator, but it does not replace an explicit save or export backup. When leaving a modified draft, you can choose to save it as a custom template, discard changes, or cancel.

If storage is blocked or full, a warning appears. Custom templates store only the template JSON, not records, calibration, or print history.

### Settings, Language & Tooltips

The **Settings** tab in the sidebar contains language, appearance, and tooltip display options.

Under **Language**, choose **System / Browser** (follows your browser language; German uses Deutsch, everything else uses English), **English**, or **Deutsch**. Switching languages updates the entire interface immediately without changing your document, saved templates, records, or calibration.

**Show tooltips** turns all application tooltips on or off.

Disabling tooltips immediately hides any visible tooltip.

**Tooltip delay** runs from 0 to 2000 milliseconds. The slider and number field stay synchronized. 0 ms shows tooltips immediately; 500 ms is the default.

Keyboard focus and mouse hover use the same delay.

Invalid delay values are marked as input errors and ignored. The last valid value is kept.

Settings are saved locally in the browser; storage problems trigger the existing storage warning.

Under Browser data, **Export JSON** downloads all BetterNiimBlue LocalStorage keys (bnb.\*) and raw string values 1:1 as a JSON backup. **Delete all data** deletes only BetterNiimBlue LocalStorage entries (bnb.\*) after confirmation and reloads the app, leaving other apps’ entries untouched.

### Install as App

Click **Install** at the top. Supported Chromium browsers then open the native install dialog.

Installation is optional; the app never triggers it automatically. When the prompt is unavailable, the app shows instructions for Chrome, Edge, Safari, or other browsers.

The installed app appears on your home screen or desktop app launcher. Once launched standalone, the install button is hidden.

The browser decides whether and when installation is offered.

The PWA requires a secure context: localhost for local testing or HTTPS when hosted. Without HTTPS, or in unsupported browsers and platforms, manual installation may remain possible or unavailable.

The PWA is not a full offline version. The service worker intentionally does not maintain an app cache and does not guarantee availability after an offline reload.

Saved templates and data remain in LocalStorage, and Bluetooth/USB printing continues to operate within existing browser limits.

### Selecting, Moving & Arranging Elements

Click an element to select it and show its properties under **Element**. Dragging moves unlocked elements.

Click empty canvas space to clear selection and display label settings on the right. Marquee drag on empty space selects every element it touches.

Shift-click, Ctrl/Cmd-click, or Shift-drag expands or reduces the selection. In groups, Alt-click selects an individual member.

Drag selection handles to resize elements; for lines, drag the endpoints. Hold Shift while dragging a QR corner to lock an exact 1:1 square.

Hold Alt while dragging a handle to disable snapping. Arrow keys nudge selection by 0.1 mm; Shift+Arrow nudges by 1 mm.

Locked elements can still be selected and edited through properties, but cannot be moved or resized on the canvas.

**Duplicate** creates copies of the selection. **Delete** removes the selection.

**Group** links two or more selected elements so they move and select together; **Ungroup** removes their grouping without deleting elements.

Under **Arrange**, you will find alignment actions (Left, Center X, Right, Top, Center Y, Bottom, center on label), distribute (for three or more elements), layer buttons (↑, ↓, **⤒ Front**, **⤓ Back**), plus **Fill width** and **Fill height** to fit to label margins.

The collapsible layer list under **Label** shows every element with its name, lock state, selection, and Z-order. Clicking a warning in the status bar or on a batch card jumps to the affected elements; Alt-click in the status bar opens Print simulation.

Grid sets the snap increment; “off” disables snapping. Guides help align edges, centers, and margins.

**Rulers** toggles millimeter rulers at the top and left of Design view. They follow format, zoom, and scroll position and do not appear in simulation, batch, or export. All three options are independent.

Zoom controls affect only screen display. **Fit** fits the label into the available workspace.

- Undo: Ctrl/Cmd+Z.
- Redo: Ctrl/Cmd+Y or Ctrl/Cmd+Shift+Z.
- Copy/Paste: Ctrl/Cmd+C and Ctrl/Cmd+V (outside input fields and open dialogs; paste offsets consecutively by 2 mm).
- Select all: Ctrl/Cmd+A.
- Duplicate: Ctrl/Cmd+D.
- Delete: Delete/Backspace outside input fields.
- Group: Ctrl/Cmd+G.
- Ungroup: Ctrl/Cmd+Shift+G.

Double-clicking text or a code focuses its content field.

### Properties, Text & Codes

With no selection, configure label width, height, corner radius, resolution, and margins. Sizes and positions are in millimeters.

Resolution in dpi controls pixel conversion and should match the printer. Margins are guides only and do not automatically move content.

With a selection, you can set a readable **Name** for the layer list and rotate the element via **Rotation** in 90° steps (0°, 90°, 180°, 270°) around its center. X and Y position from the top-left corner; Width and Height define the element box.

Lines use their two endpoint coordinates and support **Line color** (Black or White) plus solid, dashed, or dotted styles. Rectangles support corner radius, stroke width (0 hides the stroke), stroke alignment, **Stroke color**, **Background**, and solid, dashed, or dotted outlines.

Ellipses use width and height as ovals or circles and support stroke width (0 hides the stroke), stroke alignment, **Stroke color**, **Background**, and solid, dashed, or dotted outlines.

**Transparent** background lets underlying layers show through; White means unprinted on thermal stock and covers layers underneath. White-on-white and black-on-black are allowed.

Text provides content, font size in points, font family, normal or bold weight, italic, underline, **Text color** (including underline), **Background** (Transparent, White, or Black with configurable padding), and case transform.

Letter spacing is configurable from 0 to 5 mm and is accounted for during measurement and wrapping. Horizontal/vertical alignment and line height control placement.

**Overflow** decides what happens when text is too long: Shrink scales the font down, Wrap breaks onto multiple lines, Clip hides excess text, and Warn flags overflow. Check long text in Print simulation.

QR codes offer error correction L, M, Q, or H and the **Make square** action (1:1). Higher levels survive more damage but require more modules and space for the same content.

Quiet zone is the clear margin measured in modules. Code 128 barcodes can also show human-readable text underneath.

Codes that are too small or lack quiet zones may fail to scan; fix warnings before running a test print.

In text and code content you can write placeholders such as \{\{name\}\} or insert them directly via placeholder chips below the content field. The active record supplies the values.

Batch runs also provide \{\{\_nr\}\}, \{\{\_nr04\}\}, \{\{\_gesamt\}\}, \{\{\_datum\}\}, \{\{\_monat\}\}, and \{\{\_jahr\}\}. Numbers increment from 1 in actual print order; copies count individually.

Date, month, and year use the print run date. These system fields do not require a record column.

Missing standard fields trigger a warning. Record arrows at the bottom change the preview without altering the template.

**\+ Symbol** opens the built-in royalty-free pictogram library with search and a toggle between white and black preview backgrounds. Clicking inserts the symbol as an SVG element matching the chosen preview (white preview = white background without swap; black preview = black background with swap enabled). Both settings remain independently editable afterward.

**\+ SVG** (or dragging a .svg file) imports local vector logos. The app validates every SVG via a strict allowlist: scripts, event attributes, inline styles, embedded raster images (&lt;image&gt;), external references, filters, animations, and &lt;text&gt; elements are rejected.

Convert text to paths before importing. Maximum size is 2 MB, 100,000 characters, and a viewBox up to 5,000 units per axis.

Preview, Print simulation, PNG export, and printing all share the same deterministic 1-bit raster image (longest edge max. 600 px) with configurable threshold (1–254), **Background** (Transparent, White, or Black), and **Swap black and white**. Pixels with alpha &lt; 128 become transparent; alpha &gt;= 128 become opaque black or white. Color swap affects only opaque graphic pixels, never transparency or the chosen background. If an SVG fails to rasterize, PNG export and printing abort with an error message.

Invalid numeric entries are highlighted in red and ignored. Leaving the field restores the last valid value.

Valid property changes take effect immediately; use **Undo** to revert.

### Batch Runs, Column Mapping & PNG Contact Sheets

Open **Batch** and load data via **Import data (CSV/TSV/JSON) …** or paste CSV, TSV, or a JSON array into the text field. **Apply pasted data** starts the import.

JSON arrays apply immediately; tables open column mapping first.

For tables, verify the delimiter and whether the first row is a header. Map each placeholder to a column; **— do not map —** leaves that field empty.

The table previews the first five data rows. Only **Apply N records** replaces the current record list.

**Cancel** discards only the pending column mapping. **Clear records** removes the entire imported record list without touching the template.

**All** selects every label for export and printing; **None** clears the selection. Each card’s checkbox toggles only that label; the copies input next to it applies to printing.

Clicking a card preview loads that record into Design view. When no records exist, one card represents the current label.

Previews can toggle between layout and 1-bit simulation. **PNG columns** sets the contact sheet column count (1–12).

**Export PNG** downloads a contact sheet of selected labels, or multiple PNG files for large runs. Each selected label appears once (with its first sequence context); print copies do not duplicate it in PNG output.

This preview is not a calibrated printhead crop.

Under **Print**, you can enable **Multiple labels per carrier**. The template continues to describe only the small label; its width and height remain unchanged.

Print layout additionally configures carrier size, grid, rotation, gap, and outer margins. Selecting a suggestion applies a valid layout; the preview shows each carrier with occupied and empty slots.

The **Count** planner computes valid 0° or 90° layouts for 1–5 slots. **Convert design** scales and centers the design once onto the final small label as a single undo step.

Heavy downscaling or tiny fonts trigger warnings. Under **Advanced**, rows, columns, gaps, and margins can still be edited manually.

Switching back to 1 label does not automatically enlarge the design. Use **Scale up to carrier size** to explicitly fit it to the carrier size.

Changing count, rotation, or carrier size does not silently rescale the design further.

Each record or copy generates one small label. Slots fill in order; unused slots at the end stay empty rather than pulling extra records. For example, “7 small labels · 3 carriers (3 + 3 + 1)” means three composed print pages.

In multiple mode, **Export PNG** exports composed carrier sheets instead of single labels. Preview, PNG, and print share the exact same order and page assignment.

**Print selected** switches to the Print panel and starts a job for the selected labels and copy counts. Check warnings, connection, and calibration first.

The active preview record is independent of batch selection.

### Print Simulation & Print Settings

Print simulation shows the label converted to pure black and white. Threshold (1–254) defines the brightness cutoff: higher values turn more pixels black.

Density (1–5) controls printhead intensity on the hardware, not screen color.

**Apply calibration** toggles saved position, rotation, and scale corrections in simulation without modifying the saved profile.

If the label is wider than the printhead, the actual print is cropped centrally; simulation marks the unprintable area in gray.

On-screen previews do not guarantee final print quality or barcode/QR readability. Verify with a test print and scan printed codes, especially with small modules.

Multiple mode is suitable only for sufficiently large, continuously printable rolls or sheets. Pre-cut single labels are not physically split into smaller labels.

Printheads that are too small or layouts exceeding the carrier are rejected before printing rather than silently cropped.

### Connecting & Calibrating Printers

Under **Print**, **Connect Bluetooth** opens the browser device picker. Power on your NIIMBOT and grant access.

Web Bluetooth supports only Bluetooth Low Energy, not classic Bluetooth SPP. **Connect USB (Serial)** opens a serial port picker instead.

Availability depends on browser, operating system, and device.

Model, resolution, print direction, and printhead width are detected automatically whenever possible. **Auto** is recommended for print task and print direction.

Manual overrides replace detection; selecting the wrong print task can prevent printing. Leaving printhead width blank uses detection or model defaults.

When a resolution mismatch warning appears, **Switch to … dpi** copies the printer’s resolution into the template.

Calibration corrects physical output without altering template geometry. Offset X/Y shifts the print, Rotation turns it, and Scale X/Y stretches or shrinks it (1 means unchanged).

Profiles are saved locally per printer model and label size and are not exported with templates.

**Show test image** shows or hides a calibration preview without printing. **Test print** prints a calibration page.

Measure the result and adjust the profile. **Reset** resets only the current profile back to offset 0, rotation 0, and scale 1.

### Bluetooth Auto-Connect & Limitations

**Auto-connect &amp; keep Bluetooth link** is optional. Pair the printer once first using **Connect Bluetooth**.

The app stores this preference and the last paired device locally. On macOS, grant Google Chrome Bluetooth permission in System Settings.

Reconnecting automatically after a page reload currently requires Chrome’s experimental flag chrome://flags/#enable-experimental-web-platform-features, which enables getDevices() and watchAdvertisements().

Without these features, manual reconnection is required after reload; reconnecting within the same session may still work. Experimental browser features can change.

The app checks connected printers regularly (heartbeat every 2 seconds). After a disconnect, it retries with increasing delays from 1 up to 30 seconds.

BLE advertisements can speed up reconnection. Reconnect checks also trigger when starting a print job or returning to the tab.

**Reconnect now** tries the saved printer immediately without opening a device picker. **Disconnect** closes the link and pauses auto-connect for this session while keeping the saved preference.

**Forget** removes the saved device; you will need to pair again afterward.

Under **Print**, **Bluetooth diagnostics** shows saved device ID, browser-granted devices, ID matching, and API errors after clicking **Refresh diagnostics**. Refresh after changes or reloads.

Output includes device IDs, device names, and browser data; review before sharing.

Auto-connect is a convenience feature, not a guaranteed background link. Printers may power off when idle, browsers throttle background tabs, and macOS sleep drops connections.

Power the printer back on and bring the browser to the foreground. A native print proxy and USB auto-reconnect are possible future additions and not currently implemented.

### Print Jobs, Pause, Cancel & Retry

**Print current label** prints the template with the active record and the copy count in the Print panel (1–999). **Print selected** uses the selection and copy counts from the Batch cards instead.

Each job captures a snapshot of the template; later edits do not affect a running job. Only one job can run at a time.

In multiple mode, each job entry represents one composed carrier sheet, not one small label. Copies are pre-packed into slots.

The log therefore identifies each carrier sheet and its slot occupancy. Retry and resume act on whole sheets so individual slots are not accidentally duplicated.

**Pause** stops after the current page finishes transmitting. **Cancel** requests job termination; labels already sent or printed cannot be recalled.

Print jobs are not persisted as a permanent history across reloads.

The job log displays each page’s status and sent copy count. “Sent (unconfirmed)” does not guarantee “printed”.

Check the paper before retrying to avoid duplicate labels. Errors appear in both the log and status messages.

**Retry failed label** retries failed pages. **Resume** or **Continue from next label** processes remaining pending pages.

The circular arrow button on a log entry reprints that specific page. Verify connection, paper, and error details before reprinting.

Print logic has been verified with simulated transport against the bundled niimbluelib, not exhaustively across physical hardware. Discovery, real status responses, alignment, density, barcode scanability, and pause/cancel must be verified on your device.

For first-time setup: run a test print, print one single label, then run two batch labels with a pause.
<!-- END GENERATED HELP -->

## For Developers

### Run Locally

The app consists of HTML, CSS, and ES modules with no required frontend build step. Any simple local web server works:

```bash
python3 -m http.server 8080 --bind 127.0.0.1
```

Then open <http://localhost:8080> in Chrome or Edge. Opening via `file://` does not work; printer APIs require `localhost` or HTTPS. You can also run the Express server with `npm install` and `npm run dev`.

### Help, Localization & Tests

The in-app help and the generated sections in [README.md](./README.md) (English) and [README.de.md](./README.de.md) (German) share [`src/data/helpContent.js`](./src/data/helpContent.js). Edit that source and then run:

```bash
npm run docs:sync
npm test
```

Node.js 20 or newer is sufficient for these commands; `npm test` also verifies that both generated README help sections are up to date. See [`JSON-Import.md`](./JSON-Import.md) for the template and record formats, [`I18N.md`](./I18N.md) for bilingual implementation guidelines, and [`src/data/templates.js`](./src/data/templates.js) for built-in templates.

### Additional Technical Notes

- App icons under [`img/icons/`](./img/icons/) are derived from [`img/BNB-Logo.svg`](./img/BNB-Logo.svg). PNGs can be generated from the SVGs using `rsvg-convert`.
- Bundled third-party libraries are [NiimBlueLib](https://github.com/MultiMote/niimbluelib) and [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator), both under the MIT License.
- An optional Git hook updates the commit revision in `version.js`. Enable it after cloning with `git config core.hooksPath .githooks`; commits made directly on GitHub do not run the local hook.
