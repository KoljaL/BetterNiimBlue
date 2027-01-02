# JSON Import: Templates and Records

**English** · [Deutsch](./JSON-Import.de.md)

JSON files can be loaded as a label template using **Open** in the header; a
record list is imported under the **Batch** tab using **Import data (CSV/TSV/JSON) …**
or the paste field. You can also drag a `.json` file into the window: an object
(`{...}`) is recognized as a template, and an array (`[...]`) as a record list.
The **Open** button always expects a template.

This reference describes the currently implemented format for humans and LLMs.
There are **two separate formats**:

| File | Root | Purpose | Import |
| --- | --- | --- | --- |
| Template | Object `{ ... }` | Label size, print settings, and elements | **Open** in the header, or drag & drop `.json` |
| Records | Array `[ ... ]` | Values for template placeholders | **Batch** → **Import data (CSV/TSV/JSON) …**, paste field, or drag & drop |

## Contents

- [Quick Start for Humans and LLMs](#quick-start-for-humans-and-llms)
- [Template Format](#template-format)
  - [Full Example](#full-example)
  - [General Rules](#general-rules)
  - [Root Object](#root-object)
  - [`layout`](#layout)
  - [`label`](#label)
  - [`print`](#print)
  - [Common Element Fields](#common-element-fields)
  - [`text`](#text)
  - [`rect`](#rect)
  - [`line`](#line)
  - [`ellipse`](#ellipse)
  - [`qr`](#qr)
  - [`barcode`](#barcode)
  - [`svg`](#svg)
- [Record Format and Placeholders](#record-format-and-placeholders)
  - [Example](#example)
  - [System Placeholders for Batch Runs](#system-placeholders-for-batch-runs)
- [Pre-Import Checklist](#pre-import-checklist)

## Quick Start for Humans and LLMs

This valid minimal example is enough for a simple template. Save it as
`template.json` and import it via **Open**:

```json
{
  "label": {
    "widthMm": 50,
    "heightMm": 30,
    "marginsMm": { "top": 1, "right": 1, "bottom": 1, "left": 1 }
  },
  "elements": [
    {
      "id": "titel",
      "type": "text",
      "x": 2,
      "y": 2,
      "w": 46,
      "h": 8,
      "value": "{{titel}}",
      "fontSizePt": 11,
      "fontFamily": "Arial, Helvetica, sans-serif",
      "align": "left",
      "overflow": "shrink",
      "textColor": "black",
      "background": "none"
    }
  ]
}
```

The template uses a placeholder named `titel`. Save as `data.json` and load it
under the **Batch** tab via **Import data (CSV/TSV/JSON) …**:

```json
[
  { "titel": "Schraube M4" },
  { "titel": "Mutter M4" }
]
```

In a batch template you can also use system placeholders. For example,
`{{_nr04}}/{{_gesamt}}` evaluates to `0001/2` and `0002/2` for two batch
records. Numbering follows actual printed labels, including extra copies. See
[Record Format and Placeholders](#record-format-and-placeholders) for all system
placeholders and their formatting.

For LLM-generated templates: the minimal example is a valid starting point; all
required fields and allowed values are listed in the tables below. Copy property
names and casing verbatim. Numeric values such as label dimensions must be JSON
numbers, not strings.

Save files as UTF-8 and valid JSON: double quotes, no comments, no trailing
commas, unquoted numbers, and decimal points instead of commas. A leading
UTF-8 BOM is allowed.

## Template Format

### Full Example

Save as `template.json`. It demonstrates all supported element types and matches
the sample records further below:

```json
{
  "label": {
    "widthMm": 50,
    "heightMm": 30,
    "cornerRadiusMm": 2,
    "dpi": 203,
    "marginsMm": { "top": 1, "right": 1, "bottom": 1, "left": 1 }
  },
  "print": { "density": 3, "threshold": 128 },
  "elements": [
    {
      "id": "rahmen",
      "type": "rect",
      "rotationDeg": 0,
      "name": "",
      "x": 1, "y": 1, "w": 48, "h": 28,
      "cornerRadiusMm": 1.5,
      "strokeWidthMm": 0.35,
      "strokeAlign": "inside",
      "strokeColor": "black",
      "fill": "none",
      "lineStyle": "solid",
      "locked": true
    },
    {
      "id": "titel",
      "type": "text",
      "rotationDeg": 0,
      "name": "",
      "groupId": "inhalt",
      "x": 3, "y": 3, "w": 44, "h": 8,
      "value": "{{titel}}",
      "fontSizePt": 11,
      "fontFamily": "Arial, Helvetica, sans-serif",
      "fontWeight": "bold",
      "fontStyle": "normal",
      "underline": false,
      "textTransform": "none",
      "letterSpacingMm": 0,
      "align": "left",
      "verticalAlign": "middle",
      "lineHeight": 1.2,
      "overflow": "shrink",
      "textColor": "black",
      "background": "none",
      "paddingMm": 0.5
    },
    {
      "id": "trennlinie",
      "type": "line",
      "rotationDeg": 0,
      "name": "",
      "x1": 3, "y1": 12, "x2": 47, "y2": 12,
      "strokeWidthMm": 0.25,
      "strokeColor": "black",
      "lineStyle": "solid"
    },
    {
      "id": "barcode",
      "type": "barcode",
      "rotationDeg": 0,
      "name": "",
      "groupId": "inhalt",
      "x": 3, "y": 15, "w": 28, "h": 11,
      "value": "{{nr}}",
      "symbology": "code128",
      "quietZoneModules": 10,
      "showText": true
    },
    {
      "id": "qr",
      "type": "qr",
      "rotationDeg": 0,
      "name": "",
      "groupId": "inhalt",
      "x": 34, "y": 15, "w": 12, "h": 12,
      "value": "{{nr}}",
      "errorCorrection": "M",
      "quietZoneModules": 2
    }
  ]
}
```

### General Rules

- The root value must be an object. Property names must match the tables exactly;
  keys are case-sensitive.
- **Required** means the property must be present. **Default** means the value
  is filled in only when omitted; `null` is not a substitute for defaults except
  for `groupId`.
- Numbers must be finite JSON numbers; integers must have no fractional part.
  Lengths and coordinates are in millimeters, and font sizes are in points (pt).
- Unlisted properties are discarded on import. There are no other element types
  such as raster images, EAN, or separate group objects. Only `svg` is used for
  vector graphics and symbols.
- Validation collects errors with field paths and rejects the entire template.
  It intentionally does **not** migrate legacy templates: any template with a
  `version` field or a text element containing `inverted` is rejected with an
  error message, and required color/background fields must be stated explicitly.
  It does not check whether elements stay inside the label bounds or whether
  codes are physically scannable. Verify in preview and with a test print.

### Root Object

| Field | Required / Default | Type and meaning |
| --- | --- | --- |
| `label` | Required | Object with label dimensions and margins. |
| `print` | optional, see below | Object with print settings. |
| `elements` | Required | Array of element objects; `[]` is allowed. Order is draw order: later elements render above earlier ones. |
| `layout` | optional | Multi-label layout with carrier size and grid; defaults to `mode: "single"`. |

> **Breaking change:** The root `version` field has been removed. There is only
> one template format with no automatic migration or legacy raster mode. Old
> template files containing `version` or text `inverted` are rejected on import.

### `layout`

For a normal single-label print page, keep `layout` at `{ "mode": "single" }`.
Multiple labels per carrier sheet use `mode: "multiple"`:

| Field | Required / Default | Type and meaning |
| --- | --- | --- |
| `carrierWidthMm` | `50` | Carrier width in millimeters. |
| `carrierHeightMm` | `30` | Carrier height in millimeters. |
| `rows` | `1` | Integer 1–100 grid rows. |
| `columns` | `1` | Integer 1–100 grid columns. |
| `rotationDeg` | `0` | Design orientation: `0` or `90`. |
| `gapXmm` | `0` | Horizontal gap between slot edges. |
| `gapYmm` | `0` | Vertical gap between slot edges. |
| `margin` | All sides `0` | Object with `top`, `right`, `bottom`, and `left`. |
| `fillOrder` | `row-major` | `row-major` or `column-major` slot fill order. |
| `showGuides` | `false` | Show divider lines in preview only. |

The template stores only the final small label. Import validates grid geometry
and rejects overflows; it does not automatically downscale the design. Before
printing, active records fill the carrier slots and unused trailing slots stay
empty. In multiple mode, calibration is stored by carrier size rather than by
small label size.

### `label`

| Field | Required / Default | Type and meaning |
| --- | --- | --- |
| `widthMm` | Required | Number > 0 and ≤ 500; label width. |
| `heightMm` | Required | Number > 0 and ≤ 500; label height. |
| `cornerRadiusMm` | `0` | Number ≥ 0; corner radius for label display. Does not auto-clip print output. |
| `dpi` | `203` | Integer 1–1200; target resolution. |
| `marginsMm` | Required | Object containing all four margin fields below. |
| `marginsMm.top` | Required | Number ≥ 0; top margin. |
| `marginsMm.right` | Required | Number ≥ 0; right margin. |
| `marginsMm.bottom` | Required | Number ≥ 0; bottom margin. |
| `marginsMm.left` | Required | Number ≥ 0; left margin. |

Margins act as guides and simulation aids; they do not automatically shift or
clip elements. Choose sensible values matching your label stock. Editor inputs
may enforce stricter bounds than file import.

### `print`

`print` may be omitted, in which case both defaults apply. If present, it must
be an object. Individual properties may also be omitted.

| Field | Required / Default | Type and meaning |
| --- | --- | --- |
| `density` | `3` | Integer 1–5; print density. Additionally clamped to the printer model’s supported range when printing. |
| `threshold` | `128` | Integer 1–254; brightness cutoff for black-and-white conversion. Darker pixels become black. |

### Common Element Fields

Every entry in `elements` must be an object:

| Field | Required / Default | Type and meaning |
| --- | --- | --- |
| `id` | Required | Non-empty string, unique within the template; whitespace alone is not valid. |
| `type` | Required | Exactly `text`, `rect`, `ellipse`, `line`, `qr`, `barcode`, or `svg`. |
| `groupId` | `null` | String or `null`; elements sharing a non-empty group ID form a group in the editor. No separate group object is needed. |
| `locked` | `false` | Boolean; prevents moving and resizing in the editor. |
| `rotationDeg` | `0` | Integer `0`, `90`, `180`, or `270`; rotates clockwise around the center of the element’s unrotated box. |
| `name` | `""` | String for the layer list; when empty, the technical `id` is displayed. |

For `text`, `rect`, `ellipse`, `qr`, `barcode`, and `svg`, these box fields are
also required:

| Field | Type and meaning |
| --- | --- |
| `x`, `y` | Finite numbers; top-left corner relative to the label’s top-left corner. X increases right, Y increases down. Negative values are allowed on import. |
| `w`, `h` | Numbers > 0; box width and height. |

Coordinates and sizes are converted to target pixels and rounded when rendering.
Content outside label bounds may be clipped; validation does not enforce label
or margin boundaries.

### `text`

In addition to common fields and box fields:

| Field | Required / Default | Type and meaning |
| --- | --- | --- |
| `value` | Required | String (may be empty); text and optional placeholders. Use `\n` for line breaks in JSON. |
| `fontSizePt` | Required | Number > 0; font size in pt. |
| `fontFamily` | Required | Non-empty CSS font family string, e.g. `Arial, Helvetica, sans-serif`. Font must be available in the browser. |
| `fontWeight` | `"normal"` | `normal` or `bold`. |
| `fontStyle` | `"normal"` | `normal` or `italic`. |
| `underline` | `false` | Boolean; underlines the text. |
| `textTransform` | `"none"` | `none`, `uppercase`, or `lowercase`; applied to resolved text before wrapping and measurement. |
| `letterSpacingMm` | `0` | Number from 0 to 5 mm; character spacing included in wrapping and shrinking measurements. |
| `align` | Required | `left`, `center`, or `right`; horizontal alignment. |
| `verticalAlign` | `"top"` | `top`, `middle`, or `bottom`; vertical alignment. |
| `lineHeight` | `1.2` | Number ≥ 0.8; multiplier relative to font size. |
| `overflow` | Required | `clip`, `wrap`, `shrink`, or `warn`; see below. |
| `textColor` | Required | `black` or `white`; text color including underline. White is unprinted on thermal stock. |
| `background` | Required | `none` (shown as “Transparent”), `white`, or `black`; text box background. White covers underlying layers; `none` lets them show through. |
| `paddingMm` | `0.5` | Number ≥ 0; expands only the background rectangle when `background` is `black` or `white`, not the text box. |

The legacy text field `inverted` is no longer supported and is rejected on
import. White-on-white and black-on-black combinations are permitted.

- `clip`: no automatic wrapping; content is clipped at the box edge.
- `wrap`: automatic wrapping with long words split across lines; excess lines are
  clipped.
- `shrink`: wraps and reduces font size in 0.5 pt steps down to 4 pt (or the
  original size if already below 4 pt). Shows a warning if it still does not fit.
- `warn`: automatic wrapping; shows a warning on overflow while still clipping
  rendering to the box.

### `rect`

In addition to common fields and box fields:

| Field | Required / Default | Type and meaning |
| --- | --- | --- |
| `cornerRadiusMm` | `0` | Number ≥ 0; rectangle corner radius. Clamped to half the shorter side when rendering. |
| `strokeWidthMm` | Required | Number ≥ 0; border width. `0` means no border. |
| `strokeAlign` | Required | `center`, `inside`, or `outside`; border position relative to the box edge. |
| `strokeColor` | Required | `black` or `white`; outline color (independent of `fill`). |
| `fill` | Required | `none` (shown as “Transparent”), `white`, or `black`; interior background. |
| `lineStyle` | `"solid"` | `solid`, `dashed`, or `dotted`; border stroke pattern. |

### `line`

Lines do **not** use box fields; they use two endpoints:

| Field | Required / Default | Type and meaning |
| --- | --- | --- |
| `x1`, `y1` | Required | Finite numbers; start point in mm. |
| `x2`, `y2` | Required | Finite numbers; end point in mm. |
| `strokeWidthMm` | Required | Number > 0; stroke width in mm. |
| `strokeColor` | Required | `black` or `white`; line color. |
| `lineStyle` | `"solid"` | `solid`, `dashed`, or `dotted`; fixed pixel dash pattern. |

### `ellipse`

Ellipses use box fields and form a circle when width equals height:

| Field | Required / Default | Type and meaning |
| --- | --- | --- |
| `strokeWidthMm` | `0.35` | Number ≥ 0; outline width. `0` hides the outline. |
| `strokeAlign` | `"inside"` | `center`, `inside`, or `outside`; outline position relative to the box edge. |
| `strokeColor` | Required | `black` or `white`; outline color (independent of `fill`). |
| `fill` | Required | `none` (shown as “Transparent”), `white`, or `black`; interior background. |
| `lineStyle` | `"solid"` | `solid`, `dashed`, or `dotted`; outline stroke pattern. |

### `qr`

In addition to common fields and box fields:

| Field | Required / Default | Type and meaning |
| --- | --- | --- |
| `value` | Required | String (may be empty); content or placeholders. Empty content renders no code. |
| `errorCorrection` | `"M"` | `L`, `M`, `Q`, or `H`; QR error correction level. |
| `quietZoneModules` | `2` | Integer ≥ 0; white quiet zone around the code, in modules. |

QR codes are centered as a square inside the box and encoded as UTF-8 bytes.
Longer content or higher error correction typically requires more space.

### `barcode`

In addition to common fields and box fields:

| Field | Required / Default | Type and meaning |
| --- | --- | --- |
| `value` | Required | String (may be empty); content or placeholders. Empty content renders no code. |
| `symbology` | Required | Only `code128`. |
| `quietZoneModules` | `10` | Integer ≥ 0; white quiet zone on left and right, in modules. |
| `showText` | `true` | Boolean; renders readable text beneath the bars, consuming part of the box height. |

Code 128 supports ASCII characters only (no umlauts or other non-ASCII Unicode
characters). Pass numbers with leading zeros as JSON strings.

Valid JSON values for QR codes and barcodes can still be unencodable or too
dense for the box size and DPI. Modules must be at least one target pixel wide;
the app warns when codes are too small or unencodable. Always verify scanability
with the physical printer and a scanner.

### `svg`

In addition to common fields and box fields:

| Field | Required / Default | Type and meaning |
| --- | --- | --- |
| `svgData` | Required | Non-empty string with safe vector SVG (re-sanitized on import and load). |
| `mode` | `"threshold"` | Only `"threshold"` (1-bit threshold rasterization). |
| `threshold` | `128` | Integer 1–254; brightness cutoff for black-and-white conversion. |
| `background` | Required | `none` (shown as “Transparent”), `white`, or `black`; element box background drawn separately beneath the graphic. New elements default to `"white"`. |
| `invert` | `false` | Boolean; swaps opaque black and white graphic pixels only. Transparent pixels and `background` stay unchanged. |

Rasterization rules:

- The SVG is rendered onto a **transparent** canvas before thresholding.
- Deterministic 1-bit alpha cutoff: alpha `< 128` becomes transparent; alpha `>= 128` becomes opaque black or white (semi-transparent edges are approximated at this cutoff).
- Explicit white regions inside the SVG remain opaque white and cover layers beneath them even when `background` is `"none"`.
- If rasterization fails, PNG export and printing abort with an error message instead of outputting an incomplete image.

Security and format limits for `svgData`:

- Allowed elements: `svg`, `g`, `path`, `rect`, `circle`, `ellipse`, `line`, `polyline`, `polygon`, `defs`, `clipPath`, and `use` (local `#id` references only, no cycles).
- Rejected: `<script>`, `<foreignObject>`, `<iframe>`, `<object>`, `<embed>`, `<style>`, `<text>`/`<tspan>` (convert text to paths first), `<image>`, `<filter>`/`<fe*>`, animations, `<a>`, `on*` attributes, inline `style`, `DOCTYPE`/`ENTITY`, `xml-stylesheet`, and external URLs (`http:`, `https:`, `data:`, `javascript:`, `vbscript:`).
- Allowed `transform` functions: `translate`, `scale`, and `rotate` only.
- Limits: max. 2 MB file size, max. 100,000 characters, valid `viewBox` (or numeric `width`/`height`) up to 5,000 units per axis, max. 1,500 elements.
- The shared 1-bit raster used for preview, simulation, PNG export, and printing is capped at 600 px on its longest edge.

## Record Format and Placeholders

### Example

Save as `data.json` and import under **Batch**:

```json
[
  { "titel": "Schraube M4", "nr": "00123456" },
  { "titel": "Mutter M4", "nr": "00123457" }
]
```

Every array item must be an object; `[]` is allowed. Other items such as
strings, numbers, `null`, or arrays are rejected. Each item represents one
record; extra fields are allowed.

Inside `value` of `text`, `qr`, and `barcode` elements, `{{fieldname}}` is
replaced by the matching own property of the active record. Names are exact and
case-sensitive; whitespace immediately inside the braces is ignored:
`{{ titel }}` resolves `titel`. Multiple placeholders and static text can be
combined, e.g. `"Item: {{titel}} ({{nr}})"`. Keys containing dots are treated
as literal names, not nested paths.

- Missing keys and `null` become empty strings and are reported as missing.
- Strings stay unchanged; numbers and booleans convert to strings (`0` → `0`,
  `false` → `false`). Empty strings are not considered missing.
- Objects and arrays are permitted but serialized as JSON text rather than
  traversed. Use flat records with string values for predictable results.
- Placeholders are expanded once only; placeholder syntax inside a record value
  is not re-evaluated. Do not use empty placeholders like `{{}}`.

### System Placeholders for Batch Runs

These six names are reserved and populated automatically during batch runs; any
record field with the same name is ignored. Numbering runs across all output
labels in print order, with extra copies counted separately.

| Placeholder | Meaning | Example |
| --- | --- | --- |
| `{{_nr}}` | Sequential number starting at 1, unpadded. | `1`, `2`, `3` |
| `{{_nr04}}` | Sequential number left-padded with zeros to at least 4 digits. | `0001`, `0002` |
| `{{_gesamt}}` | Total number of output labels including copies. | `2` |
| `{{_datum}}` | Batch run date formatted as `DD.MM.YYYY`. | `07.01.2027` |
| `{{_monat}}` | Month and year formatted as `MM/YYYY`. | `01/2027` |
| `{{_jahr}}` | Year formatted as `YYYY`. | `2027` |

For example, `Label {{_nr04}} of {{_gesamt}}` renders as `Label 0001 of 2` and
`Label 0002 of 2` for two batch records.

## Pre-Import Checklist

1. Choose the right root shape: template object or record array.
2. Follow all required fields and types from the tables; keep IDs unique.
3. Match record keys to placeholders and ensure valid content for codes. Store
   leading zeros as strings.
4. Keep elements within the printable area; verify stacking order and overlaps.
5. Import and check every record in preview and simulation. Scan a test print
   for QR codes and barcodes.
