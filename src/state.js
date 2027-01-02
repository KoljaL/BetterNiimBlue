/** Central state, element operations, undo/redo history and LocalStorage persistence. */
import { createDefaultTemplate, createId, validateTemplate } from './model/schema.js';
import { elementBoxFromBounds, elementEndpoints, getElementBounds, rotatePoint } from './model/geometry.js';
import { roundMm } from './model/units.js';
import { DEFAULT_CALIBRATION } from './render/printCanvas.js';
import { t } from './i18n/index.js';

export const HISTORY_LIMIT = 50;
const TEMPLATE_KEY = 'bnb.template';
const RECORDS_KEY = 'bnb.records';
export const SETTINGS_KEY = 'bnb.settings';
const BT_DEVICE_KEY = 'bnb.btDevice';

export const DEFAULT_SETTINGS = {
  gridMm: 0.5,
  smartGuides: true,
  showRulers: true,
  preset: '50x30',
  btAutoConnect: false,
  tooltipsEnabled: true,
  tooltipDelayMs: 500,
  language: null,
};
export const SAMPLE_RECORDS = [{ titel: 'M3 × 12 Zylinderschraube', nr: 'A-01' }];

export function normalizeSettings(stored) {
  const result = { ...DEFAULT_SETTINGS };
  if (!stored || typeof stored !== 'object') return result;
  if (typeof stored.tooltipsEnabled === 'boolean') result.tooltipsEnabled = stored.tooltipsEnabled;
  if (Number.isInteger(stored.tooltipDelayMs) && stored.tooltipDelayMs >= 0 && stored.tooltipDelayMs <= 2000) {
    result.tooltipDelayMs = stored.tooltipDelayMs;
  }
  if (typeof stored.smartGuides === 'boolean') result.smartGuides = stored.smartGuides;
  if (typeof stored.showRulers === 'boolean') result.showRulers = stored.showRulers;
  if (typeof stored.preset === 'string') result.preset = stored.preset;
  if (typeof stored.btAutoConnect === 'boolean') result.btAutoConnect = stored.btAutoConnect;
  if (typeof stored.gridMm === 'number' && Number.isFinite(stored.gridMm)) result.gridMm = stored.gridMm;
  if (stored.language === 'en' || stored.language === 'de' || stored.language === null) {
    result.language = stored.language;
  }
  return result;
}

// ---- element geometry ------------------------------------------------------

export function getBounds(el) {
  return getElementBounds(el);
}

export function unionBounds(elements) {
  const boxes = elements.map(getBounds);
  const x = Math.min(...boxes.map((b) => b.x));
  const y = Math.min(...boxes.map((b) => b.y));
  return {
    x,
    y,
    w: Math.max(...boxes.map((b) => b.x + b.w)) - x,
    h: Math.max(...boxes.map((b) => b.y + b.h)) - y,
  };
}

export function translateElement(el, dx, dy) {
  if (el.type === 'line') {
    if (dx !== 0) {
      el.x1 = roundMm(el.x1 + dx);
      el.x2 = roundMm(el.x2 + dx);
    }
    if (dy !== 0) {
      el.y1 = roundMm(el.y1 + dy);
      el.y2 = roundMm(el.y2 + dy);
    }
  } else {
    if (dx !== 0) el.x = roundMm(el.x + dx);
    if (dy !== 0) el.y = roundMm(el.y + dy);
  }
}

export function elementsIntersectingBounds(template, bounds) {
  const x1 = Math.min(bounds.x, bounds.x + bounds.w);
  const y1 = Math.min(bounds.y, bounds.y + bounds.h);
  const x2 = Math.max(bounds.x, bounds.x + bounds.w);
  const y2 = Math.max(bounds.y, bounds.y + bounds.h);
  return template.elements.filter((el) => {
    const box = getBounds(el);
    return box.x <= x2 && box.x + box.w >= x1 && box.y <= y2 && box.y + box.h >= y1;
  }).map((el) => el.id);
}

