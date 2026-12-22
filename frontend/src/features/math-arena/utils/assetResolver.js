import { getTikzCdnPublicUrl } from '../../../services/tikzAssetService';

/**
 * Chuẩn hóa đường dẫn ảnh .svg/.png cho câu hỏi Math Arena.
 * - URL đầy đủ hoặc data URI -> giữ nguyên
 * - Tên file `tikz_<hash>.svg` -> ưu tiên CDN bucket `tikz-assets` (nếu cấu hình Supabase)
 * - Tên file khác -> `/assets_svg/<filename>` trong `public/`
 */
export function resolveAssetUrl(filename) {
  if (!filename || typeof filename !== 'string') return '';
  const clean = filename.trim();
  if (!clean) return '';

  if (/^(https?:\/\/|data:image\/|blob:|\/)/i.test(clean)) {
    return clean;
  }

  const tikzMatch = clean.match(/^(?:arena\/)?(tikz_[a-f0-9]+)\.(svg|png)$/i);
  if (tikzMatch) {
    const cdnUrl = getTikzCdnPublicUrl(tikzMatch[1], tikzMatch[2].toLowerCase());
    if (cdnUrl) return cdnUrl;
  }

  const supabaseBase = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/+$/, '');
  if (supabaseBase && clean.startsWith('arena/')) {
    return `${supabaseBase}/storage/v1/object/public/tikz-assets/${clean}`;
  }

  return `/assets_svg/${clean}`;
}
