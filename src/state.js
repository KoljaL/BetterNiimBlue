/** Central state, element operations, undo/redo history and LocalStorage persistence. */
import { createDefaultTemplate, createId, validateTemplate } from './model/schema.js';
import { roundMm } from './model/units.js';
import { DEFAULT_CALIBRATION } from './render/printCanvas.js';

export const HISTORY_LIMIT = 50;
const TEMPLATE_KEY = 'bnb.template';
const RECORDS_KEY = 'bnb.records';
const SETTINGS_KEY = 'bnb.settings';
const BT_DEVICE_KEY = 'bnb.btDevice';

export const DEFAULT_SETTINGS = {
  gridMm: 0.5,
  smartGuides: true,
  preset: '50x30',
  btAutoConnect: false,
  tooltipsEnabled: true,
  tooltipDelayMs: 500,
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
  if (typeof stored.preset === 'string') result.preset = stored.preset;
  if (typeof stored.btAutoConnect === 'boolean') result.btAutoConnect = stored.btAutoConnect;
  if (typeof stored.gridMm === 'number' && Number.isFinite(stored.gridMm)) result.gridMm = stored.gridMm;
  return result;
}

// ---- element geometry ------------------------------------------------------

export function getBounds(el) {
  if (el.type === 'line') {
    return { x: Math.min(el.x1, el.x2), y: Math.min(el.y1, el.y2), w: Math.abs(el.x2 - el.x1), h: Math.abs(el.y2 - el.y1) };
  }
  return { x: el.x, y: el.y, w: el.w, h: el.h };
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
    el.x1 = roundMm(el.x1 + dx);
    el.x2 = roundMm(el.x2 + dx);
    el.y1 = roundMm(el.y1 + dy);
    el.y2 = roundMm(el.y2 + dy);
  } else {
    el.x = roundMm(el.x + dx);
    el.y = roundMm(el.y + dy);
  }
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

export function duplicateElements(template, ids, offsetMm = 1) {
  const taken = new Set(template.elements.map((e) => e.id));
  const groupMap = new Map();
  const copies = template.elements.filter((e) => ids.includes(e.id)).map((e) => {
    const copy = structuredClone(e);
    copy.id = createId(e.type, taken);
    taken.add(copy.id);
    copy.locked = false;
    if (copy.groupId) {
      if (!groupMap.has(copy.groupId)) groupMap.set(copy.groupId, createId('grp'));
      copy.groupId = groupMap.get(copy.groupId);
    }
    translateElement(copy, offsetMm, offsetMm);
    return copy;
  });
  template.elements.push(...copies);
  return copies.map((c) => c.id);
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

  const storedRecords = readJson(storage, RECORDS_KEY);
  const records = Array.isArray(storedRecords) ? storedRecords : structuredClone(SAMPLE_RECORDS);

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
  const persist = () => {
    if (!writeJson(storage, TEMPLATE_KEY, state.template)) storageWarning = true;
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
    replaceTemplate(next) {
      pushHistory(state.template);
      coalesceKey = null;
      state.selectedIds = [];
      apply(structuredClone(next));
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
