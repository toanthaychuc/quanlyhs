-- ============================================================
-- Tạo Public Storage Bucket "tikz-assets" lưu hình TikZ đã biên dịch
-- Dùng chung theo content-hash để chống trùng lặp & tải qua CDN miễn phí (1 GB Free)
-- Chạy đoạn SQL này 1 lần trên Supabase Dashboard -> SQL Editor
-- ============================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'tikz-assets',
  'tikz-assets',
  true,
  2097152, -- Giới hạn tối đa 2 MB / 1 hình
  ARRAY['image/svg+xml', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET
  public = true,
  file_size_limit = 2097152,
  allowed_mime_types = ARRAY['image/svg+xml', 'image/png', 'image/webp'];

-- Cho phép mọi người (kể cả học sinh chưa đăng nhập) đọc ảnh trực tiếp qua CDN
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Public read tikz-assets'
  ) THEN
    CREATE POLICY "Public read tikz-assets"
      ON storage.objects FOR SELECT
      USING (bucket_id = 'tikz-assets');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Allow upload tikz-assets'
  ) THEN
    CREATE POLICY "Allow upload tikz-assets"
      ON storage.objects FOR INSERT
      WITH CHECK (bucket_id = 'tikz-assets');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Allow update tikz-assets'
  ) THEN
    CREATE POLICY "Allow update tikz-assets"
      ON storage.objects FOR UPDATE
      USING (bucket_id = 'tikz-assets');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Allow delete tikz-assets'
  ) THEN
    CREATE POLICY "Allow delete tikz-assets"
      ON storage.objects FOR DELETE
      USING (bucket_id = 'tikz-assets');
  END IF;
END $$;
