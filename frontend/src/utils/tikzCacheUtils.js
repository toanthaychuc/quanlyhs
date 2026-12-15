// Tiện ích bóc tách, băm (hash) và biên dịch hình TikZ tối ưu kèm CDN chống trùng
import {
  refreshCdnTikzManifest,
  getLocalCachedTikzAsset,
  fetchTikzAssetFromRemoteCdn,
  uploadTikzAssetToCdn,
  setInMemoryTikzAsset,
} from '../services/tikzAssetService';

const LOCAL_COMPILER_URL = 'http://localhost:3001';
let cachedResolvedCompiler = { url: '', checkedAt: 0 };
let lastWarmUpAt = 0;

/**
 * Tạo mã hash 64-bit tất định cho đoạn mã TikZ.
 * Chuẩn hóa khoảng trắng và dấu xuống dòng để cùng 1 đoạn mã luôn cho ra cùng 1 hash.
 */
export const getTikzHash = (code = '') => {
  if (!code) return '';
  const str = code
    .replace(/(^|[^\\])%.*$/gm, '$1')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)
    .join('\n');
  let h1 = 0xdeadbeef, h2 = 0x41c64e6d;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507);
  h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507);
  h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 'tikz_' + (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
};

/**
 * Trích xuất tất cả các khối TikZ (kèm theo các định nghĩa màu trước nó nếu có)
 */
export const extractTikzBlocks = (text = '') => {
  if (!text) return [];
  const cleanText = text.replace(/(^|[^\\])%.*$/gm, '$1');
  // Regex đồng bộ với latexUtils.js
  const regex = /((?:(?:\\definecolor\{[^}]+\}\{[^}]+\}\{[^}]+\}\s*|\\colorlet\{[^}]+\}\{[^}]+\}\s*)*)\\begin\{tikzpicture(?:\[[^\]]*\])?\}?(?:\[[^\]]*\])?[\s\S]*?\\end\{tikzpicture\})/gi;
  const blocks = [];
  let match;
  while ((match = regex.exec(cleanText)) !== null) {
    blocks.push(match[1].trim());
  }
  return blocks;
};

async function pingHealth(url, timeoutMs = 450) {
  if (!url) return false;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const res = await fetch(`${url.replace(/\/+$/, '')}/health`, {
      method: 'GET',
      signal: controller.signal,
    });
    clearTimeout(timer);
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Kiểm tra xem backend local (localhost:3001) có đang chạy không (không chạm vào Render).
 * Trên trang HTTPS production (ví dụ Vercel trên điện thoại học sinh), bỏ qua ngay để tránh mixed-content/prompt mạng cục bộ.
 */
export const isLocalCompilerAvailable = async () => {
  if (typeof window !== 'undefined') {
    const { protocol, hostname } = window.location;
    const isLocalHost = hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]';
    if (protocol === 'https:' && !isLocalHost) {
      return false;
    }
  }
  const now = Date.now();
  if (cachedResolvedCompiler.url === LOCAL_COMPILER_URL && now - cachedResolvedCompiler.checkedAt < 15000) {
    return true;
  }
  const ok = await pingHealth(LOCAL_COMPILER_URL, 450);
  if (ok) {
    cachedResolvedCompiler = { url: LOCAL_COMPILER_URL, checkedAt: now };
  }
  return ok;
};

/**
 * Tự động chọn backend biên dịch nhanh nhất cho giáo viên:
 * Ưu tiên backend local (localhost:3001) nếu đang bật trên máy thầy, sau đó mới dùng VITE_API_URL (Render).
 */
export const resolveCompilerUrl = async (explicitUrl = '') => {
  if (explicitUrl) return explicitUrl.replace(/\/+$/, '');
  const envUrl = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

  const now = Date.now();
  if (cachedResolvedCompiler.url && now - cachedResolvedCompiler.checkedAt < 30000) {
    return cachedResolvedCompiler.url;
  }

  // Kiểm tra nhanh backend local (không chờ lâu hơn 450ms)
  if (await pingHealth(LOCAL_COMPILER_URL, 450)) {
    cachedResolvedCompiler = { url: LOCAL_COMPILER_URL, checkedAt: now };
    return LOCAL_COMPILER_URL;
  }

  const fallbackUrl = envUrl || LOCAL_COMPILER_URL;
  cachedResolvedCompiler = { url: fallbackUrl, checkedAt: now };
  return fallbackUrl;
};