export function fitElementsToMargins(template, ids, axis) {
  if (axis !== 'x' && axis !== 'y') throw new RangeError(t('errors.state.invalidFitAxis', { axis }));
  const { widthMm, heightMm, marginsMm } = template.label;
  const left = marginsMm.left;
  const top = marginsMm.top;
  const right = Math.max(left + 1, widthMm - marginsMm.right);
  const bottom = Math.max(top + 1, heightMm - marginsMm.bottom);
  const movable = new Set(movableIds(template, ids));
  const elements = template.elements.filter((el) => movable.has(el.id));
  for (const el of elements) {
    if (el.type === 'line') {
      const [p1, p2] = elementEndpoints(el);
      const next1 = { ...p1 };
      const next2 = { ...p2 };
      if (axis === 'x') {
        if (p1.x <= p2.x) {
          next1.x = left;
          next2.x = right;
        } else {
          next1.x = right;
          next2.x = left;
        }
      } else if (p1.y <= p2.y) {
        next1.y = top;
        next2.y = bottom;
      } else {
        next1.y = bottom;
        next2.y = top;
      }
      const cx = (next1.x + next2.x) / 2;
      const cy = (next1.y + next2.y) / 2;
      const raw1 = rotatePoint(next1.x, next1.y, cx, cy, -(el.rotationDeg ?? 0));
      const raw2 = rotatePoint(next2.x, next2.y, cx, cy, -(el.rotationDeg ?? 0));
      el.x1 = roundMm(raw1.x);
      el.y1 = roundMm(raw1.y);
      el.x2 = roundMm(raw2.x);
      el.y2 = roundMm(raw2.y);
    } else {
      const bounds = getBounds(el);
      if (axis === 'x') {
        bounds.x = left;
        bounds.w = right - left;
      } else {
        bounds.y = top;
        bounds.h = bottom - top;
      }
      Object.assign(el, elementBoxFromBounds(el, bounds));
    }
  }
  return elements.length;
}

export function makeQrSquare(template, ids) {
  const { widthMm, heightMm, marginsMm } = template.label;
  const maxWidth = Math.max(1, widthMm - marginsMm.left - marginsMm.right);
  const maxHeight = Math.max(1, heightMm - marginsMm.top - marginsMm.bottom);
  const movable = new Set(movableIds(template, ids));
  const elements = template.elements.filter((el) => movable.has(el.id) && el.type === 'qr');
  for (const el of elements) {
    const side = roundMm(Math.max(1, Math.min(Math.max(el.w, el.h), maxWidth, maxHeight)));
    const x = Math.max(marginsMm.left, Math.min(el.x + (el.w - side) / 2, widthMm - marginsMm.right - side));
    const y = Math.max(marginsMm.top, Math.min(el.y + (el.h - side) / 2, heightMm - marginsMm.bottom - side));
    el.x = roundMm(x);
    el.y = roundMm(y);
    el.w = side;
    el.h = side;
  }
  return elements.length;
}

const ALIGNMENT_MODES = new Set(['left', 'centerX', 'right', 'top', 'centerY', 'bottom']);
const ALIGNMENT_AXES = new Set(['x', 'y', 'both']);

function requireAlignmentValue(value, allowed, errorKey) {
  if (!allowed.has(value)) throw new RangeError(t(errorKey, { value }));
}

function axisBounds(bounds, axis) {
  return axis === 'x'
    ? { start: bounds.x, end: bounds.x + bounds.w, center: bounds.x + bounds.w / 2 }
    : { start: bounds.y, end: bounds.y + bounds.h, center: bounds.y + bounds.h / 2 };
}

function moveElements(elements, dxFor, dyFor) {
  elements.forEach((el) => translateElement(el, dxFor(el), dyFor(el)));
  return elements.length;
}

/** Aligns movable elements to one another, or a single element to the label. */
export function alignElements(template, ids, mode) {
  requireAlignmentValue(mode, ALIGNMENT_MODES, 'errors.state.invalidAlignmentMode');
  const movable = new Set(movableIds(template, ids));
  const elements = template.elements.filter((el) => movable.has(el.id));
  if (!elements.length) return 0;

  const horizontal = ['left', 'centerX', 'right'].includes(mode);
  const axis = horizontal ? 'x' : 'y';
  const bounds = elements.map(getBounds);
  const label = template.label;
  let target;

  if (elements.length === 1) {
    const margin = label.marginsMm;
    if (mode === 'left') target = margin.left;
    else if (mode === 'right') target = label.widthMm - margin.right;
    else if (mode === 'top') target = margin.top;
    else if (mode === 'bottom') target = label.heightMm - margin.bottom;
    else target = (axis === 'x' ? label.widthMm : label.heightMm) / 2;
  } else {
    const box = unionBounds(elements);
    const b = axisBounds(box, axis);
    if (mode === 'left' || mode === 'top') target = b.start;
    else if (mode === 'right' || mode === 'bottom') target = b.end;
    else target = b.center;
  }

  const deltaFor = (el) => {
    const value = axisBounds(getBounds(el), axis);
    if (mode === 'left' || mode === 'top') return target - value.start;
    if (mode === 'right' || mode === 'bottom') return target - value.end;
    return target - value.center;
  };
  return moveElements(elements,
    (el) => horizontal ? deltaFor(el) : 0,
    (el) => horizontal ? 0 : deltaFor(el));
}

