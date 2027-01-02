/** Shared bilingual user documentation for the in-app help and generated README sections. */
import { getLocale, normalizeLocale, t } from '../i18n/index.js';

/**
 * Stable semantic action IDs used in `.help-action` spans.
 * Each entry points to the exact same i18n key used by the corresponding UI control
 * and records the DOM selector/control binding for automated verification.
 */
export const HELP_ACTIONS = {
  new: { key: 'header.new', selector: '#new-menu > summary' },
  undo: { key: 'common.undo', selector: '[data-action="undo"]' },
  templates: { key: 'header.templates', selector: '[data-action="open-gallery"]' },
  galleryFilterAll: { key: 'gallery.filters.all', selector: '[data-gallery-filter="all"]' },
  viewEdit: { key: 'tabs.edit', selector: '[data-view="edit"]' },
  viewSim: { key: 'tabs.sim', selector: '[data-view="sim"]' },
  viewBatch: { key: 'tabs.batch', selector: '[data-view="batch"]' },
  panelElement: { key: 'tabs.element', selector: '[data-panel="element"]' },
  panelLabel: { key: 'tabs.label', selector: '[data-panel="label"]' },
  panelPrinter: { key: 'tabs.printer', selector: '[data-panel="printer"]' },
  panelSettings: { key: 'tabs.settings', selector: '[data-panel="settings"]' },
  help: { key: 'header.help', selector: '#help-toggle' },
  close: { key: 'common.close', selector: '#help-close' },
  open: { key: 'header.open', selector: '[data-action="import"]' },
  save: { key: 'header.saveMenu', selector: '#save-menu > summary' },
  saveCustom: { key: 'header.saveCustom', selector: '[data-action="save-custom"]' },
  exportJson: { key: 'header.exportJson', selector: '[data-action="export"]' },
  settingsLanguage: { key: 'settings.language', selector: '#language-setting' },
  settingsLanguageSystem: { key: 'settings.languageSystem', selector: '#language-setting option[value="system"]' },
  settingsLanguageEn: { key: 'settings.languageEn', selector: '#language-setting option[value="en"]' },
  settingsLanguageDe: { key: 'settings.languageDe', selector: '#language-setting option[value="de"]' },
  tooltipsEnabled: { key: 'settings.tooltipsEnabled', selector: '#tooltips-enabled' },
  tooltipDelay: { key: 'settings.tooltipDelay', selector: '#tooltip-delay' },
  exportStorage: { key: 'settings.exportStorageBtn', selector: '#export-storage-btn' },
  clearStorage: { key: 'settings.clearStorageBtn', selector: '#clear-storage-btn' },
  install: { key: 'header.install', selector: '#pwa-install' },
  duplicate: { key: 'inspector.duplicate', selector: '[data-tooltip-key="actions.duplicate"]' },
  delete: { key: 'inspector.delete', selector: '[data-tooltip-key="actions.delete"]' },
  group: { key: 'inspector.group', selector: '[data-tooltip-key="actions.group"]' },
  ungroup: { key: 'inspector.ungroup', selector: '[data-tooltip-key="actions.ungroup"]' },
  arrange: { key: 'inspector.arrangeHeading', selector: '#panel-element' },
  arrangeFront: { key: 'inspector.arrangeFront', selector: '[data-tooltip-key="actions.layer-front"]' },
  arrangeBack: { key: 'inspector.arrangeBack', selector: '[data-tooltip-key="actions.layer-back"]' },
  fitWidth: { key: 'inspector.fitWidth', selector: '[data-tooltip-key="actions.fit-width"]' },
  fitHeight: { key: 'inspector.fitHeight', selector: '[data-tooltip-key="actions.fit-height"]' },
  rulers: { key: 'toolbar.rulers', selector: '#rulers' },
  zoomFit: { key: 'statusbar.zoomFit', selector: '[data-action="zoom-fit"]' },
  fieldName: { key: 'inspector.fields.name', selector: '[data-tooltip-key="fields.name"]' },
  fieldRotation: { key: 'inspector.fields.rotationDeg', selector: '[data-tooltip-key="fields.rotationDeg"]' },
  fieldFillNone: { key: 'inspector.fields.fillNone', selector: '[name="fill"]' },
  fieldTextColor: { key: 'inspector.fields.textColor', selector: '[name="textColor"]' },
  fieldBackground: { key: 'inspector.fields.background', selector: '[name="background"]' },
  fieldStrokeColor: { key: 'inspector.fields.strokeColor', selector: '[name="strokeColor"]' },
  fieldLineColor: { key: 'inspector.fields.lineColor', selector: '[name="strokeColor"]' },
  fieldSvgInvert: { key: 'inspector.fields.svgInvert', selector: '[name="invert"]' },
  fieldOverflow: { key: 'inspector.fields.overflow', selector: '[name="overflow"]' },
  makeSquare: { key: 'inspector.makeSquare', selector: '[data-tooltip-key="actions.make-qr-square"]' },
  addSymbol: { key: 'toolbar.addSymbol', selector: '[data-action="open-symbols"]' },
  importSvg: { key: 'toolbar.importSvg', selector: '[data-action="import-svg"]' },
  batchImport: { key: 'batch.importBtn', selector: '[data-tooltip-key="actions.batch-import-file"]' },
  batchApplyPaste: { key: 'batch.applyPasteBtn', selector: '[data-tooltip-key="actions.batch-apply-paste"]' },
  batchUnmapped: { key: 'batch.unmapped', selector: '[data-tooltip-key="dynamic.mapping"]' },
  batchApplyMapping: { key: 'batch.applyMappingBtn', params: { count: 'N' }, selector: '[data-tooltip-key="actions.batch-apply-mapping"]' },
  batchCancelMapping: { key: 'batch.cancelMappingBtn', selector: '[data-tooltip-key="actions.batch-cancel-mapping"]' },
  batchClear: { key: 'batch.clearBtn', selector: '[data-tooltip-key="actions.batch-clear"]' },
  batchSelectAll: { key: 'batch.selectAll', selector: '[data-tooltip-key="actions.batch-select-all"]' },
  batchSelectNone: { key: 'batch.selectNone', selector: '[data-tooltip-key="actions.batch-select-none"]' },
  batchPngColumns: { key: 'batch.pngColumnsLabel', selector: '[data-tooltip-key="actions.batch-png-columns"]' },
  batchExportPng: { key: 'batch.exportPng', selector: '[data-tooltip-key="actions.batch-export-png"]' },
  batchPrintSelected: { key: 'batch.printSelected', selector: '[data-tooltip-key="actions.batch-print-selected"]' },
  layoutMultiple: { key: 'printer.layoutMultiple', selector: '[name="layout-mode"]' },
  layoutCount: { key: 'printer.layoutCount', selector: '[name="layout-count"]' },
  layoutConvert: { key: 'printer.layoutConvert', selector: '[data-tooltip-key="actions.layout-convert"]' },
  layoutAdvanced: { key: 'printer.layoutAdvanced', selector: '#panel-printer' },
  layoutUpscale: { key: 'printer.layoutUpscale', selector: '[data-tooltip-key="actions.layout-upscale"]' },
  simApplyCalibration: { key: 'canvas.simCalibCheckbox', selector: '[data-tooltip-key="actions.sim-calibration"]' },
  connectBt: { key: 'printer.connectBt', selector: '[data-tooltip-key="actions.connect-bt"]' },
  connectSerial: { key: 'printer.connectSerial', selector: '[data-tooltip-key="actions.connect-serial"]' },
  auto: { key: 'common.auto', selector: '#panel-printer' },
  switchDpi: { key: 'printer.switchDpi', params: { dpi: '…' }, selector: '[data-tooltip-key="actions.switch-dpi"]' },
  testPreviewToggle: { key: 'printer.testPreviewToggle', selector: '[data-tooltip-key="actions.test-preview"]' },
  testPrint: { key: 'printer.testPrint', selector: '[data-tooltip-key="actions.test-print"]' },
  resetCalibration: { key: 'printer.resetCalibration', selector: '[data-tooltip-key="actions.reset-calibration"]' },
  autoConnect: { key: 'printer.autoConnect', selector: '[name="btAutoConnect"]' },
  reconnectNow: { key: 'printer.reconnectNow', selector: '[data-tooltip-key="actions.reconnect-now"]' },
  disconnect: { key: 'printer.disconnect', selector: '[data-tooltip-key="actions.disconnect"]' },
  forget: { key: 'printer.forget', selector: '[data-tooltip-key="actions.forget-device"]' },
  diagnosticsHeading: { key: 'printer.diagnosticsHeading', selector: '#panel-printer' },
  diagnosticsButton: { key: 'printer.diagnosticsButton', selector: '[data-tooltip-key="actions.diagnostics-refresh"]' },
  printCurrent: { key: 'printer.printCurrent', selector: '[data-tooltip-key="actions.print-current"]' },
  jobPause: { key: 'printer.jobPause', selector: '[data-tooltip-key="actions.job-pause"]' },
  jobAbort: { key: 'printer.jobAbort', selector: '[data-tooltip-key="actions.job-abort"]' },
  jobRetryFailed: { key: 'printer.jobRetryFailed', selector: '[data-tooltip-key="actions.job-retry-failed"]' },
  jobResume: { key: 'printer.jobResume', selector: '[data-tooltip-key="actions.job-resume"]' },
  jobResumeNext: { key: 'printer.jobResumeNext', selector: '[data-tooltip-key="actions.job-resume-next"]' },
};