/**
 * Âm thầm đánh thức Render trước khi giáo viên bấm Lưu đề (khi mở trình soạn LaTeX).
 */
export const warmUpCompilerBackend = () => {
  const now = Date.now();
  if (now - lastWarmUpAt < 120000) return; // Tránh spam quá 1 lần / 2 phút
  lastWarmUpAt = now;
  const envUrl = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
  if (envUrl && !envUrl.includes('localhost') && !envUrl.includes('127.0.0.1')) {
    fetch(`${envUrl}/health`, { method: 'GET' }).catch(() => {});
  }
};

/**
 * Gọi API backend biên dịch 1 đoạn mã TikZ -> trả về đầy đủ { format, svg, base64, dataUrl }.
 */
export const compileSingleTikzAsset = async (tikzCode, preamble, apiUrl = '') => {
  const url = await resolveCompilerUrl(apiUrl);
  const res = await fetch(`${url}/api/compile-tikz`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      tikzCode,
      preamble: preamble || undefined,
    }),
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || `Server error ${res.status}`);
  }

  const data = await res.json();
  return data;
};

/**
 * Tương thích ngược: trả về chuỗi SVG hoặc dataUrl PNG.
 */
export const compileSingleTikz = async (tikzCode, preamble, apiUrl = '') => {
  const data = await compileSingleTikzAsset(tikzCode, preamble, apiUrl);
  return data.format === 'png' ? data.dataUrl : data.svg;
};

/**
 * Kiểm tra xem máy chủ backend biên dịch LaTeX có đang hoạt động hay không.
 */
export const checkBackendHealth = async (apiUrl = '') => {
  const url = await resolveCompilerUrl(apiUrl);
  if (await pingHealth(url, 3500)) return true;

  // Fallback nếu máy chủ cũ chưa cập nhật route /health
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(`${url}/api/compile-tikz`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tikzCode: '\\begin{tikzpicture}\\end{tikzpicture}' }),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    return res.ok;
  } catch {
    return false;
  }
};

/**
 * Biên dịch toàn bộ khối TikZ còn thiếu và đẩy thẳng lên Supabase Storage CDN (chống trùng theo hash).
 * Chỉ trả về fallbackMap nếu bucket CDN chưa được tạo để đảm bảo không mất hình cũ.
 */
export const compileTikzBlocksToCdn = async (
  blocks = [],
  existingFallbackCache = {},
  preamble = null,
  onProgress = null
) => {
  if (!blocks || blocks.length === 0) {
    return { compiledCount: 0, skippedCount: 0, failedCount: 0, bucketMissing: false, fallbackCache: {} };
  }

  // Chống trùng lặp trong danh sách đầu vào
  const uniqueBlocks = [];
  const seen = new Set();
  for (const b of blocks) {
    const h = getTikzHash(b);
    if (h && !seen.has(h)) {
      seen.add(h);
      uniqueBlocks.push({ code: b, hash: h });
    }
  }

  const storedPreamble =
    preamble !== null ? preamble : (localStorage.getItem('app_teacher_latex_preamble') || undefined);

  const manifest = await refreshCdnTikzManifest(true);
  const fallbackCache = {};
  let compiledCount = 0;
  let skippedCount = 0;
  let failedCount = 0;
  let bucketMissing = false;

  for (let i = 0; i < uniqueBlocks.length; i++) {
    const { code, hash } = uniqueBlocks[i];
    try {
      // 1. Đã có trên Supabase CDN (manifest thực tế từ Storage) -> bỏ qua, không biên dịch lại
      if (manifest.has(hash)) {
        skippedCount++;
        if (onProgress) onProgress(i + 1, uniqueBlocks.length);
        continue;
      }

      // 1b. Trường hợp hiếm manifest bị lỗi mạng rỗng: kiểm tra trực tiếp remote CDN (KHÔNG đọc Browser Cache cục bộ)
      if (manifest.size === 0) {
        const remoteHit = await fetchTikzAssetFromRemoteCdn(hash, manifest);
        if (remoteHit) {
          skippedCount++;
          if (onProgress) onProgress(i + 1, uniqueBlocks.length);
          continue;
        }
      }

      // 2. Tái sử dụng bản đã biên dịch từ DB cũ hoặc Browser Cache cục bộ của giáo viên để upload lên CDN (không cần gọi pdflatex lại)
      const existingVal = existingFallbackCache?.[hash];
      let compiledAsset = null;
      if (typeof existingVal === 'string' && (existingVal.includes('<svg') || existingVal.startsWith('data:image/png;base64,'))) {
        compiledAsset = existingVal;
      } else {
        const localCached = await getLocalCachedTikzAsset(hash);
        if (localCached) {
          compiledAsset = localCached.value;
        } else {
          compiledAsset = await compileSingleTikzAsset(code, storedPreamble);
        }
      }

      try {
        await uploadTikzAssetToCdn(hash, compiledAsset);
        compiledCount++;
      } catch (uploadErr) {
        if (uploadErr?.code === 'BUCKET_MISSING') {
          bucketMissing = true;
          const normalized = setInMemoryTikzAsset(hash, compiledAsset);
          if (normalized) fallbackCache[hash] = normalized.value;
          compiledCount++;
        } else {
          throw uploadErr;
        }
      }
    } catch (err) {
      failedCount++;
      console.warn(`[tikzCacheUtils] Không thể biên dịch/lưu CDN block ${hash}:`, err.message);
    }

    if (onProgress) onProgress(i + 1, uniqueBlocks.length);
  }

  return { compiledCount, skippedCount, failedCount, bucketMissing, fallbackCache };
};