/** Centers the selected movable bounding box on the label along the requested axis. */
export function centerOnLabel(template, ids, axis) {
  requireAlignmentValue(axis, ALIGNMENT_AXES, 'errors.state.invalidAxis');
  const movable = new Set(movableIds(template, ids));
  const elements = template.elements.filter((el) => movable.has(el.id));
  if (!elements.length) return 0;
  const box = unionBounds(elements);
  const dx = axis !== 'y' ? template.label.widthMm / 2 - (box.x + box.w / 2) : 0;
  const dy = axis !== 'x' ? template.label.heightMm / 2 - (box.y + box.h / 2) : 0;
  return moveElements(elements, () => dx, () => dy);
}

/** Distributes element centers evenly between the outer movable elements. */
export function distributeElements(template, ids, axis) {
  if (axis !== 'x' && axis !== 'y') throw new RangeError(t('errors.state.invalidAxis', { value: axis }));
  const movable = new Set(movableIds(template, ids));
  const elements = template.elements.filter((el) => movable.has(el.id));
  if (elements.length < 3) return 0;

  const ordered = elements
    .map((el) => ({ el, center: axisBounds(getBounds(el), axis).center }))
    .sort((a, b) => a.center - b.center || template.elements.indexOf(a.el) - template.elements.indexOf(b.el));
  const first = ordered[0].center;
  const last = ordered.at(-1).center;
  const gap = (last - first) / (ordered.length - 1);
  const positions = new Map(ordered.map(({ el }, index) => [el.id, first + gap * index]));

  return moveElements(elements,
    (el) => axis === 'x' ? positions.get(el.id) - axisBounds(getBounds(el), 'x').center : 0,
    (el) => axis === 'y' ? positions.get(el.id) - axisBounds(getBounds(el), 'y').center : 0);
}

// ---- selection & grouping ---------------------------------------------------

/** Adds all members of any selected group. */
export function expandGroups(template, ids) {
  const selected = new Set(ids);
  const groups = new Set(template.elements.filter((e) => selected.has(e.id) && e.groupId).map((e) => e.groupId));
  return template.elements.filter((e) => selected.has(e.id) || (e.groupId && groups.has(e.groupId))).map((e) => e.id);
}

/**
 * Elements that a drag or nudge of `ids` may move. Locked elements stay put; a group
 * with a locked member does not move at all so that it cannot be torn apart.
 */
export function movableIds(template, ids) {
  const byId = new Map(template.elements.map((e) => [e.id, e]));
  const selected = ids.map((id) => byId.get(id)).filter(Boolean);
  const lockedGroups = new Set(
    template.elements.filter((e) => e.locked && e.groupId).map((e) => e.groupId),
  );
  return selected.filter((e) => {
    if (e.locked) return false;
    const groupSelected = e.groupId && template.elements.filter((o) => o.groupId === e.groupId).every((o) => ids.includes(o.id));
    return !(groupSelected && lockedGroups.has(e.groupId));
  }).map((e) => e.id);
}

export function nudge(template, ids, dx, dy) {
  const movable = new Set(movableIds(template, ids));
  template.elements.filter((e) => movable.has(e.id)).forEach((e) => translateElement(e, dx, dy));
  return movable.size;
}

export function copyElements(template, ids) {
  const selected = new Set(ids);
  return structuredClone(template.elements.filter((e) => selected.has(e.id)));
}

