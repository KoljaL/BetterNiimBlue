/** Shared 1-bit SVG rasterizer and cache for preview, simulation, PNG export and print. */
import { mmToPx } from '../model/units.js';
import { SVG_RASTER_MAX_PX } from './svgImport.js';
import { t } from '../i18n/index.js';

const rasterCache = new Map();
const errorCache = new Map();
const pendingLoads = new Map();
const readyListeners = new Set();

export function onSvgRasterReady(listener) {
  readyListeners.add(listener);
  return () => readyListeners.delete(listener);
}

function notifyReady() {
  for (const listener of readyListeners) listener();
}

/** Computes target print pixel box capped at SVG_RASTER_MAX_PX on the longest edge. */
export function svgRasterSize(widthMm, heightMm, dpi, maxPx = SVG_RASTER_MAX_PX) {
  const rawW = Math.max(1, mmToPx(widthMm, dpi));
  const rawH = Math.max(1, mmToPx(heightMm, dpi));
  const longest = Math.max(rawW, rawH);
  if (longest <= maxPx) return { width: rawW, height: rawH };
  const scale = maxPx / longest;
  return {
    width: Math.max(1, Math.round(rawW * scale)),
    height: Math.max(1, Math.round(rawH * scale)),
  };
}

/**
 * Converts RGBA pixel data into crisp 1-bit black/white using threshold and optional
 * black/white swap. Alpha < 128 becomes fully transparent; alpha >= 128 becomes opaque.
 * Swapping only exchanges opaque black and white pixels; transparency is preserved.
 */
export function binarizeSvgPixels(data, threshold = 128, invert = false) {
  const limit = threshold * 1000;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) {
      data[i] = 0;
      data[i + 1] = 0;
      data[i + 2] = 0;
      data[i + 3] = 0;
      continue;
    }
    let v = 299 * data[i] + 587 * data[i + 1] + 114 * data[i + 2] < limit ? 0 : 255;
    if (invert) v = v === 0 ? 255 : 0;
    data[i] = v;
    data[i + 1] = v;
    data[i + 2] = v;
    data[i + 3] = 255;
  }
  return data;
}

export function svgRasterCacheKey({ svgData, width, height, threshold = 128, invert = false }) {
  return `${width}x${height}:${threshold}:${invert ? 1 : 0}:${svgData}`;
}

export function clearSvgRasterCache() {
  rasterCache.clear();
  errorCache.clear();
  pendingLoads.clear();
}

export function getSvgRasterError(spec) {
  const key = svgRasterCacheKey({
    svgData: spec.svgData,
    width: spec.width,
    height: spec.height,
    threshold: spec.threshold ?? 128,
    invert: Boolean(spec.invert),
  });
  return errorCache.get(key) ?? null;
}

function defaultRasterize(svgData, width, height, threshold, invert) {
  if (typeof document === 'undefined' || typeof Image === 'undefined' || typeof Blob === 'undefined' || !URL?.createObjectURL) {
    return Promise.resolve(null);
  }
  const blob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        // Keep canvas transparent so SVG transparency is preserved during binarization.
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        const image = ctx.getImageData(0, 0, width, height);
        binarizeSvgPixels(image.data, threshold, invert);
        ctx.putImageData(image, 0, 0);
        const dataUrl = typeof canvas.toDataURL === 'function' ? canvas.toDataURL('image/png') : null;
        resolve({ canvas, dataUrl, width, height });
      } catch (err) {
        reject(err instanceof Error ? err : new Error(String(err)));
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(t('errors.svgRaster.loadFailed')));
    };
    img.src = url;
  });
}

function formatRasterError(err) {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === 'string' && err) return err;
  return t('errors.svgRaster.loadFailed');
}

/**
 * Returns the cached 1-bit raster entry if ready, or null while scheduling a load.
 * Does not retry failed entries automatically during preview renders.
 */
export function getCachedSvgRaster(spec, rasterizer = defaultRasterize) {
  const width = spec.width;
  const height = spec.height;
  const threshold = spec.threshold ?? 128;
  const invert = Boolean(spec.invert);
  const key = svgRasterCacheKey({ svgData: spec.svgData, width, height, threshold, invert });
  if (rasterCache.has(key)) return rasterCache.get(key);
  if (errorCache.has(key)) return null;
  if (!pendingLoads.has(key)) {
    const promise = Promise.resolve()
      .then(() => rasterizer(spec.svgData, width, height, threshold, invert))
      .then((entry) => {
        pendingLoads.delete(key);
        if (entry) {
          errorCache.delete(key);
          rasterCache.set(key, entry);
          notifyReady();
          return entry;
        }
        errorCache.set(key, t('errors.svgRaster.loadFailed'));
        notifyReady();
        return null;
      })
      .catch((err) => {
        pendingLoads.delete(key);
        errorCache.set(key, formatRasterError(err));
        notifyReady();
        return null;
      });
    pendingLoads.set(key, promise);
  }
  return null;
}

/** Ensures a single SVG raster entry is loaded and cached. Retries previously failed entries when requested. */
export async function ensureSvgRaster(spec, rasterizer = defaultRasterize, { retry = false } = {}) {
  const normalized = {
    svgData: spec.svgData,
    width: spec.width,
    height: spec.height,
    threshold: spec.threshold ?? 128,
    invert: Boolean(spec.invert),
  };
  const key = svgRasterCacheKey(normalized);
  if (rasterCache.has(key)) return rasterCache.get(key);
  if (retry) errorCache.delete(key);
  if (errorCache.has(key)) return null;
  if (!pendingLoads.has(key)) getCachedSvgRaster(normalized, rasterizer);
  return pendingLoads.get(key) ?? null;
}

/**
 * Preloads all SVG element rasters for a captured template snapshot before printing or PNG export.
 * Throws an Error with element context if any SVG raster fails to load.
 */
export async function ensureTemplateSvgRasters(template, rasterizer = defaultRasterize) {
  const dpi = template?.label?.dpi ?? 203;
  const svgElements = (template?.elements ?? []).filter((el) => el.type === 'svg' && el.svgData);
  const failures = [];
  await Promise.all(svgElements.map(async (el) => {
    const { width, height } = svgRasterSize(el.w, el.h, dpi);
    const spec = {
      svgData: el.svgData,
      width,
      height,
      threshold: el.threshold ?? 128,
      invert: Boolean(el.invert),
    };
    const entry = await ensureSvgRaster(spec, rasterizer, { retry: true });
    if (!entry) {
      const label = (el.name && el.name.trim()) ? el.name.trim() : el.id;
      const reason = getSvgRasterError(spec) ?? t('errors.svgRaster.loadFailed');
      failures.push(`${label}: ${reason}`);
    }
  }));
  if (failures.length) {
    throw new Error(t('errors.svgRaster.templateFailed', { details: failures.join('; ') }));
  }
}

/** Safe data URL fallback for the brief moment before a 1-bit raster finishes decoding. */
export function svgDataUrl(svgData) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgData)}`;
}