/**
 * Tương thích ngược: giữ nguyên signature compileTikzBlocksToCache nhưng ưu tiên upload CDN trước,
 * chỉ giữ lại vào object trả về nếu CDN bucket chưa tạo.
 */
export const compileTikzBlocksToCache = async (blocks = [], existingCache = {}, preamble = null, onProgress = null) => {
  const res = await compileTikzBlocksToCdn(blocks, existingCache, preamble, onProgress);
  return res.bucketMissing ? res.fallbackCache : {};
};

export const buildFormulaCachedSvgs = async (content, existingCache = {}, preamble = null, onProgress = null) => {
  const blocks = extractTikzBlocks(content);
  return compileTikzBlocksToCache(blocks, existingCache, preamble, onProgress);
};

export const buildLatexTextCachedSvgs = buildFormulaCachedSvgs;

/**
 * Trích xuất toàn bộ các đoạn mã TikZ từ một bộ đề thi (câu hỏi, phương án, lời giải, đề dẫn cụm)
 */
export const extractExamTikzBlocks = (exam) => {
  if (!exam) return [];
  const textPieces = [];

  if (exam.latexBulkCode) {
    textPieces.push(exam.latexBulkCode);
  }

  if (Array.isArray(exam.questions)) {
    for (const q of exam.questions) {
      if (!q) continue;
      if (q.clusterContext) textPieces.push(q.clusterContext);
      if (q.content) textPieces.push(q.content);
      if (q.prompt) textPieces.push(q.prompt);
      if (q.explanation) textPieces.push(q.explanation);
      if (q.solution) textPieces.push(q.solution);

      const optionLists = [q.options, q.choices];
      for (const list of optionLists) {
        if (Array.isArray(list)) {
          for (const c of list) {
            if (typeof c === 'string') {
              textPieces.push(c);
            } else if (c) {
              if (c.text) textPieces.push(c.text);
              if (c.content) textPieces.push(c.content);
            }
          }
        }
      }
    }
  }

  const allBlocks = [];
  const seenHashes = new Set();

  for (const piece of textPieces) {
    const blocks = extractTikzBlocks(piece);
    for (const b of blocks) {
      const h = getTikzHash(b);
      if (!seenHashes.has(h)) {
        seenHashes.add(h);
        allBlocks.push(b);
      }
    }
  }

  return allBlocks;
};

/**
 * Tiền biên dịch toàn bộ hình TikZ của đề thi lên CDN chống trùng.
 */
export const buildExamTikzToCdn = async (exam, existingCache = {}, preamble = null, onProgress = null) => {
  const blocks = extractExamTikzBlocks(exam);
  return compileTikzBlocksToCdn(blocks, existingCache, preamble, onProgress);
};

export const buildExamCachedSvgs = async (exam, existingCache = {}, preamble = null, onProgress = null) => {
  const blocks = extractExamTikzBlocks(exam);
  return compileTikzBlocksToCache(blocks, existingCache, preamble, onProgress);
};