const act = (id) => ({ type: 'action', id });

const RAW_SECTIONS = {
  en: [
    {
      id: 'start',
      title: 'Quick Start & Orientation',
      blocks: [
        { type: 'paragraph', content: ['BetterNiimBlue designs labels for NIIMBOT printers directly in the browser. Open https://koljal.github.io/BetterNiimBlue/ in Chrome or Edge. Alternatively, start the app through a local web server.'] },
        { type: 'paragraph', content: ['Opening the HTML file directly (file://) does not work because of ES modules. Safari and Firefox do not support the required printer interfaces.'] },
        { type: 'paragraph', content: ['Click ', act('new'), ' to create a blank template in a preset format or reopen one of your recent drafts. Creating a new template replaces the current draft (after confirmation if there are unsaved changes).'] },
        { type: 'paragraph', content: ['Adjust the sample elements or add text, rectangles, ellipses, lines, QR codes, Code 128 barcodes, symbols, or SVG graphics.'] },
        { type: 'paragraph', content: ['Click ', act('templates'), ' in the header to browse your custom templates and built-in system templates with live previews and format filters (', act('galleryFilterAll'), ', “50 × 30”, “2 × 25 × 30”, “Custom”). Custom templates appear above system templates and are stored locally in this browser.'] },
        { type: 'paragraph', content: ['Custom templates can be renamed inline, overwritten after confirmation, deleted (along with linked recent drafts), or imported as JSON files (single or multi-select).'] },
        { type: 'paragraph', content: ['Double templates use multiple mode: set copies to 2 for two identical labels, or print two records. A single label leaves the second slot empty.'] },
        { type: 'paragraph', content: ['Workspace overview:'] },
        {
          type: 'list',
          items: [
            [act('viewEdit'), ' shows the editable workspace with toggleable millimeter rulers.'],
            [act('viewSim'), ' shows the black-and-white print image.'],
            [act('viewBatch'), ' manages data records and their previews.'],
            ['On the right, ', act('panelElement'), ' shows properties for the current selection and ', act('panelLabel'), ' shows label settings and the layer list.'],
            [act('panelPrinter'), ' contains connection, print jobs, and calibration; ', act('panelSettings'), ' contains language, appearance, and tooltip options.'],
          ],
        },
        { type: 'paragraph', content: [act('help'), ' next to the light/dark icon opens this guide. Close it with ', act('close'), ', Escape, or clicking the dimmed backdrop.'] },
        { type: 'paragraph', content: ['Tooltips explain controls on hover or keyboard focus. Press Escape to dismiss a tooltip.'] },
        { type: 'paragraph', content: ['The light/dark icon saves your appearance locally without changing the label or printed output.'] },
      ],
    },
    {
      id: 'files',
      title: 'Templates, Records & Safe Storage',
      blocks: [
        { type: 'paragraph', content: [act('open'), ' lets you pick one or more JSON label template files. A single file is saved as a custom template and opened in the editor; multiple files are imported directly into Custom templates without replacing your current working draft. Duplicate names receive a unique suffix instead of overwriting existing templates.'] },
        { type: 'paragraph', content: [act('save'), ' offers ', act('saveCustom'), ' (local browser storage) and ', act('exportJson'), ' (downloads a JSON backup file without records or calibration; Ctrl/Cmd+S).'] },
        { type: 'paragraph', content: ['You can drag template JSON files, a record file (.json, .csv, .tsv, .txt), or a vector SVG file (.svg) into the window. A JSON object is treated as a template, and a JSON array as a record list.'] },
        { type: 'paragraph', content: ['Raster images such as PNG, JPG, GIF, WebP, BMP, or TIFF are rejected on import. Legacy templates containing “version” or text “inverted” are intentionally rejected with an error message.'] },
        { type: 'paragraph', content: ['The full template and record format with examples is documented in JSON-Import.md in the repository.'] },
        { type: 'paragraph', content: ['Your active draft, recent drafts, custom templates, records, settings, calibration, and last paired Bluetooth device are stored in this browser’s LocalStorage. Autosave keeps your draft locally and updates the status indicator, but it does not replace an explicit save or export backup. When leaving a modified draft, you can choose to save it as a custom template, discard changes, or cancel.'] },
        { type: 'paragraph', content: ['If storage is blocked or full, a warning appears. Custom templates store only the template JSON, not records, calibration, or print history.'] },
      ],
    },
    {
      id: 'settings',
      title: 'Settings, Language & Tooltips',
      blocks: [
        { type: 'paragraph', content: ['The ', act('panelSettings'), ' tab in the sidebar contains language, appearance, and tooltip display options.'] },
        { type: 'paragraph', content: ['Under ', act('settingsLanguage'), ', choose ', act('settingsLanguageSystem'), ' (follows your browser language; German uses Deutsch, everything else uses English), ', act('settingsLanguageEn'), ', or ', act('settingsLanguageDe'), '. Switching languages updates the entire interface immediately without changing your document, saved templates, records, or calibration.'] },
        { type: 'paragraph', content: [act('tooltipsEnabled'), ' turns all application tooltips on or off.'] },
        { type: 'paragraph', content: ['Disabling tooltips immediately hides any visible tooltip.'] },
        { type: 'paragraph', content: [act('tooltipDelay'), ' runs from 0 to 2000 milliseconds. The slider and number field stay synchronized. 0 ms shows tooltips immediately; 500 ms is the default.'] },
        { type: 'paragraph', content: ['Keyboard focus and mouse hover use the same delay.'] },
        { type: 'paragraph', content: ['Invalid delay values are marked as input errors and ignored. The last valid value is kept.'] },
        { type: 'paragraph', content: ['Settings are saved locally in the browser; storage problems trigger the existing storage warning.'] },
        { type: 'paragraph', content: ['Under Browser data, ', act('exportStorage'), ' downloads all BetterNiimBlue LocalStorage keys (bnb.*) and raw string values 1:1 as a JSON backup. ', act('clearStorage'), ' deletes only BetterNiimBlue LocalStorage entries (bnb.*) after confirmation and reloads the app, leaving other apps’ entries untouched.'] },
      ],
    },
    {
      id: 'pwa',
      title: 'Install as App',
      blocks: [
        { type: 'paragraph', content: ['Click ', act('install'), ' at the top. Supported Chromium browsers then open the native install dialog.'] },
        { type: 'paragraph', content: ['Installation is optional; the app never triggers it automatically. When the prompt is unavailable, the app shows instructions for Chrome, Edge, Safari, or other browsers.'] },
        { type: 'paragraph', content: ['The installed app appears on your home screen or desktop app launcher. Once launched standalone, the install button is hidden.'] },
        { type: 'paragraph', content: ['The browser decides whether and when installation is offered.'] },
        { type: 'paragraph', content: ['The PWA requires a secure context: localhost for local testing or HTTPS when hosted. Without HTTPS, or in unsupported browsers and platforms, manual installation may remain possible or unavailable.'] },
        { type: 'paragraph', content: ['The PWA is not a full offline version. The service worker intentionally does not maintain an app cache and does not guarantee availability after an offline reload.'] },
        { type: 'paragraph', content: ['Saved templates and data remain in LocalStorage, and Bluetooth/USB printing continues to operate within existing browser limits.'] },
      ],
    },
    {
      id: 'edit',
      title: 'Selecting, Moving & Arranging Elements',
      blocks: [
        { type: 'paragraph', content: ['Click an element to select it and show its properties under ', act('panelElement'), '. Dragging moves unlocked elements.'] },
        { type: 'paragraph', content: ['Click empty canvas space to clear selection and display label settings on the right. Marquee drag on empty space selects every element it touches.'] },
        { type: 'paragraph', content: ['Shift-click, Ctrl/Cmd-click, or Shift-drag expands or reduces the selection. In groups, Alt-click selects an individual member.'] },
        { type: 'paragraph', content: ['Drag selection handles to resize elements; for lines, drag the endpoints. Hold Shift while dragging a QR corner to lock an exact 1:1 square.'] },
        { type: 'paragraph', content: ['Hold Alt while dragging a handle to disable snapping. Arrow keys nudge selection by 0.1 mm; Shift+Arrow nudges by 1 mm.'] },
        { type: 'paragraph', content: ['Locked elements can still be selected and edited through properties, but cannot be moved or resized on the canvas.'] },
        { type: 'paragraph', content: [act('duplicate'), ' creates copies of the selection. ', act('delete'), ' removes the selection.'] },
        { type: 'paragraph', content: [act('group'), ' links two or more selected elements so they move and select together; ', act('ungroup'), ' removes their grouping without deleting elements.'] },
        { type: 'paragraph', content: ['Under ', act('arrange'), ', you will find alignment actions (Left, Center X, Right, Top, Center Y, Bottom, center on label), distribute (for three or more elements), layer buttons (↑, ↓, ', act('arrangeFront'), ', ', act('arrangeBack'), '), plus ', act('fitWidth'), ' and ', act('fitHeight'), ' to fit to label margins.'] },
        { type: 'paragraph', content: ['The collapsible layer list under ', act('panelLabel'), ' shows every element with its name, lock state, selection, and Z-order. Clicking a warning in the status bar or on a batch card jumps to the affected elements; Alt-click in the status bar opens Print simulation.'] },
        { type: 'paragraph', content: ['Grid sets the snap increment; “off” disables snapping. Guides help align edges, centers, and margins.'] },
        { type: 'paragraph', content: [act('rulers'), ' toggles millimeter rulers at the top and left of Design view. They follow format, zoom, and scroll position and do not appear in simulation, batch, or export. All three options are independent.'] },
        { type: 'paragraph', content: ['Zoom controls affect only screen display. ', act('zoomFit'), ' fits the label into the available workspace.'] },
        {
          type: 'list',
          items: [
            ['Undo: Ctrl/Cmd+Z.'],
            ['Redo: Ctrl/Cmd+Y or Ctrl/Cmd+Shift+Z.'],
            ['Copy/Paste: Ctrl/Cmd+C and Ctrl/Cmd+V (outside input fields and open dialogs; paste offsets consecutively by 2 mm).'],
            ['Select all: Ctrl/Cmd+A.'],
            ['Duplicate: Ctrl/Cmd+D.'],
            ['Delete: Delete/Backspace outside input fields.'],
            ['Group: Ctrl/Cmd+G.'],
            ['Ungroup: Ctrl/Cmd+Shift+G.'],
          ],
        },
        { type: 'paragraph', content: ['Double-clicking text or a code focuses its content field.'] },
      ],
    },
    {
      id: 'properties',
      title: 'Properties, Text & Codes',
      blocks: [
        { type: 'paragraph', content: ['With no selection, configure label width, height, corner radius, resolution, and margins. Sizes and positions are in millimeters.'] },
        { type: 'paragraph', content: ['Resolution in dpi controls pixel conversion and should match the printer. Margins are guides only and do not automatically move content.'] },
        { type: 'paragraph', content: ['With a selection, you can set a readable ', act('fieldName'), ' for the layer list and rotate the element via ', act('fieldRotation'), ' in 90° steps (0°, 90°, 180°, 270°) around its center. X and Y position from the top-left corner; Width and Height define the element box.'] },
        { type: 'paragraph', content: ['Lines use their two endpoint coordinates and support ', act('fieldLineColor'), ' (Black or White) plus solid, dashed, or dotted styles. Rectangles support corner radius, stroke width (0 hides the stroke), stroke alignment, ', act('fieldStrokeColor'), ', ', act('fieldBackground'), ', and solid, dashed, or dotted outlines.'] },
        { type: 'paragraph', content: ['Ellipses use width and height as ovals or circles and support stroke width (0 hides the stroke), stroke alignment, ', act('fieldStrokeColor'), ', ', act('fieldBackground'), ', and solid, dashed, or dotted outlines.'] },
        { type: 'paragraph', content: [act('fieldFillNone'), ' background lets underlying layers show through; White means unprinted on thermal stock and covers layers underneath. White-on-white and black-on-black are allowed.'] },
        { type: 'paragraph', content: ['Text provides content, font size in points, font family, normal or bold weight, italic, underline, ', act('fieldTextColor'), ' (including underline), ', act('fieldBackground'), ' (Transparent, White, or Black with configurable padding), and case transform.'] },
        { type: 'paragraph', content: ['Letter spacing is configurable from 0 to 5 mm and is accounted for during measurement and wrapping. Horizontal/vertical alignment and line height control placement.'] },
        { type: 'paragraph', content: [act('fieldOverflow'), ' decides what happens when text is too long: Shrink scales the font down, Wrap breaks onto multiple lines, Clip hides excess text, and Warn flags overflow. Check long text in Print simulation.'] },
        { type: 'paragraph', content: ['QR codes offer error correction L, M, Q, or H and the ', act('makeSquare'), ' action (1:1). Higher levels survive more damage but require more modules and space for the same content.'] },
        { type: 'paragraph', content: ['Quiet zone is the clear margin measured in modules. Code 128 barcodes can also show human-readable text underneath.'] },
        { type: 'paragraph', content: ['Codes that are too small or lack quiet zones may fail to scan; fix warnings before running a test print.'] },
        { type: 'paragraph', content: ['In text and code content you can write placeholders such as {{name}} or insert them directly via placeholder chips below the content field. The active record supplies the values.'] },
        { type: 'paragraph', content: ['Batch runs also provide {{_nr}}, {{_nr04}}, {{_gesamt}}, {{_datum}}, {{_monat}}, and {{_jahr}}. Numbers increment from 1 in actual print order; copies count individually.'] },
        { type: 'paragraph', content: ['Date, month, and year use the print run date. These system fields do not require a record column.'] },
        { type: 'paragraph', content: ['Missing standard fields trigger a warning. Record arrows at the bottom change the preview without altering the template.'] },
        { type: 'paragraph', content: [act('addSymbol'), ' opens the built-in royalty-free pictogram library with search and a toggle between white and black preview backgrounds. Clicking inserts the symbol as an SVG element matching the chosen preview (white preview = white background without swap; black preview = black background with swap enabled). Both settings remain independently editable afterward.'] },
        { type: 'paragraph', content: [act('importSvg'), ' (or dragging a .svg file) imports local vector logos. The app validates every SVG via a strict allowlist: scripts, event attributes, inline styles, embedded raster images (<image>), external references, filters, animations, and <text> elements are rejected.'] },
        { type: 'paragraph', content: ['Convert text to paths before importing. Maximum size is 2 MB, 100,000 characters, and a viewBox up to 5,000 units per axis.'] },
        { type: 'paragraph', content: ['Preview, Print simulation, PNG export, and printing all share the same deterministic 1-bit raster image (longest edge max. 600 px) with configurable threshold (1–254), ', act('fieldBackground'), ' (Transparent, White, or Black), and ', act('fieldSvgInvert'), '. Pixels with alpha < 128 become transparent; alpha >= 128 become opaque black or white. Color swap affects only opaque graphic pixels, never transparency or the chosen background. If an SVG fails to rasterize, PNG export and printing abort with an error message.'] },
        { type: 'paragraph', content: ['Invalid numeric entries are highlighted in red and ignored. Leaving the field restores the last valid value.'] },
        { type: 'paragraph', content: ['Valid property changes take effect immediately; use ', act('undo'), ' to revert.'] },
      ],
    },
    {
      id: 'batch',
      title: 'Batch Runs, Column Mapping & PNG Contact Sheets',
      blocks: [
        { type: 'paragraph', content: ['Open ', act('viewBatch'), ' and load data via ', act('batchImport'), ' or paste CSV, TSV, or a JSON array into the text field. ', act('batchApplyPaste'), ' starts the import.'] },
        { type: 'paragraph', content: ['JSON arrays apply immediately; tables open column mapping first.'] },
        { type: 'paragraph', content: ['For tables, verify the delimiter and whether the first row is a header. Map each placeholder to a column; ', act('batchUnmapped'), ' leaves that field empty.'] },
        { type: 'paragraph', content: ['The table previews the first five data rows. Only ', act('batchApplyMapping'), ' replaces the current record list.'] },
        { type: 'paragraph', content: [act('batchCancelMapping'), ' discards only the pending column mapping. ', act('batchClear'), ' removes the entire imported record list without touching the template.'] },
        { type: 'paragraph', content: [act('batchSelectAll'), ' selects every label for export and printing; ', act('batchSelectNone'), ' clears the selection. Each card’s checkbox toggles only that label; the copies input next to it applies to printing.'] },
        { type: 'paragraph', content: ['Clicking a card preview loads that record into Design view. When no records exist, one card represents the current label.'] },
        { type: 'paragraph', content: ['Previews can toggle between layout and 1-bit simulation. ', act('batchPngColumns'), ' sets the contact sheet column count (1–12).'] },
        { type: 'paragraph', content: [act('batchExportPng'), ' downloads a contact sheet of selected labels, or multiple PNG files for large runs. Each selected label appears once (with its first sequence context); print copies do not duplicate it in PNG output.'] },
        { type: 'paragraph', content: ['This preview is not a calibrated printhead crop.'] },
        { type: 'paragraph', content: ['Under ', act('panelPrinter'), ', you can enable ', act('layoutMultiple'), '. The template continues to describe only the small label; its width and height remain unchanged.'] },
        { type: 'paragraph', content: ['Print layout additionally configures carrier size, grid, rotation, gap, and outer margins. Selecting a suggestion applies a valid layout; the preview shows each carrier with occupied and empty slots.'] },
        { type: 'paragraph', content: ['The ', act('layoutCount'), ' planner computes valid 0° or 90° layouts for 1–5 slots. ', act('layoutConvert'), ' scales and centers the design once onto the final small label as a single undo step.'] },
        { type: 'paragraph', content: ['Heavy downscaling or tiny fonts trigger warnings. Under ', act('layoutAdvanced'), ', rows, columns, gaps, and margins can still be edited manually.'] },
        { type: 'paragraph', content: ['Switching back to 1 label does not automatically enlarge the design. Use ', act('layoutUpscale'), ' to explicitly fit it to the carrier size.'] },
        { type: 'paragraph', content: ['Changing count, rotation, or carrier size does not silently rescale the design further.'] },
        { type: 'paragraph', content: ['Each record or copy generates one small label. Slots fill in order; unused slots at the end stay empty rather than pulling extra records. For example, “7 small labels · 3 carriers (3 + 3 + 1)” means three composed print pages.'] },
        { type: 'paragraph', content: ['In multiple mode, ', act('batchExportPng'), ' exports composed carrier sheets instead of single labels. Preview, PNG, and print share the exact same order and page assignment.'] },
        { type: 'paragraph', content: [act('batchPrintSelected'), ' switches to the Print panel and starts a job for the selected labels and copy counts. Check warnings, connection, and calibration first.'] },
        { type: 'paragraph', content: ['The active preview record is independent of batch selection.'] },
      ],
    },
    {
      id: 'simulation',
      title: 'Print Simulation & Print Settings',
      blocks: [
        { type: 'paragraph', content: ['Print simulation shows the label converted to pure black and white. Threshold (1–254) defines the brightness cutoff: higher values turn more pixels black.'] },
        { type: 'paragraph', content: ['Density (1–5) controls printhead intensity on the hardware, not screen color.'] },
        { type: 'paragraph', content: [act('simApplyCalibration'), ' toggles saved position, rotation, and scale corrections in simulation without modifying the saved profile.'] },
        { type: 'paragraph', content: ['If the label is wider than the printhead, the actual print is cropped centrally; simulation marks the unprintable area in gray.'] },
        { type: 'paragraph', content: ['On-screen previews do not guarantee final print quality or barcode/QR readability. Verify with a test print and scan printed codes, especially with small modules.'] },
        { type: 'paragraph', content: ['Multiple mode is suitable only for sufficiently large, continuously printable rolls or sheets. Pre-cut single labels are not physically split into smaller labels.'] },
        { type: 'paragraph', content: ['Printheads that are too small or layouts exceeding the carrier are rejected before printing rather than silently cropped.'] },
      ],
    },
    {
      id: 'printer',
      title: 'Connecting & Calibrating Printers',
      blocks: [
        { type: 'paragraph', content: ['Under ', act('panelPrinter'), ', ', act('connectBt'), ' opens the browser device picker. Power on your NIIMBOT and grant access.'] },
        { type: 'paragraph', content: ['Web Bluetooth supports only Bluetooth Low Energy, not classic Bluetooth SPP. ', act('connectSerial'), ' opens a serial port picker instead.'] },
        { type: 'paragraph', content: ['Availability depends on browser, operating system, and device.'] },
        { type: 'paragraph', content: ['Model, resolution, print direction, and printhead width are detected automatically whenever possible. ', act('auto'), ' is recommended for print task and print direction.'] },
        { type: 'paragraph', content: ['Manual overrides replace detection; selecting the wrong print task can prevent printing. Leaving printhead width blank uses detection or model defaults.'] },
        { type: 'paragraph', content: ['When a resolution mismatch warning appears, ', act('switchDpi'), ' copies the printer’s resolution into the template.'] },
        { type: 'paragraph', content: ['Calibration corrects physical output without altering template geometry. Offset X/Y shifts the print, Rotation turns it, and Scale X/Y stretches or shrinks it (1 means unchanged).'] },
        { type: 'paragraph', content: ['Profiles are saved locally per printer model and label size and are not exported with templates.'] },
        { type: 'paragraph', content: [act('testPreviewToggle'), ' shows or hides a calibration preview without printing. ', act('testPrint'), ' prints a calibration page.'] },
        { type: 'paragraph', content: ['Measure the result and adjust the profile. ', act('resetCalibration'), ' resets only the current profile back to offset 0, rotation 0, and scale 1.'] },
      ],
    },
    {
      id: 'bluetooth',
      title: 'Bluetooth Auto-Connect & Limitations',
      blocks: [
        { type: 'paragraph', content: [act('autoConnect'), ' is optional. Pair the printer once first using ', act('connectBt'), '.'] },
        { type: 'paragraph', content: ['The app stores this preference and the last paired device locally. On macOS, grant Google Chrome Bluetooth permission in System Settings.'] },
        { type: 'paragraph', content: ['Reconnecting automatically after a page reload currently requires Chrome’s experimental flag chrome://flags/#enable-experimental-web-platform-features, which enables getDevices() and watchAdvertisements().'] },
        { type: 'paragraph', content: ['Without these features, manual reconnection is required after reload; reconnecting within the same session may still work. Experimental browser features can change.'] },
        { type: 'paragraph', content: ['The app checks connected printers regularly (heartbeat every 2 seconds). After a disconnect, it retries with increasing delays from 1 up to 30 seconds.'] },
        { type: 'paragraph', content: ['BLE advertisements can speed up reconnection. Reconnect checks also trigger when starting a print job or returning to the tab.'] },
        { type: 'paragraph', content: [act('reconnectNow'), ' tries the saved printer immediately without opening a device picker. ', act('disconnect'), ' closes the link and pauses auto-connect for this session while keeping the saved preference.'] },
        { type: 'paragraph', content: [act('forget'), ' removes the saved device; you will need to pair again afterward.'] },
        { type: 'paragraph', content: ['Under ', act('panelPrinter'), ', ', act('diagnosticsHeading'), ' shows saved device ID, browser-granted devices, ID matching, and API errors after clicking ', act('diagnosticsButton'), '. Refresh after changes or reloads.'] },
        { type: 'paragraph', content: ['Output includes device IDs, device names, and browser data; review before sharing.'] },
        { type: 'paragraph', content: ['Auto-connect is a convenience feature, not a guaranteed background link. Printers may power off when idle, browsers throttle background tabs, and macOS sleep drops connections.'] },
        { type: 'paragraph', content: ['Power the printer back on and bring the browser to the foreground. A native print proxy and USB auto-reconnect are possible future additions and not currently implemented.'] },
      ],
    },
    {
      id: 'jobs',
      title: 'Print Jobs, Pause, Cancel & Retry',
      blocks: [
        { type: 'paragraph', content: [act('printCurrent'), ' prints the template with the active record and the copy count in the Print panel (1–999). ', act('batchPrintSelected'), ' uses the selection and copy counts from the Batch cards instead.'] },
        { type: 'paragraph', content: ['Each job captures a snapshot of the template; later edits do not affect a running job. Only one job can run at a time.'] },
        { type: 'paragraph', content: ['In multiple mode, each job entry represents one composed carrier sheet, not one small label. Copies are pre-packed into slots.'] },
        { type: 'paragraph', content: ['The log therefore identifies each carrier sheet and its slot occupancy. Retry and resume act on whole sheets so individual slots are not accidentally duplicated.'] },
        { type: 'paragraph', content: [act('jobPause'), ' stops after the current page finishes transmitting. ', act('jobAbort'), ' requests job termination; labels already sent or printed cannot be recalled.'] },
        { type: 'paragraph', content: ['Print jobs are not persisted as a permanent history across reloads.'] },
        { type: 'paragraph', content: ['The job log displays each page’s status and sent copy count. “Sent (unconfirmed)” does not guarantee “printed”.'] },
        { type: 'paragraph', content: ['Check the paper before retrying to avoid duplicate labels. Errors appear in both the log and status messages.'] },
        { type: 'paragraph', content: [act('jobRetryFailed'), ' retries failed pages. ', act('jobResume'), ' or ', act('jobResumeNext'), ' processes remaining pending pages.'] },
        { type: 'paragraph', content: ['The circular arrow button on a log entry reprints that specific page. Verify connection, paper, and error details before reprinting.'] },
        { type: 'paragraph', content: ['Print logic has been verified with simulated transport against the bundled niimbluelib, not exhaustively across physical hardware. Discovery, real status responses, alignment, density, barcode scanability, and pause/cancel must be verified on your device.'] },
        { type: 'paragraph', content: ['For first-time setup: run a test print, print one single label, then run two batch labels with a pause.'] },
      ],
    },
  ],
  de: [
    {
      id: 'start',
      title: 'Schnellstart und Orientierung',
      blocks: [
        { type: 'paragraph', content: ['BetterNiimBlue gestaltet Etiketten für NIIMBOT-Drucker direkt im Browser. Öffne https://koljal.github.io/BetterNiimBlue/ in Chrome oder Edge. Alternativ kannst du die App über einen lokalen Webserver starten.'] },
        { type: 'paragraph', content: ['Eine direkt geöffnete HTML-Datei (file://) funktioniert wegen der ES-Module nicht. Safari und Firefox unterstützen die benötigten Druckerschnittstellen nicht.'] },
        { type: 'paragraph', content: ['Klicke auf ', act('new'), ', um eine leere Vorlage im gewünschten Format anzulegen oder einen zuletzt bearbeiteten Entwurf fortzusetzen. Bei ungespeicherten Änderungen fragt die App vorher nach.'] },
        { type: 'paragraph', content: ['Passe die Beispiele an oder füge Text, Rechtecke, Ellipsen, Linien, QR-Codes, Code-128-Barcodes, Symbole oder SVG-Grafiken hinzu.'] },
        { type: 'paragraph', content: ['Über ', act('templates'), ' in der Kopfleiste öffnest du deine eigenen Vorlagen und die Systemvorlagen mit Live-Vorschauen und Formatfiltern (', act('galleryFilterAll'), ', „50 × 30“, „2 × 25 × 30“, „Eigene“). Eigene Vorlagen stehen getrennt über den Systemvorlagen und werden lokal im Browser gespeichert.'] },
        { type: 'paragraph', content: ['Eigene Vorlagen lassen sich direkt umbenennen, nach Rückfrage überschreiben, samt zugehörigen Entwürfen löschen oder per JSON (einzeln oder mehrfach) importieren.'] },
        { type: 'paragraph', content: ['Die Doppelvorlagen verwenden den Mehrfachmodus: Für zwei gleiche Etiketten die Kopienzahl auf 2 setzen; alternativ zwei Datensätze drucken. Ein einzelnes Etikett lässt den zweiten Platz leer.'] },
        { type: 'paragraph', content: ['Die Arbeitsbereiche im Überblick:'] },
        {
          type: 'list',
          items: [
            [act('viewEdit'), ' zeigt den bearbeitbaren Arbeitsbereich mit ein- und ausblendbaren Millimeter-Linealen.'],
            [act('viewSim'), ' zeigt das schwarz-weiße Druckbild.'],
            [act('viewBatch'), ' verwaltet Datensätze und ihre Vorschauen.'],
            ['Rechts findest du unter ', act('panelElement'), ' die Auswahl-Eigenschaften und unter ', act('panelLabel'), ' die Etiketteneinstellungen und Ebenenliste.'],
            [act('panelPrinter'), ' enthält Verbindung, Druckaufträge und Kalibrierung; ', act('panelSettings'), ' enthält Sprache, Darstellung und Tooltip-Anzeige.'],
          ],
        },
        { type: 'paragraph', content: [act('help'), ' links neben dem Hell-/Dunkel-Symbol öffnet diese Anleitung. Schließe sie mit ', act('close'), ', Escape oder einem Klick auf den abgedunkelten Hintergrund.'] },
        { type: 'paragraph', content: ['Tooltips erklären Bedienelemente beim Darüberfahren oder beim Tastaturfokus. Escape blendet einen Tooltip aus.'] },
        { type: 'paragraph', content: ['Das Hell-/Dunkel-Symbol speichert die Darstellung lokal, verändert aber weder Etikett noch Druckbild.'] },
      ],
    },
    {
      id: 'files',
      title: 'Vorlagen, Datensätze und sichere Speicherung',
      blocks: [
        { type: 'paragraph', content: [act('open'), ' erlaubt die Auswahl einer oder mehrerer JSON-Vorlagen. Eine einzelne Datei wird als eigene Vorlage gespeichert und im Editor geöffnet; mehrere Dateien werden direkt unter „Eigene Vorlagen“ importiert, ohne den aktuellen Arbeitsentwurf zu ersetzen. Bereits vergebene Namen erhalten automatisch eine eindeutige Nummer statt stillschweigend zu überschreiben.'] },
        { type: 'paragraph', content: [act('save'), ' bietet ', act('saveCustom'), ' (lokal im Browser) sowie ', act('exportJson'), ' (lädt eine JSON-Sicherung ohne Datensätze und Kalibrierung herunter; Strg/Cmd+S).'] },
        { type: 'paragraph', content: ['Du kannst Vorlagen-JSON-Dateien, eine Datensatzdatei (.json, .csv, .tsv, .txt) oder eine Vektor-SVG-Datei (.svg) ins Fenster ziehen. Ein JSON-Objekt wird als Vorlage behandelt, ein JSON-Array als Datensatzliste.'] },
        { type: 'paragraph', content: ['Rasterbilder wie PNG, JPG, GIF, WebP, BMP oder TIFF werden beim Import abgelehnt. Alte Vorlagenformate mit „version“ oder Text-„inverted“ werden bewusst mit einer Fehlermeldung abgelehnt.'] },
        { type: 'paragraph', content: ['Das vollständige Vorlagen- und Datensatzformat mit Beispielen steht in JSON-Import.de.md im Repository.'] },
        { type: 'paragraph', content: ['Arbeitsentwurf, zuletzt bearbeitete Entwürfe, eigene Vorlagen, Datensätze, Einstellungen, Kalibrierung und das zuletzt gekoppelte Bluetooth-Gerät werden im LocalStorage dieses Browsers gespeichert. Automatisches Speichern sichert den Entwurf lokal und zeigt den Status an, ersetzt aber kein ausdrückliches Speichern oder einen JSON-Export. Beim Verlassen eines geänderten Entwurfs kannst du speichern, verwerfen oder abbrechen.'] },
        { type: 'paragraph', content: ['Bei gesperrtem oder vollem Speicher erscheint eine Warnung. Eigene Vorlagen speichern nur das Vorlagen-JSON, keine Datensätze, Kalibrierung oder Druckverläufe.'] },
      ],
    },
    {
      id: 'settings',
      title: 'Einstellungen, Sprache und Tooltips',
      blocks: [
        { type: 'paragraph', content: ['Der rechte Seitenreiter ', act('panelSettings'), ' enthält Sprache, Darstellung und die Anzeigeoptionen für Tooltips.'] },
        { type: 'paragraph', content: ['Unter ', act('settingsLanguage'), ' wählst du ', act('settingsLanguageSystem'), ' (folgt der Browser-Sprache: Deutsch → Deutsch, alles andere → Englisch), ', act('settingsLanguageEn'), ' oder ', act('settingsLanguageDe'), '. Ein Sprachwechsel aktualisiert die gesamte Oberfläche sofort, ohne Dokument, gespeicherte Vorlagen, Datensätze oder Kalibrierung zu verändern.'] },
        { type: 'paragraph', content: [act('tooltipsEnabled'), ' aktiviert oder deaktiviert sämtliche Tooltips der Anwendung.'] },
        { type: 'paragraph', content: ['Eine deaktivierte Anzeige entfernt einen gerade sichtbaren Tooltip.'] },
        { type: 'paragraph', content: [act('tooltipDelay'), ' läuft zwischen 0 und 2000 Millisekunden. Der Regler und das Zahlenfeld sind synchron. 0 ms bedeutet ohne Wartezeit; 500 ms ist der Standardwert.'] },
        { type: 'paragraph', content: ['Bei Tastaturfokus und Mauszeiger gilt dieselbe Verzögerung.'] },
        { type: 'paragraph', content: ['Ungültige Verzögerungswerte werden als Eingabefehler markiert und nicht übernommen. Der letzte gültige Wert bleibt erhalten.'] },
        { type: 'paragraph', content: ['Einstellungen werden lokal im Browser gespeichert; bei Speicherproblemen erscheint die vorhandene Speicherwarnung.'] },
        { type: 'paragraph', content: ['Unter Browserdaten lädt ', act('exportStorage'), ' alle BetterNiimBlue-Einträge (bnb.*) mit ihren Rohwerten 1:1 als JSON-Sicherung herunter. ', act('clearStorage'), ' löscht nach Rückfrage nur die BetterNiimBlue-Einträge (bnb.*) im LocalStorage und lädt die App neu; Einträge anderer Apps bleiben unberührt.'] },
      ],
    },
    {
      id: 'pwa',
      title: 'Als App installieren',
      blocks: [
        { type: 'paragraph', content: ['Klicke oben auf ', act('install'), '. Unterstützte Chromium-Browser öffnen dann den nativen Installationsdialog.'] },
        { type: 'paragraph', content: ['Der Dialog ist freiwillig; die App startet ihn nicht automatisch. Wenn er nicht angeboten wird, zeigt die App Hinweise für Chrome, Edge, Safari oder einen anderen Browser.'] },
        { type: 'paragraph', content: ['Die Installation wird auf dem Startbildschirm oder im Desktop-Anwendungsmenü verfügbar. Nach der Installation wird der Installationsbutton im Standalone-Fenster ausgeblendet.'] },
        { type: 'paragraph', content: ['Der Browser entscheidet selbst, ob und wann eine Installation möglich ist.'] },
        { type: 'paragraph', content: ['Die PWA benötigt einen sicheren Kontext: localhost beim lokalen Test oder HTTPS im Netzwerk bzw. im Hosting. Ohne HTTPS, außerhalb unterstützter Browser oder auf nicht unterstützten Plattformen bleibt die manuelle Installation möglich oder kann nicht angeboten werden.'] },
        { type: 'paragraph', content: ['Die PWA ist keine vollständige Offline-Version. Der Service Worker erzeugt absichtlich keinen App-Cache und bietet keine Garantie, dass die Anwendung nach einem Offline-Neustart verfügbar ist.'] },
        { type: 'paragraph', content: ['Gespeicherte Vorlagen und Daten bleiben LocalStorage, Bluetooth- und USB-Druck funktionieren weiterhin nur innerhalb der bestehenden Browsergrenzen.'] },
      ],
    },
    {
      id: 'edit',
      title: 'Elemente auswählen, bewegen und anordnen',
      blocks: [
        { type: 'paragraph', content: ['Ein Klick auf ein Element wählt es aus und zeigt rechts unter ', act('panelElement'), ' seine Eigenschaften. Ziehen verschiebt ungesperrte Elemente.'] },
        { type: 'paragraph', content: ['Ein Klick auf die freie Fläche hebt die Auswahl auf; dann erscheinen rechts die Etiketteneinstellungen. Eine Gummiband-Auswahl (auf freier Fläche ziehen) markiert alle berührten Elemente.'] },
        { type: 'paragraph', content: ['Shift- oder Strg/Cmd-Klick beziehungsweise Shift beim Gummiband erweitert oder verkleinert die Auswahl. Bei Gruppen wählt Alt-Klick ein einzelnes Mitglied.'] },
        { type: 'paragraph', content: ['Ziehe die Griffe der Auswahl, um ihre Größe zu ändern; bei Linien verschiebst du damit die Endpunkte. Shift beim Ziehen einer QR-Ecke erzwingt ein exaktes 1:1-Quadrat.'] },
        { type: 'paragraph', content: ['Alt beim Ziehen eines Griffs deaktiviert das Einrasten. Die Pfeiltasten verschieben die Auswahl um 0,1 mm, Shift+Pfeiltaste um 1 mm.'] },
        { type: 'paragraph', content: ['Gesperrte Elemente lassen sich weiterhin auswählen und über Eigenschaften bearbeiten, aber nicht verschieben oder skalieren.'] },
        { type: 'paragraph', content: [act('duplicate'), ' erstellt Kopien der Auswahl. ', act('delete'), ' entfernt die Auswahl.'] },
        { type: 'paragraph', content: [act('group'), ' verbindet mindestens zwei ausgewählte Elemente für gemeinsame Auswahl und Bewegung; ', act('ungroup'), ' entfernt deren Gruppierung, nicht die Elemente.'] },
        { type: 'paragraph', content: ['Unter ', act('arrange'), ' findest du Ausrichten-Funktionen (Links, X-Mitte, Rechts, Oben, Y-Mitte, Unten, auf dem Etikett zentrieren), Verteilen (bei drei oder mehr Elementen), Ebenen-Buttons (↑, ↓, ', act('arrangeFront'), ', ', act('arrangeBack'), ') sowie ', act('fitWidth'), ' und ', act('fitHeight'), ' zum Einpassen an die Ränder.'] },
        { type: 'paragraph', content: ['Die klappbare Ebenenliste unter ', act('panelLabel'), ' zeigt alle Elemente mit Name, Sperre, Auswahl und Z-Reihenfolge. Ein Klick auf eine Warnung in der Statusleiste oder auf einer Serienkarte springt direkt zu den betroffenen Elementen; Alt-Klick in der Statusleiste öffnet die Drucksimulation.'] },
        { type: 'paragraph', content: ['Das Raster legt die Schrittweite für das Einrasten fest; „aus“ deaktiviert es. Hilfslinien unterstützen das Ausrichten an Kanten, Mittelpunkten und Rändern.'] },
        { type: 'paragraph', content: [act('rulers'), ' blendet oben und links im Entwurf Millimeter-Lineale ein oder aus, die Format, Zoom und Scrollposition folgen und in Simulation, Serie und Export nicht erscheinen. Alle drei Optionen sind unabhängig voneinander.'] },
        { type: 'paragraph', content: ['Die Zoomtasten verändern nur die Bildschirmdarstellung. ', act('zoomFit'), ' passt das Etikett in den verfügbaren Arbeitsbereich ein.'] },
        {
          type: 'list',
          items: [
            ['Rückgängig: Strg/Cmd+Z.'],
            ['Wiederholen: Strg/Cmd+Y oder Strg/Cmd+Shift+Z.'],
            ['Kopieren/Einfügen: Strg/Cmd+C und Strg/Cmd+V (außerhalb von Eingabefeldern und offenen Dialogen; Einfügen versetzt fortlaufend um 2 mm).'],
            ['Alles auswählen: Strg/Cmd+A.'],
            ['Duplizieren: Strg/Cmd+D.'],
            ['Löschen: Entf/Backspace außerhalb von Eingabefeldern.'],
            ['Gruppieren: Strg/Cmd+G.'],
            ['Gruppierung lösen: Strg/Cmd+Shift+G.'],
          ],
        },
        { type: 'paragraph', content: ['Ein Doppelklick auf Text oder einen Code öffnet dessen Inhaltsfeld.'] },
      ],
    },
    {
      id: 'properties',
      title: 'Eigenschaften, Text und Codes',
      blocks: [
        { type: 'paragraph', content: ['Ohne Auswahl stellst du Breite, Höhe, Eckenradius, Auflösung und Ränder des Etiketts ein. Maße und Positionen sind in Millimetern angegeben.'] },
        { type: 'paragraph', content: ['Die Auflösung in dpi bestimmt die Umrechnung in Druckpixel und sollte zum Drucker passen. Ränder sind Orientierungshilfen, keine automatische Verschiebung des Inhalts.'] },
        { type: 'paragraph', content: ['Bei einer Auswahl kannst du optional einen lesbaren ', act('fieldName'), ' für die Ebenenliste vergeben und das Element über ', act('fieldRotation'), ' in 90°-Schritten (0°, 90°, 180°, 270°) um seine Mitte drehen. X und Y bestimmen die Position ab der linken oberen Etikettenecke; Breite und Höhe den Elementbereich.'] },
        { type: 'paragraph', content: ['Linien nutzen die Koordinaten ihrer beiden Endpunkte sowie ', act('fieldLineColor'), ' (Schwarz oder Weiß) und durchgezogene, gestrichelte oder gepunktete Linienarten. Rechtecke bieten Eckenradius, Linienbreite (0 blendet die Kontur aus), Linienlage, ', act('fieldStrokeColor'), ', ', act('fieldBackground'), ' und durchgezogene, gestrichelte oder gepunktete Konturen.'] },
        { type: 'paragraph', content: ['Ellipsen verwenden Breite und Höhe als Oval oder Kreis und unterstützen Linienbreite (0 blendet die Kontur aus), Linienlage, ', act('fieldStrokeColor'), ', ', act('fieldBackground'), ' sowie durchgezogene, gestrichelte oder gepunktete Konturen.'] },
        { type: 'paragraph', content: [act('fieldFillNone'), ' als Hintergrund lässt darunterliegende Ebenen durchscheinen; Weiß bedeutet im Druckbild unbedruckt und überdeckt darunterliegende Inhalte. Weiß auf Weiß und Schwarz auf Schwarz sind erlaubt.'] },
        { type: 'paragraph', content: ['Text bietet Inhalt, Schriftgröße in Punkt, Schriftart, normalen oder fetten Schnitt, Kursivschrift, Unterstreichung, ', act('fieldTextColor'), ' (inklusive Unterstreichung), ', act('fieldBackground'), ' (Transparent, Weiß oder Schwarz mit einstellbarem Innenabstand) und Schreibweise.'] },
        { type: 'paragraph', content: ['Der Buchstabenabstand ist von 0 bis 5 mm einstellbar und wird bei Messung und Umbruch berücksichtigt. Horizontale und vertikale Ausrichtung sowie Zeilenhöhe steuern die Position.'] },
        { type: 'paragraph', content: [act('fieldOverflow'), ' entscheidet, was mit zu langem Text passiert: Verkleinern passt die Schrift an, Umbrechen verteilt Text auf Zeilen, Abschneiden begrenzt den sichtbaren Inhalt, Warnen weist auf Überlauf hin. Prüfe lange Texte in der Simulation.'] },
        { type: 'paragraph', content: ['QR-Codes bieten Fehlerkorrektur L, M, Q oder H und die Aktion ', act('makeSquare'), ' (1:1). Eine höhere Stufe verträgt mehr Beschädigung, braucht aber bei gleichem Inhalt mehr Module und damit ausreichend Platz.'] },
        { type: 'paragraph', content: ['Die Ruhezone ist der freie Rand in Modulbreiten. Code-128-Barcodes können ihren Inhalt zusätzlich als Klartext anzeigen.'] },
        { type: 'paragraph', content: ['Zu kleine Codes oder unzureichende Ruhezonen können unlesbar sein; Warnungen vor einem echten Testdruck beheben.'] },
        { type: 'paragraph', content: ['In Text- und Code-Inhalte kannst du Platzhalter wie {{name}} schreiben oder über die Platzhalter-Chips unterhalb des Inhaltsfelds direkt einfügen. Der jeweils aktive Datensatz ersetzt sie.'] },
        { type: 'paragraph', content: ['Für Serien gibt es zusätzlich {{_nr}}, {{_nr04}}, {{_gesamt}}, {{_datum}}, {{_monat}} und {{_jahr}}. Nummern laufen in tatsächlicher Druckreihenfolge ab 1; Kopien werden einzeln gezählt.'] },
        { type: 'paragraph', content: ['Datum, Monat und Jahr verwenden das Druckdatum. Diese Systemfelder benötigen keine Datensatzspalte.'] },
        { type: 'paragraph', content: ['Fehlende normale Felder werden als Warnung angezeigt. Die Datensatzpfeile unten wechseln die Vorschau, ändern aber nicht die Vorlage.'] },
        { type: 'paragraph', content: ['Mit ', act('addSymbol'), ' öffnest du die eingebaute, lizenzfreie Piktogramm-Bibliothek mit Suchfeld und Umschalter zwischen weißem und schwarzem Vorschau-Hintergrund. Ein Klick fügt das Symbol als SVG-Element passend zur Vorschau ein (weiße Vorschau = weißer Hintergrund ohne Farbtausch; schwarze Vorschau = schwarzer Hintergrund mit Farbtausch). Beide Einstellungen lassen sich anschließend unabhängig ändern.'] },
        { type: 'paragraph', content: ['Mit ', act('importSvg'), ' (oder per Drag-and-Drop einer .svg-Datei) importierst du lokale Vektor-Logos. Die App prüft jede SVG-Datei streng per Allowlist: Skripte, Ereignisattribute, Inline-Styles, eingebettete Rasterbilder (<image>), externe Referenzen, Filter, Animationen sowie <text>-Elemente werden abgelehnt.'] },
        { type: 'paragraph', content: ['Texte bitte vor dem Import in Pfade umwandeln. Zulässig sind Dateien bis 2 MB, maximal 100.000 Zeichen und eine viewBox bis 5.000 Einheiten pro Achse.'] },
        { type: 'paragraph', content: ['Vorschau, Drucksimulation, PNG-Export und Druck verwenden dasselbe deterministische 1-Bit-Rasterbild (längste Kante max. 600 px) mit einstellbarer Schwelle (1–254), ', act('fieldBackground'), ' (Transparent, Weiß oder Schwarz) und ', act('fieldSvgInvert'), '. Pixel mit Alpha < 128 werden transparent, ab Alpha >= 128 deckend schwarz oder weiß. Der Farbtausch wirkt nur auf deckende Grafikpixel, nicht auf Transparenz oder den Elementhintergrund. Schlägt das Rastern fehl, brechen PNG-Export und Druck mit einer Fehlermeldung ab.'] },
        { type: 'paragraph', content: ['Ungültige Zahleneingaben werden rot markiert und nicht übernommen. Beim Verlassen des Feldes wird wieder der gültige Wert angezeigt.'] },
        { type: 'paragraph', content: ['Änderungen an gültigen Eigenschaften wirken direkt; für eine Korrektur kannst du ', act('undo'), ' nutzen.'] },
      ],
    },
    {
      id: 'batch',
      title: 'Serien, Spalten-Zuordnung und PNG-Kontaktbogen',
      blocks: [
        { type: 'paragraph', content: ['Öffne ', act('viewBatch'), ' und lade Daten über ', act('batchImport'), ' oder füge CSV, TSV beziehungsweise ein JSON-Array in das Textfeld ein. ', act('batchApplyPaste'), ' startet den Import.'] },
        { type: 'paragraph', content: ['Eine JSON-Liste wird direkt übernommen; Tabellen zeigen zunächst die Spalten-Zuordnung.'] },
        { type: 'paragraph', content: ['Prüfe bei Tabellen das Trennzeichen und ob die erste Zeile eine Kopfzeile ist. Ordne jedem Platzhalter eine Spalte zu; ', act('batchUnmapped'), ' lässt dieses Feld leer.'] },
        { type: 'paragraph', content: ['Die Tabelle zeigt die ersten fünf Datenzeilen zur Kontrolle. Erst ', act('batchApplyMapping'), ' ersetzt die bisherige Liste.'] },
        { type: 'paragraph', content: [act('batchCancelMapping'), ' verwirft nur die noch offene Tabellen-Zuordnung. ', act('batchClear'), ' entfernt die gesamte importierte Liste, nicht die Vorlage.'] },
        { type: 'paragraph', content: [act('batchSelectAll'), ' wählt sämtliche Etiketten für Export und Druck aus, ', act('batchSelectNone'), ' hebt die Auswahl auf. Die Checkbox jeder Karte wählt nur dieses Etikett; die Kopienzahl daneben gilt für den Druck.'] },
        { type: 'paragraph', content: ['Ein Klick auf die Kartenvorschau öffnet den betreffenden Datensatz im Entwurf. Ohne Datensätze gibt es eine Karte für das aktuelle Etikett.'] },
        { type: 'paragraph', content: ['Die Vorschau kann zwischen dem Layout und der 1-Bit-Simulation wechseln. ', act('batchPngColumns'), ' bestimmt die Spaltenzahl des Kontaktbogens (1–12).'] },
        { type: 'paragraph', content: [act('batchExportPng'), ' lädt einen Kontaktbogen der ausgewählten Etiketten herunter, bei großen Serien mehrere PNG-Dateien. Jedes ausgewählte Etikett erscheint einmal (mit dem ersten zugehörigen Laufnummern-Kontext); die Druck-Kopienzahl vervielfacht es im PNG nicht.'] },
        { type: 'paragraph', content: ['Diese Vorschau ist kein kalibrierter Druckkopfbeschnitt.'] },
        { type: 'paragraph', content: ['Unter ', act('panelPrinter'), ' kannst du ', act('layoutMultiple'), ' wählen. Die Vorlage beschreibt weiterhin nur das kleine Etikett; Breite und Höhe darunter bleiben unverändert.'] },
        { type: 'paragraph', content: ['Die Druckanordnung legt zusätzlich Trägergröße, Raster, Drehung, Zwischenabstand und Außenrand fest. Ein passender Vorschlag übernimmt eine gültige Anordnung; die Vorschau zeigt jede Trägerfläche mit belegten und leeren Druckplätzen.'] },
        { type: 'paragraph', content: ['Der Assistent ', act('layoutCount'), ' berechnet für 1–5 Plätze passende 0°- oder 90°-Varianten. ', act('layoutConvert'), ' skaliert und zentriert den Entwurf einmalig auf das endgültige kleine Etikett und ist ein Rückgängig-Schritt.'] },
        { type: 'paragraph', content: ['Starkes Verkleinern oder zu kleine Schrift wird gewarnt. Unter ', act('layoutAdvanced'), ' bleiben Reihen, Spalten, Abstände und Ränder manuell einstellbar.'] },
        { type: 'paragraph', content: ['Beim Zurückstellen auf 1 Etikett wird der Entwurf nicht automatisch vergrößert. ', act('layoutUpscale'), ' passt ihn ausdrücklich auf die gewählte Trägerfläche an.'] },
        { type: 'paragraph', content: ['Änderungen von Anzahl, Drehung oder Trägermaß skalieren nicht stillschweigend weiter.'] },
        { type: 'paragraph', content: ['Eine Datenzeile beziehungsweise jede Kopie erzeugt ein kleines Etikett. Die Plätze werden in Reihenfolge gefüllt; nicht belegte Plätze am Ende bleiben leer und werden nicht durch zusätzliche Datensätze aufgefüllt. „7 kleine Etiketten · 3 Trägerflächen (3 + 3 + 1)“ bedeutet beispielsweise drei zusammengesetzte Druckseiten.'] },
        { type: 'paragraph', content: ['Im Mehrfachmodus exportiert ', act('batchExportPng'), ' zusammengesetzte Trägerflächen statt einzelner Etiketten. Vorschau, PNG und Druck verwenden dieselbe Reihenfolge und dieselbe Seitenzuordnung.'] },
        { type: 'paragraph', content: [act('batchPrintSelected'), ' wechselt zum Druckerbereich und startet einen Auftrag für die Auswahl einschließlich ihrer Kopienzahlen. Prüfe zuerst Warnungen, Verbindung und Kalibrierung.'] },
        { type: 'paragraph', content: ['Die aktive Datensatzvorschau ist unabhängig von der Serienauswahl.'] },
      ],
    },
    {
      id: 'simulation',
      title: 'Drucksimulation und Druckeinstellungen',
      blocks: [
        { type: 'paragraph', content: ['Die Drucksimulation zeigt das in Schwarz und Weiß umgerechnete Etikett. Die Schwelle (1–254) legt fest, ab welcher Helligkeit ein Pixel schwarz wird; ein höherer Wert macht mehr Pixel schwarz.'] },
        { type: 'paragraph', content: ['Die Dichte (1–5) steuert dagegen die Druckintensität am Gerät, nicht die Bildschirmfarbe.'] },
        { type: 'paragraph', content: [act('simApplyCalibration'), ' schaltet die gespeicherte Positions-, Drehungs- und Skalierungskorrektur in der Simulation ein oder aus. Es verändert nicht das gespeicherte Profil.'] },
        { type: 'paragraph', content: ['Ist das Etikett breiter als der Druckkopf, wird das echte Druckbild mittig beschnitten; die Simulation markiert den nicht druckbaren Bereich grau.'] },
        { type: 'paragraph', content: ['Eine Bildschirmvorschau garantiert weder den tatsächlichen Druck noch die Lesbarkeit von QR-Codes und Barcodes. Prüfe das Ergebnis am Gerät mit einem Testdruck und scanne gedruckte Codes, besonders bei kleinen Modulen.'] },
        { type: 'paragraph', content: ['Der Mehrfachmodus ist nur für eine ausreichend große, durchgehend bedruckbare Rolle oder Fläche geeignet. Vorgestanzte Einzel-Etiketten werden nicht physisch in mehrere kleine Etiketten geteilt.'] },
        { type: 'paragraph', content: ['Zu kleine Druckkopfflächen oder Layouts außerhalb des Trägers werden vor dem Druck abgewiesen statt unbemerkt beschnitten.'] },
      ],
    },
    {
      id: 'printer',
      title: 'Drucker verbinden und kalibrieren',
      blocks: [
        { type: 'paragraph', content: ['Unter ', act('panelPrinter'), ' öffnet ', act('connectBt'), ' die Geräteauswahl des Browsers. Schalte den NIIMBOT ein und erteile den Zugriff.'] },
        { type: 'paragraph', content: ['Web Bluetooth unterstützt nur Bluetooth Low Energy, nicht klassisches Bluetooth SPP. ', act('connectSerial'), ' öffnet stattdessen die Auswahl eines seriellen Anschlusses.'] },
        { type: 'paragraph', content: ['Verfügbarkeit hängt von Browser, Betriebssystem und Gerät ab.'] },
        { type: 'paragraph', content: ['Modell, Auflösung, Druckrichtung und Druckkopfbreite werden nach Möglichkeit vom Gerät ermittelt. ', act('auto'), ' ist die empfohlene Einstellung für Druckaufgabe und Druckrichtung.'] },
        { type: 'paragraph', content: ['Manuelle Vorgaben überschreiben die Erkennung; eine falsche Druckaufgabe kann den Druck verhindern. Eine leere Druckkopfbreite verwendet die Erkennung beziehungsweise Modellvorgaben.'] },
        { type: 'paragraph', content: ['Bei einer Auflösungswarnung übernimmt ', act('switchDpi'), ' die Geräteauflösung in die Vorlage.'] },
        { type: 'paragraph', content: ['Die Kalibrierung korrigiert den Druck, nicht die Geometrie der Vorlage. Versatz X/Y verschiebt das Druckbild, Drehung dreht es und Skalierung X/Y streckt oder staucht es; 1 bedeutet unveränderte Größe.'] },
        { type: 'paragraph', content: ['Das Profil wird lokal pro Druckermodell und Etikettengröße gespeichert und nicht mit der Vorlage exportiert.'] },
        { type: 'paragraph', content: [act('testPreviewToggle'), ' blendet eine Kalibrierungsvorschau ein oder aus, ohne zu drucken. ', act('testPrint'), ' druckt eine Kalibrierungsseite.'] },
        { type: 'paragraph', content: ['Messe das Ergebnis und passe das Profil an. ', act('resetCalibration'), ' setzt nur das aktuelle Kalibrierungsprofil auf Versatz 0, Drehung 0 und Skalierung 1 zurück.'] },
      ],
    },
    {
      id: 'bluetooth',
      title: 'Automatische Bluetooth-Verbindung und Grenzen',
      blocks: [
        { type: 'paragraph', content: [act('autoConnect'), ' ist optional. Kopple den Drucker zuerst einmal mit ', act('connectBt'), '.'] },
        { type: 'paragraph', content: ['Die App speichert die Option und das zuletzt gekoppelte Gerät lokal. Auf macOS muss Google Chrome in den Systemeinstellungen Bluetooth-Zugriff erhalten.'] },
        { type: 'paragraph', content: ['Für automatische Verbindung nach einem Neuladen braucht Chrome derzeit das experimentelle Flag chrome://flags/#enable-experimental-web-platform-features. Es schaltet getDevices() und watchAdvertisements() frei.'] },
        { type: 'paragraph', content: ['Ohne diese Funktionen ist nach dem Neuladen erneut manuelles Verbinden nötig; Wiederverbinden innerhalb derselben Sitzung kann trotzdem funktionieren. Experimentelle Browserfunktionen können sich ändern.'] },
        { type: 'paragraph', content: ['Die App prüft den verbundenen Drucker regelmäßig (Heartbeat alle 2 Sekunden). Nach einem Abbruch wiederholt sie die Verbindung mit wachsenden Wartezeiten von 1 bis maximal 30 Sekunden.'] },
        { type: 'paragraph', content: ['Empfangene BLE-Advertisements können den Versuch beschleunigen. Auch beim Start eines Druckauftrags und bei der Rückkehr in den Tab wird eine mögliche Wiederverbindung geprüft.'] },
        { type: 'paragraph', content: [act('reconnectNow'), ' versucht den gespeicherten Drucker sofort zu erreichen, ohne eine neue Geräteauswahl. ', act('disconnect'), ' beendet die Verbindung und pausiert die Automatik für diese Sitzung, lässt die gespeicherte Option aber erhalten.'] },
        { type: 'paragraph', content: [act('forget'), ' entfernt das gespeicherte Gerät; danach musst du es erneut koppeln.'] },
        { type: 'paragraph', content: ['Unter ', act('panelPrinter'), ' zeigt ', act('diagnosticsHeading'), ' nach ', act('diagnosticsButton'), ' die gespeicherte Geräte-ID, die vom Browser freigegebenen Geräte, deren ID-Abgleich und mögliche API-Fehler. Nach Änderungen oder Neuladen erneut aktualisieren.'] },
        { type: 'paragraph', content: ['Die Ausgabe enthält Geräte-IDs, Gerätenamen und Browserdaten; prüfe sie vor dem Weitergeben.'] },
        { type: 'paragraph', content: ['Die Automatik ist eine Komfortfunktion, keine garantierte Hintergrundverbindung. Drucker können sich bei Inaktivität abschalten, Browser drosseln Hintergrundtabs und macOS-Ruhezustand unterbricht Verbindungen.'] },
        { type: 'paragraph', content: ['Schalte das Gerät wieder ein und bringe den Browser in den Vordergrund. Ein nativer Print-Proxy und USB-Auto-Reconnect sind mögliche spätere Erweiterungen, derzeit nicht implementiert.'] },
      ],
    },
    {
      id: 'jobs',
      title: 'Druckaufträge, Pause, Abbruch und Wiederholung',
      blocks: [
        { type: 'paragraph', content: [act('printCurrent'), ' druckt die Vorlage mit dem aktiven Datensatz und der Kopienzahl im Druckerbereich (1–999). ', act('batchPrintSelected'), ' verwendet stattdessen die Auswahl und Kopienzahlen der Serienkarten.'] },
        { type: 'paragraph', content: ['Ein Auftrag hält einen Schnappschuss der Vorlage fest; spätere Änderungen ändern diesen laufenden Auftrag nicht. Es kann nur ein Auftrag gleichzeitig laufen.'] },
        { type: 'paragraph', content: ['Im Mehrfachmodus ist jeder Job-Eintrag eine zusammengesetzte Trägerseite, nicht ein einzelnes kleines Etikett. Kopien werden vorab auf Druckplätze verteilt.'] },
        { type: 'paragraph', content: ['Das Protokoll nennt daher die Trägerfläche sowie die enthaltene Belegung. Wiederholen und Fortsetzen betreffen Seiten; sie drucken keine einzelnen Plätze aus Versehen doppelt.'] },
        { type: 'paragraph', content: [act('jobPause'), ' stoppt nach der laufenden Seite, nicht mitten im bereits übertragenen Druck. ', act('jobAbort'), ' fordert das Beenden des Auftrags an; bereits gesendete oder gedruckte Etiketten lassen sich nicht zurückholen.'] },
        { type: 'paragraph', content: ['Druckaufträge werden nicht als dauerhaftes Protokoll über ein Neuladen hinweg gespeichert.'] },
        { type: 'paragraph', content: ['Das Job-Protokoll zeigt pro Seite Status und gesendete Kopienzahl. „Gesendet (unbestätigt)“ bedeutet nicht sicher „gedruckt“.'] },
        { type: 'paragraph', content: ['Prüfe das Papier, bevor du wiederholst, um doppelte Etiketten zu vermeiden. Fehler werden im Protokoll und als Meldung angezeigt.'] },
        { type: 'paragraph', content: [act('jobRetryFailed'), ' versucht fehlgeschlagene Seiten erneut. ', act('jobResume'), ' beziehungsweise ', act('jobResumeNext'), ' arbeitet die noch wartenden Seiten ab.'] },
        { type: 'paragraph', content: ['Der Kreis-Pfeil einer Protokollzeile druckt genau diese Seite erneut. Vor einem erneuten Druck Verbindung, Papier und Fehlermeldung prüfen.'] },
        { type: 'paragraph', content: ['Die Drucklogik wurde mit simulierter Übertragung gegen die mitgelieferte niimbluelib geprüft, nicht vollständig mit physischer Hardware. Gerätesuche, echte Statusantworten, Drucklage, Dichte, Code-Lesbarkeit und Pause/Abbruch müssen am eigenen Gerät geprüft werden.'] },
        { type: 'paragraph', content: ['Für die erste Inbetriebnahme: Testdruck, ein einzelnes Etikett, dann zwei Serienetiketten mit Pause.'] },
      ],
    },
  ],
};

