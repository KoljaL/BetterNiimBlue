/** Shared 1-bit SVG rasterizer and cache for preview, simulation, PNG export and print. */
import { mmToPx } from '../model/units.js';
import { binarizePixels } from './printCanvas.js';
import { SVG_RASTER_MAX_PX } from './svgImport.js';

const rasterCache = new Map();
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
 * Converts RGBA pixel data into crisp 1-bit black/white using threshold and optional invert.
 * Transparent pixels are composited onto white before binarization.
 */
export function binarizeSvgPixels(data, threshold = 128, invert = false) {
  // Composite transparency onto white first.
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3] / 255;
    data[i] = Math.round(data[i] * a + 255 * (1 - a));
    data[i + 1] = Math.round(data[i + 1] * a + 255 * (1 - a));
    data[i + 2] = Math.round(data[i + 2] * a + 255 * (1 - a));
    data[i + 3] = 255;
  }
  binarizePixels(data, threshold);
  if (invert) {
    for (let i = 0; i < data.length; i += 4) {
      const v = data[i] === 0 ? 255 : 0;
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }
  }
  return data;
}

export function svgRasterCacheKey({ svgData, width, height, threshold = 128, invert = false }) {
  return `${width}x${height}:${threshold}:${invert ? 1 : 0}:${svgData}`;
}

export function clearSvgRasterCache() {
  rasterCache.clear();
  pendingLoads.clear();
}

function defaultRasterize(svgData, width, height, threshold, invert) {
  if (typeof document === 'undefined' || typeof Image === 'undefined' || typeof Blob === 'undefined' || !URL?.createObjectURL) {
    return Promise.resolve(null);
  }
  const blob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        const image = ctx.getImageData(0, 0, width, height);
        binarizeSvgPixels(image.data, threshold, invert);
        ctx.putImageData(image, 0, 0);
        const dataUrl = typeof canvas.toDataURL === 'function' ? canvas.toDataURL('image/png') : null;
        resolve({ canvas, dataUrl, width, height });
      } catch {
        resolve(null);
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}

/**
 * Returns the cached 1-bit raster entry if ready, or null while scheduling a load.
 */
export function getCachedSvgRaster(spec, rasterizer = defaultRasterize) {
  const width = spec.width;
  const height = spec.height;
  const threshold = spec.threshold ?? 128;
  const invert = Boolean(spec.invert);
  const key = svgRasterCacheKey({ svgData: spec.svgData, width, height, threshold, invert });
  if (rasterCache.has(key)) return rasterCache.get(key);
  if (!pendingLoads.has(key)) {
    const promise = Promise.resolve(rasterizer(spec.svgData, width, height, threshold, invert))
      .then((entry) => {
        pendingLoads.delete(key);
        if (entry) {
          rasterCache.set(key, entry);
          notifyReady();
        }
        return entry;
      })
      .catch(() => {
        pendingLoads.delete(key);
        return null;
      });
    pendingLoads.set(key, promise);
  }
  return null;
}

/** Ensures a single SVG raster entry is loaded and cached. */
export async function ensureSvgRaster(spec, rasterizer = defaultRasterize) {
  const key = svgRasterCacheKey(spec);
  if (rasterCache.has(key)) return rasterCache.get(key);
  if (!pendingLoads.has(key)) getCachedSvgRaster(spec, rasterizer);
  return pendingLoads.get(key) ?? null;
}

/** Preloads all SVG element rasters for a template before printing or PNG export. */
export async function ensureTemplateSvgRasters(template, rasterizer = defaultRasterize) {
  const dpi = template?.label?.dpi ?? 203;
  const svgElements = (template?.elements ?? []).filter((el) => el.type === 'svg' && el.svgData);
  await Promise.all(svgElements.map((el) => {
    const { width, height } = svgRasterSize(el.w, el.h, dpi);
    return ensureSvgRaster({
      svgData: el.svgData,
      width,
      height,
      threshold: el.threshold ?? 128,
      invert: Boolean(el.invert),
    }, rasterizer);
  }));
}

/** Safe data URL fallback for the brief moment before a 1-bit raster finishes decoding. */
export function svgDataUrl(svgData) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgData)}`;
}