export function pasteElements(template, sourceElements, offsetMm = 2) {
  const taken = new Set(template.elements.map((e) => e.id));
  const groupMap = new Map();
  const takenGroups = new Set(template.elements.map((e) => e.groupId).filter(Boolean));
  const copies = sourceElements.map((e) => {
    const copy = structuredClone(e);
    copy.id = createId(e.type, taken);
    taken.add(copy.id);
    copy.locked = false;
    if (copy.groupId) {
      if (!groupMap.has(copy.groupId)) {
        const groupId = createId('grp', takenGroups);
        takenGroups.add(groupId);
        groupMap.set(copy.groupId, groupId);
      }
      copy.groupId = groupMap.get(copy.groupId);
    }
    translateElement(copy, offsetMm, offsetMm);
    return copy;
  });
  template.elements.push(...copies);
  return copies.map((c) => c.id);
}

export function duplicateElements(template, ids, offsetMm = 1) {
  return pasteElements(template, template.elements.filter((e) => ids.includes(e.id)), offsetMm);
}

export function deleteElements(template, ids) {
  template.elements = template.elements.filter((e) => !ids.includes(e.id));
}

export function groupElements(template, ids) {
  if (ids.length < 2) return null;
  const groupId = createId('grp', new Set(template.elements.map((e) => e.groupId)));
  template.elements.filter((e) => ids.includes(e.id)).forEach((e) => { e.groupId = groupId; });
  return groupId;
}

export function ungroupElements(template, ids) {
  template.elements.filter((e) => ids.includes(e.id)).forEach((e) => { e.groupId = null; });
}

/** Moves the selected elements one step (or to the end) in drawing order. */
export function reorderElements(template, ids, direction, toEnd = false) {
  const list = template.elements;
  const picked = new Set(ids);
  if (toEnd) {
    const sel = list.filter((e) => picked.has(e.id));
    const rest = list.filter((e) => !picked.has(e.id));
    template.elements = direction > 0 ? [...rest, ...sel] : [...sel, ...rest];
    return;
  }
  const order = direction > 0 ? [...list.keys()].reverse() : [...list.keys()];
  for (const i of order) {
    const j = i + direction;
    if (picked.has(list[i].id) && j >= 0 && j < list.length && !picked.has(list[j].id)) {
      [list[i], list[j]] = [list[j], list[i]];
    }
  }
}

// ---- persistence -------------------------------------------------------------