export function getHelpActionLabel(id, locale = getLocale()) {
  const entry = HELP_ACTIONS[id];
  if (!entry) throw new Error(`Unknown help action id: ${id}`);
  return t(entry.key, entry.params, locale);
}

function resolveInline(content, locale) {
  return content.map((part) => {
    if (typeof part === 'string') return part;
    if (part.type === 'action') {
      const text = part.id ? getHelpActionLabel(part.id, locale) : part.text;
      return { ...part, text };
    }
    throw new Error(t('help.unknownInline', { type: part.type }, locale));
  });
}

export function getHelpSections(locale = getLocale()) {
  const resolvedLocale = normalizeLocale(locale);
  const raw = RAW_SECTIONS[resolvedLocale] ?? RAW_SECTIONS.en;
  return raw.map((section) => ({
    ...section,
    blocks: section.blocks.map((block) => {
      if (block.type === 'paragraph') {
        return { ...block, content: resolveInline(block.content, resolvedLocale) };
      }
      if (block.type === 'list') {
        return { ...block, items: block.items.map((item) => resolveInline(item, resolvedLocale)) };
      }
      throw new Error(t('help.unknownBlock', { type: block.type }, resolvedLocale));
    }),
  }));
}

export const helpSections = getHelpSections('en');

function markdownInline(content, locale) {
  const escape = (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/([\\`*_[\]{}])/g, '\\$1')
    .replace(/^(\s*)([#>+-]|\d+\.)(?=\s)/, '$1\\$2');
  return content.map((part) => {
    if (typeof part === 'string') return escape(part);
    if (part.type === 'action') {
      const text = part.id && !part.text ? getHelpActionLabel(part.id, locale) : part.text;
      return `**${escape(text)}**`;
    }
    throw new Error(t('help.unknownInline', { type: part.type }, locale));
  }).join('');
}

export function helpMarkdown(sectionsOrLocale = 'en', localeArg) {
  const isLocale = typeof sectionsOrLocale === 'string';
  const locale = normalizeLocale(isLocale ? sectionsOrLocale : (localeArg ?? 'en'));
  const sections = isLocale ? getHelpSections(locale) : sectionsOrLocale;
  return sections.map(({ title, blocks }) => {
    const body = blocks.map((block) => {
      if (block.type === 'paragraph') return markdownInline(block.content, locale);
      if (block.type === 'list') return block.items.map((item) => `- ${markdownInline(item, locale)}`).join('\n');
      throw new Error(t('help.unknownBlock', { type: block.type }, locale));
    }).join('\n\n');
    return `### ${title}\n\n${body}`;
  }).join('\n\n');
}
