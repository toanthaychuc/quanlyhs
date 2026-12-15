/**
 * Dịch vụ lưu trữ & phân phối hình TikZ qua Supabase Storage CDN (bucket: tikz-assets)
 * Kết hợp Memory Map + Browser Cache API để học sinh tải lại tức thì (0ms) mà không đánh thức Render.
 */
import supabase from '../lib/supabase';

export const TIKZ_BUCKET = 'tikz-assets';
const BROWSER_CACHE_NAME = 'tikz-cdn-v1';
const SYNTHETIC_CACHE_ORIGIN = 'https://tikz-cdn.local';

// RAM cache: hash -> { format: 'svg' | 'png', value: string }
const inMemoryAssets = new Map();
// In-flight deduplication: hash -> Promise
const inFlightFetches = new Map();
// Manifest of existing objects in bucket: hash -> { ext: 'svg' | 'png', name: string, size: number }
let cdnManifestMap = null;
let manifestPromise = null;

const getSupabaseBaseUrl = () => (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/+$/, '');
const isSupabaseConfigured = () =>
  Boolean(getSupabaseBaseUrl() && import.meta.env.VITE_SUPABASE_ANON_KEY);

export const getTikzCdnPublicUrl = (hash, ext = 'svg') => {
  const base = getSupabaseBaseUrl();
  if (!base || !hash) return '';
  return `${base}/storage/v1/object/public/${TIKZ_BUCKET}/${hash}.${ext}`;
};

/**
 * Chuẩn hóa giá trị SVG/PNG nhận từ backend thành cấu trúc lưu bộ nhớ thống nhất.
 */
export const normalizeRenderAsset = (raw) => {
  if (!raw) return null;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (trimmed.startsWith('data:image/png;base64,')) {
      return { format: 'png', value: trimmed };
    }
    if (trimmed.includes('<svg')) {
      return { format: 'svg', value: trimmed };
    }
    return null;
  }
  if (typeof raw === 'object') {
    if (raw.format === 'png' && raw.dataUrl) {
      return { format: 'png', value: raw.dataUrl };
    }
    if (raw.svg && typeof raw.svg === 'string') {
      return { format: 'svg', value: raw.svg };
    }
  }
  return null;
};

export const getInMemoryTikzAsset = (hash) => inMemoryAssets.get(hash) || null;

export const setInMemoryTikzAsset = (hash, asset) => {
  const normalized = normalizeRenderAsset(asset);
  if (hash && normalized) {
    inMemoryAssets.set(hash, normalized);
  }
  return normalized;
};

async function readFromBrowserCache(hash) {
  if (!hash || typeof caches === 'undefined') return null;
  try {
    const cache = await caches.open(BROWSER_CACHE_NAME);
    const cachedRes = await cache.match(`${SYNTHETIC_CACHE_ORIGIN}/${hash}`);
    if (!cachedRes) return null;
    const cType = cachedRes.headers.get('content-type') || '';
    if (cType.includes('image/png')) {
      const dataUrl = await blobToDataUrl(await cachedRes.blob());
      return setInMemoryTikzAsset(hash, { format: 'png', dataUrl });
    }
    const svg = await cachedRes.text();
    if (svg && svg.includes('<svg')) {
      return setInMemoryTikzAsset(hash, { format: 'svg', svg });
    }
  } catch {}
  return null;
}