function readJson(storage, key) {
  try {
    const raw = storage?.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeJson(storage, key, value) {
  try {
    storage?.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function calibrationKey(model, label) {
  return `bnb.cal.${model || 'default'}.${label.widthMm}x${label.heightMm}`;
}

export function loadCalibration(storage, model, label) {
  const stored = readJson(storage, calibrationKey(model, label));
  const result = { ...DEFAULT_CALIBRATION };
  for (const key of Object.keys(result)) {
    if (Number.isFinite(stored?.[key])) result[key] = stored[key];
  }
  return result;
}

export function saveCalibration(storage, model, label, calibration) {
  return writeJson(storage, calibrationKey(model, label), calibration);
}

export function loadBluetoothDevice(storage) {
  const stored = readJson(storage, BT_DEVICE_KEY);
  if (!stored || typeof stored.id !== 'string' || !stored.id) return null;
  return { id: stored.id, name: typeof stored.name === 'string' ? stored.name : '' };
}

export function saveBluetoothDevice(storage, device) {
  if (!device || typeof device.id !== 'string' || !device.id) return false;
  return writeJson(storage, BT_DEVICE_KEY, { id: device.id, name: device.name ?? '' });
}

export function clearBluetoothDevice(storage) {
  try {
    if (typeof storage?.removeItem === 'function') storage.removeItem(BT_DEVICE_KEY);
    else storage?.setItem?.(BT_DEVICE_KEY, '');
    return true;
  } catch {
    return false;
  }
}

export function exportLocalStorage(storage = globalThis.localStorage) {
  if (!storage || typeof storage.key !== 'function' || typeof storage.getItem !== 'function') {
    throw new Error('LocalStorage is unavailable');
  }
  const keys = [];
  for (let i = 0; i < storage.length; i += 1) {
    const key = storage.key(i);
    if (key !== null) keys.push(key);
  }
  keys.sort();
  const snapshot = {};
  for (const key of keys) {
    snapshot[key] = storage.getItem(key);
  }
  return snapshot;
}

export function clearLocalStorage(storage = globalThis.localStorage) {
  if (!storage) throw new Error('LocalStorage is unavailable');
  if (typeof storage.clear === 'function') {
    storage.clear();
    return;
  }
  if (typeof storage.key === 'function' && typeof storage.removeItem === 'function') {
    const keys = [];
    for (let i = 0; i < storage.length; i += 1) {
      const key = storage.key(i);
      if (key !== null) keys.push(key);
    }
    for (const key of keys) storage.removeItem(key);
    return;
  }
  throw new Error('LocalStorage cannot be cleared');
}

export const USER_TEMPLATES_KEY = 'bnb.userTemplates';
export const RECENT_DRAFTS_KEY = 'bnb.recentDrafts';
export const ACTIVE_DRAFT_KEY = 'bnb.activeDraft';
export const RECENT_DRAFTS_LIMIT = 15;

export function makeUniqueTemplateName(items, baseName) {
  const clean = String(baseName ?? '').trim() || t('gallery.defaultTemplateName');
  const taken = new Set(items.map((entry) => entry.name.toLowerCase()));
  if (!taken.has(clean.toLowerCase())) return clean;
  let counter = 2;
  while (taken.has(`${clean} (${counter})`.toLowerCase())) counter += 1;
  return `${clean} (${counter})`;
}

export function loadUserTemplates(storage) {
  const raw = readJson(storage, USER_TEMPLATES_KEY);
  if (!Array.isArray(raw)) return { items: [], invalidCount: raw === null ? 0 : 1 };
  const items = [];
  let invalidCount = 0;
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object' || typeof entry.name !== 'string' || !entry.name.trim()) {
      invalidCount += 1;
      continue;
    }
    try {
      const template = validateTemplate(entry.template);
      items.push({
        id: typeof entry.id === 'string' && entry.id.trim() ? entry.id : createId('tpl'),
        name: entry.name.trim(),
        savedAt: typeof entry.savedAt === 'string' ? entry.savedAt : '',
        template,
      });
    } catch {
      invalidCount += 1;
    }
  }
  return { items, invalidCount };
}

export function saveUserTemplates(storage, items) {
  return writeJson(storage, USER_TEMPLATES_KEY, items);
}

export function upsertUserTemplate(items, name, template) {
  const cleanName = String(name ?? '').trim();
  if (!cleanName) throw new Error(t('errors.state.emptyTemplateName'));
  // Keep only the validated template (no calibration, records or print history).
  const validated = validateTemplate(structuredClone(template));
  const existingIndex = items.findIndex((entry) => entry.name.toLowerCase() === cleanName.toLowerCase());
  const next = items.map((entry) => structuredClone(entry));
  const record = {
    id: existingIndex >= 0 ? next[existingIndex].id : createId('tpl', new Set(next.map((e) => e.id))),
    name: cleanName,
    savedAt: new Date().toISOString(),
    template: validated,
  };
  if (existingIndex >= 0) next[existingIndex] = record;
  else next.unshift(record);
  return { items: next, entry: record, replaced: existingIndex >= 0 };
}

export function renameUserTemplate(items, id, newName) {
  const cleanName = String(newName ?? '').trim();
  if (!cleanName) throw new Error(t('errors.state.emptyTemplateName'));
  const targetIndex = items.findIndex((entry) => entry.id === id);
  if (targetIndex < 0) throw new Error(t('errors.state.templateNotFound'));
  const collision = items.some((entry) => entry.id !== id && entry.name.toLowerCase() === cleanName.toLowerCase());
  if (collision) throw new Error(t('errors.state.duplicateTemplateName', { name: cleanName }));
  const next = items.map((entry) => structuredClone(entry));
  next[targetIndex].name = cleanName;
  return { items: next, entry: next[targetIndex] };
}

export function deleteUserTemplate(items, id) {
  return items.filter((entry) => entry.id !== id);
}

// ---- recent drafts persistence ----------------------------------------------

function normalizeSource(raw) {
  if (!raw || typeof raw !== 'object') return { kind: 'free' };
  if (raw.kind === 'system' && typeof raw.templateId === 'string' && raw.templateId.trim()) {
    return { kind: 'system', templateId: raw.templateId.trim() };
  }
  if (raw.kind === 'user' && typeof raw.templateId === 'string' && raw.templateId.trim()) {
    return { kind: 'user', templateId: raw.templateId.trim() };
  }
  return { kind: 'free' };
}

export function loadRecentDrafts(storage) {
  const raw = readJson(storage, RECENT_DRAFTS_KEY);
  if (!Array.isArray(raw)) return { items: [], invalidCount: raw === null ? 0 : 1 };
  const items = [];
  let invalidCount = 0;
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object' || typeof entry.id !== 'string' || !entry.id.trim()) {
      invalidCount += 1;
      continue;
    }
    const source = normalizeSource(entry.source);
    const isModified = Boolean(entry.isModified) || source.kind === 'free';
    const base = {
      id: entry.id.trim(),
      name: typeof entry.name === 'string' ? entry.name.trim() : '',
      updatedAt: typeof entry.updatedAt === 'string' ? entry.updatedAt : '',
      source,
      isModified,
    };
    if (isModified) {
      try {
        base.template = validateTemplate(entry.template);
      } catch {
        invalidCount += 1;
        continue;
      }
    }
    items.push(base);
  }
  return { items, invalidCount };
}