async function writeToBrowserCache(hash, asset) {
  if (!hash || !asset || typeof caches === 'undefined') return;
  try {
    const cache = await caches.open(BROWSER_CACHE_NAME);
    const keyUrl = `${SYNTHETIC_CACHE_ORIGIN}/${hash}`;
    if (asset.format === 'png' && asset.value.startsWith('data:image/png;base64,')) {
      const bytes = base64ToUint8Array(asset.value.split(',')[1]);
      await cache.put(
        keyUrl,
        new Response(bytes, { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=31536000' } })
      );
    } else if (asset.format === 'svg' && asset.value.includes('<svg')) {
      await cache.put(
        keyUrl,
        new Response(asset.value, { headers: { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'public, max-age=31536000' } })
      );
    }
  } catch {}
}

function base64ToUint8Array(base64) {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

function parseTikzFilename(name = '') {
  const m = String(name).match(/^(tikz_[a-f0-9]+)\.(svg|png)$/i);
  if (!m) return null;
  return { hash: m[1], ext: m[2].toLowerCase() };
}

/**
 * Tải danh sách toàn bộ file đang có trong bucket `tikz-assets` (dùng 1 request nhẹ để chống trùng & tránh 404).
 */
export async function refreshCdnTikzManifest(force = false) {
  if (!isSupabaseConfigured()) return new Map();
  if (!force && cdnManifestMap) return cdnManifestMap;
  if (!force && manifestPromise) return manifestPromise;

  manifestPromise = (async () => {
    const map = new Map();
    try {
      let offset = 0;
      const limit = 1000;
      while (true) {
        const { data, error } = await supabase.storage
          .from(TIKZ_BUCKET)
          .list('', { limit, offset, sortBy: { column: 'name', order: 'asc' } });
        if (error) {
          if (/not found/i.test(error.message || '')) {
            return new Map();
          }
          throw error;
        }
        if (!Array.isArray(data) || data.length === 0) break;
        for (const item of data) {
          const parsed = parseTikzFilename(item.name);
          if (parsed) {
            map.set(parsed.hash, {
              ext: parsed.ext,
              name: item.name,
              size: item.metadata?.size || 0,
            });
          }
        }
        if (data.length < limit) break;
        offset += limit;
      }
      cdnManifestMap = map;
      return map;
    } catch (err) {
      console.warn('[tikzAssetService] refreshCdnTikzManifest error:', err.message);
      return cdnManifestMap || new Map();
    } finally {
      manifestPromise = null;
    }
  })();

  return manifestPromise;
}

export async function getTikzCdnStats() {
  const map = await refreshCdnTikzManifest(true);
  let totalBytes = 0;
  let svgCount = 0;
  let pngCount = 0;
  for (const entry of map.values()) {
    totalBytes += entry.size || 0;
    if (entry.ext === 'png') pngCount++;
    else svgCount++;
  }
  return {
    totalCount: map.size,
    svgCount,
    pngCount,
    totalBytes,
  };
}

/**
 * Đọc tài sản TikZ chỉ từ bộ nhớ cục bộ của trình duyệt (RAM -> Browser Cache API).
 * KHÔNG đảm bảo file đã tồn tại trên Supabase CDN.
 */
export async function getLocalCachedTikzAsset(hash) {
  if (!hash) return null;
  const mem = getInMemoryTikzAsset(hash);
  if (mem) return mem;
  return readFromBrowserCache(hash);
}

/**
 * Tải trực tiếp từ Supabase Storage CDN (bỏ qua RAM/Browser Cache API) để xác thực file thực sự tồn tại trên CDN.
 */
export async function fetchTikzAssetFromRemoteCdn(hash, manifestOverride = null) {
  if (!hash || !isSupabaseConfigured()) return null;

  const manifest = manifestOverride || (await refreshCdnTikzManifest(false));
  const entry = manifest.get(hash);
  const tryExts = entry ? [entry.ext] : ['svg', 'png'];

  for (const ext of tryExts) {
    const url = getTikzCdnPublicUrl(hash, ext);
    if (!url) continue;
    try {
      const res = await fetch(url, { mode: 'cors' });
      if (!res.ok) continue;

      let asset = null;
      if (ext === 'png') {
        const dataUrl = await blobToDataUrl(await res.blob());
        asset = setInMemoryTikzAsset(hash, { format: 'png', dataUrl });
      } else {
        const svg = await res.text();
        if (svg && svg.includes('<svg')) {
          asset = setInMemoryTikzAsset(hash, { format: 'svg', svg });
        }
      }

      if (asset) {
        if (!cdnManifestMap) cdnManifestMap = new Map();
        cdnManifestMap.set(hash, { ext, name: `${hash}.${ext}`, size: asset.value.length });
        await writeToBrowserCache(hash, asset);
        return asset;
      }
    } catch {}
  }

  return null;
}

/**
 * Tải hình TikZ theo thứ tự: RAM -> Browser Cache API -> Supabase CDN (0ms khi đã có cache).
 */
export async function fetchTikzAssetFromCdn(hash) {
  if (!hash) return null;

  const mem = getInMemoryTikzAsset(hash);
  if (mem) return mem;

  if (inFlightFetches.has(hash)) {
    return inFlightFetches.get(hash);
  }

  const task = (async () => {
    const diskCached = await readFromBrowserCache(hash);
    if (diskCached) return diskCached;

    return fetchTikzAssetFromRemoteCdn(hash);
  })().finally(() => {
    inFlightFetches.delete(hash);
  });

  inFlightFetches.set(hash, task);
  return task;
}

/**
 * Upload hình đã biên dịch (SVG đã nén SVGO hoặc PNG @2x cho hình nặng) lên Supabase Storage CDN.
 * Chỉ ghi vào Browser Cache API sau khi upload CDN thành công để tránh cache cục bộ đánh lừa quy trình đồng bộ CDN.
 */
export async function uploadTikzAssetToCdn(hash, compiledResult) {
  if (!hash || !compiledResult) return null;

  const normalized = normalizeRenderAsset(compiledResult);
  if (!normalized) return null;

  if (!isSupabaseConfigured()) {
    setInMemoryTikzAsset(hash, normalized);
    await writeToBrowserCache(hash, normalized);
    return normalized;
  }

  const isPng = normalized.format === 'png';
  const ext = isPng ? 'png' : 'svg';
  const fileName = `${hash}.${ext}`;
  const contentType = isPng ? 'image/png' : 'image/svg+xml';

  const blob = isPng
    ? new Blob([base64ToUint8Array(normalized.value.split(',')[1])], { type: contentType })
    : new Blob([normalized.value], { type: contentType });

  const { error } = await supabase.storage
    .from(TIKZ_BUCKET)
    .upload(fileName, blob, {
      contentType,
      cacheControl: '31536000',
      upsert: true,
    });

  if (error) {
    if (/not found/i.test(error.message || '')) {
      const err = new Error('BUCKET_MISSING');
      err.code = 'BUCKET_MISSING';
      throw err;
    }
    throw error;
  }

  // Upload thành công -> cập nhật manifest + RAM + Browser Cache API
  if (!cdnManifestMap) cdnManifestMap = new Map();
  cdnManifestMap.set(hash, { ext, name: fileName, size: blob.size });
  setInMemoryTikzAsset(hash, normalized);
  await writeToBrowserCache(hash, normalized);
  return normalized;
}

/**
 * Xóa các file trên bucket `tikz-assets` không còn xuất hiện trong bất kỳ Đề thi / Bài tập / Công thức nào.
 */
export async function pruneUnusedTikzAssets(activeHashesSet) {
  if (!isSupabaseConfigured() || !(activeHashesSet instanceof Set)) {
    return { removedCount: 0, freedBytes: 0 };
  }

  const manifest = await refreshCdnTikzManifest(true);
  const toDelete = [];
  let freedBytes = 0;

  for (const [hash, entry] of manifest.entries()) {
    if (!activeHashesSet.has(hash)) {
      toDelete.push(entry.name);
      freedBytes += entry.size || 0;
    }
  }

  if (toDelete.length === 0) {
    return { removedCount: 0, freedBytes: 0 };
  }

  // Supabase Storage remove theo batch tối đa 100 file/lần
  for (let i = 0; i < toDelete.length; i += 100) {
    const batch = toDelete.slice(i, i + 100);
    const { error } = await supabase.storage.from(TIKZ_BUCKET).remove(batch);
    if (error) throw error;
  }

  await refreshCdnTikzManifest(true);
  return { removedCount: toDelete.length, freedBytes };
}