export function saveRecentDrafts(storage, items) {
  return writeJson(storage, RECENT_DRAFTS_KEY, items);
}

export function upsertRecentDraft(items, draft, limit = RECENT_DRAFTS_LIMIT) {
  const source = normalizeSource(draft?.source);
  const isModified = Boolean(draft?.isModified) || source.kind === 'free';
  const next = items.map((entry) => structuredClone(entry));
  const takenIds = new Set(next.map((e) => e.id));
  const matchIndex = next.findIndex((entry) => {
    if (draft?.id && entry.id === draft.id) return true;
    if (!isModified && !entry.isModified && source.kind !== 'free'
      && entry.source.kind === source.kind && entry.source.templateId === source.templateId) {
      return true;
    }
    return false;
  });
  const record = {
    id: matchIndex >= 0
      ? next[matchIndex].id
      : (typeof draft?.id === 'string' && draft.id.trim() ? draft.id.trim() : createId('drf', takenIds)),
    name: String(draft?.name ?? '').trim(),
    updatedAt: typeof draft?.updatedAt === 'string' && draft.updatedAt ? draft.updatedAt : new Date().toISOString(),
    source,
    isModified,
  };
  if (isModified) {
    record.template = validateTemplate(structuredClone(draft.template));
  }
  if (matchIndex >= 0) next.splice(matchIndex, 1);
  next.unshift(record);
  const maxItems = Math.max(1, limit);
  const evicted = next.length > maxItems ? next.splice(maxItems) : [];
  return { items: next, entry: record, evicted };
}

export function removeDraftsForTemplate(items, templateId) {
  return items.filter((entry) => !(entry.source?.kind === 'user' && entry.source?.templateId === templateId));
}

export function countModifiedDraftsForTemplate(items, templateId) {
  return items.filter((entry) => (
    entry.source?.kind === 'user' && entry.source?.templateId === templateId && entry.isModified
  )).length;
}

export function renameDraftsForTemplate(items, templateId, newName) {
  const cleanName = String(newName ?? '').trim();
  return items.map((entry) => {
    if (entry.source?.kind === 'user' && entry.source?.templateId === templateId && !entry.isModified) {
      return { ...structuredClone(entry), name: cleanName };
    }
    return structuredClone(entry);
  });
}

export function resolveRecentDraft(entry, userTemplates = [], systemTemplates = [], buildSystemTemplate = null) {
  if (!entry) return null;
  if (!entry.isModified && entry.source?.kind === 'system') {
    const sys = systemTemplates.find((s) => s.id === entry.source.templateId);
    if (!sys || typeof buildSystemTemplate !== 'function') return null;
    return {
      template: validateTemplate(buildSystemTemplate(sys)),
      mode: 'copy',
      name: entry.name || sys.name || sys.id,
      source: { kind: 'system', templateId: sys.id },
      isModified: false,
    };
  }
  if (!entry.isModified && entry.source?.kind === 'user') {
    const usr = userTemplates.find((u) => u.id === entry.source.templateId);
    if (!usr) return null;
    return {
      template: validateTemplate(structuredClone(usr.template)),
      mode: 'copy',
      name: usr.name,
      source: { kind: 'user', templateId: usr.id },
      isModified: false,
    };
  }
  if (!entry.template) return null;
  return {
    template: validateTemplate(structuredClone(entry.template)),
    mode: 'resume',
    name: entry.name,
    source: normalizeSource(entry.source),
    isModified: true,
  };
}

const withRecordOptions = (records) => records.map(() => ({ selected: true, copies: 1 }));

// ---- store -------------------------------------------------------------------

export function createStore({ storage = globalThis.localStorage } = {}) {
  const listeners = new Set();
  const settings = normalizeSettings(readJson(storage, SETTINGS_KEY));

  let template = null;
  let loadError = null;
  const stored = readJson(storage, TEMPLATE_KEY);
  if (stored) {
    try {
      template = validateTemplate(stored);
    } catch (e) {
      loadError = e.message;
    }
  }
  template ??= createDefaultTemplate(settings.preset);
  if (loadError) {
    try {
      if (typeof storage?.removeItem === 'function') {
        storage.removeItem(TEMPLATE_KEY);
        storage.removeItem(ACTIVE_DRAFT_KEY);
      } else {
        storage?.setItem?.(TEMPLATE_KEY, '');
        storage?.setItem?.(ACTIVE_DRAFT_KEY, '');
      }
    } catch {
      // Ignore storage removal errors; in-memory fallback still applies.
    }
  }

  const storedRecords = readJson(storage, RECORDS_KEY);
  const records = Array.isArray(storedRecords) ? storedRecords : structuredClone(SAMPLE_RECORDS);

  const storedMeta = loadError ? null : readJson(storage, ACTIVE_DRAFT_KEY);
  let activeSource = normalizeSource(storedMeta?.source);
  let activeDraftName = typeof storedMeta?.name === 'string' ? storedMeta.name : '';
  let activeDraftId = typeof storedMeta?.draftId === 'string' && storedMeta.draftId.trim() ? storedMeta.draftId.trim() : null;
  let draftSaveStatus = stored && !loadError ? 'saved' : 'idle';
  let draftSavedAt = typeof storedMeta?.savedAt === 'string' ? storedMeta.savedAt : null;
  let lastSavedJson = storedMeta?.dirty ? null : JSON.stringify(template);
  let isDirty = Boolean(storedMeta?.dirty);

  const state = {
    template,
    selectedIds: [],
    records,
    recordOptions: withRecordOptions(records),
    activeRecord: 0,
    settings,
    loadError,
  };

  let undoStack = [];
  let redoStack = [];
  let coalesceKey = null;
  let transaction = null;
  let storageWarning = false;

  const emit = (reason) => listeners.forEach((fn) => fn(reason, state));
  const persistMeta = () => {
    writeJson(storage, ACTIVE_DRAFT_KEY, {
      source: activeSource,
      name: activeDraftName,
      draftId: activeDraftId,
      dirty: isDirty,
      savedAt: draftSavedAt,
    });
  };
  const syncDirty = () => {
    isDirty = lastSavedJson === null ? true : JSON.stringify(state.template) !== lastSavedJson;
  };
  const persist = () => {
    if (writeJson(storage, TEMPLATE_KEY, state.template)) {
      draftSaveStatus = 'saved';
      draftSavedAt = new Date().toISOString();
      persistMeta();
    } else {
      draftSaveStatus = 'error';
      storageWarning = true;
    }
  };
  const cleanSelection = () => {
    const ids = new Set(state.template.elements.map((e) => e.id));
    state.selectedIds = state.selectedIds.filter((id) => ids.has(id));
  };
  const pushHistory = (snapshot) => {
    undoStack.push(snapshot);
    if (undoStack.length > HISTORY_LIMIT) undoStack.shift();
    redoStack = [];
  };
  const apply = (next, reason = 'template') => {
    state.template = next;
    cleanSelection();
    syncDirty();
    persist();
    emit(reason);
  };

  return {
    state,
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    get storageWarning() {
      return storageWarning;
    },
    get draftSaveStatus() {
      return draftSaveStatus;
    },
    get draftSavedAt() {
      return draftSavedAt;
    },
    get isDirtySinceExplicitSave() {
      return isDirty;
    },
    get activeDraftMeta() {
      return {
        source: activeSource,
        name: activeDraftName,
        draftId: activeDraftId,
        isModified: isDirty,
      };
    },
    setActiveDraftMeta({ source, name, draftId } = {}) {
      if (source !== undefined) activeSource = normalizeSource(source);
      if (name !== undefined) activeDraftName = String(name ?? '');
      if (draftId !== undefined) activeDraftId = draftId || null;
      persistMeta();
      emit('draftMeta');
    },
    markExplicitlySaved({ source, name, draftId } = {}) {
      lastSavedJson = JSON.stringify(state.template);
      isDirty = false;
      if (source !== undefined) activeSource = normalizeSource(source);
      if (name !== undefined) activeDraftName = String(name ?? '');
      if (draftId !== undefined) activeDraftId = draftId || null;
      persistMeta();
      emit('draftMeta');
    },

    /**
     * Applies `mutate` to a copy of the template. Consecutive updates with the same
     * `coalesce` key (typing into one field) form a single undo step.
     */
    update(mutate, { coalesce = null } = {}) {
      const next = structuredClone(state.template);
      const result = mutate(next);
      if (JSON.stringify(next) === JSON.stringify(state.template)) return result;
      if (!coalesce || coalesce !== coalesceKey) pushHistory(state.template);
      else redoStack = [];
      coalesceKey = coalesce;
      apply(next);
      return result;
    },
    breakCoalescing() {
      coalesceKey = null;
    },
    replaceTemplate(next, options = {}) {
      pushHistory(state.template);
      coalesceKey = null;
      state.selectedIds = [];
      const cloned = structuredClone(next);
      if (options.source !== undefined) activeSource = normalizeSource(options.source);
      if (options.name !== undefined) activeDraftName = String(options.name ?? '');
      if (options.draftId !== undefined) activeDraftId = options.draftId || null;
      if (options.dirty) {
        lastSavedJson = null;
        isDirty = true;
      } else {
        lastSavedJson = JSON.stringify(cloned);
        isDirty = false;
      }
      state.template = cloned;
      cleanSelection();
      persist();
      emit('template');
    },

    /** Drag & resize: many previews, one history entry. */
    beginTransaction() {
      transaction = state.template;
    },
    preview(mutate) {
      if (!transaction) return;
      const next = structuredClone(transaction);
      mutate(next);
      state.template = next;
      emit('preview');
    },
    endTransaction({ cancel = false } = {}) {
      if (!transaction) return;
      const before = transaction;
      transaction = null;
      coalesceKey = null;
      if (cancel || JSON.stringify(before) === JSON.stringify(state.template)) {
        state.template = before;
        emit('template');
        return;
      }
      pushHistory(before);
      apply(state.template);
    },
    get inTransaction() {
      return transaction !== null;
    },

    undo() {
      if (!undoStack.length || transaction) return false;
      redoStack.push(state.template);
      coalesceKey = null;
      apply(undoStack.pop());
      return true;
    },
    redo() {
      if (!redoStack.length || transaction) return false;
      undoStack.push(state.template);
      coalesceKey = null;
      apply(redoStack.pop());
      return true;
    },
    canUndo: () => undoStack.length > 0,
    canRedo: () => redoStack.length > 0,

    select(ids) {
      coalesceKey = null;
      state.selectedIds = [...new Set(ids)];
      emit('selection');
    },

    setRecords(next) {
      state.records = next;
      state.recordOptions = withRecordOptions(next);
      state.activeRecord = 0;
      if (!writeJson(storage, RECORDS_KEY, next)) storageWarning = true;
      emit('records');
    },
    setRecordOption(index, patch) {
      Object.assign(state.recordOptions[index], patch);
      emit('recordOptions');
    },
    setAllSelected(selected) {
      state.recordOptions.forEach((o) => { o.selected = selected; });
      emit('recordOptions');
    },
    setActiveRecord(index) {
      state.activeRecord = Math.max(0, Math.min(index, state.records.length - 1));
      emit('activeRecord');
    },
    activeData() {
      return state.records[state.activeRecord] ?? null;
    },
    setSettings(patch) {
      const next = normalizeSettings({ ...state.settings, ...patch });
      Object.assign(state.settings, next);
      if (!writeJson(storage, SETTINGS_KEY, state.settings)) storageWarning = true;
      emit('settings');
    },
  };
}
