# Quy chuẩn thiết kế ngân hàng câu hỏi Math Arena v2

> Áp dụng cho toàn bộ bài học của 3 khối (Lớp 10, 11, 12). Chuẩn tham chiếu đầu tiên: **Bài 1 Lớp 12 (`g12-b1`)** — 10 chặng × 7 câu = 70 câu + 11 SVG.

## 1. Cấu trúc chặng & số lượng câu
- **Không cố định số chặng:** số lượng chặng trong mỗi bài học tùy thuộc vào **số dạng bài tập thực tế** của bài đó trong SGK KNTT 2026 & Exambank (bài gọn có thể 5–6 chặng, bài trọng tâm nhiều dạng có thể 8–10+ chặng).
- **Mỗi chặng bắt buộc đúng `7` câu** (`DEFAULT_LESSON_SIZE = 7`).
- **Khung 3 phần bắt buộc:**
  1. **Đầu lộ trình:** Chặng **Lý thuyết** (định nghĩa, tính chất cơ bản, ví dụ trực quan dễ nhất để học sinh làm được ngay).
  2. **Giữa lộ trình:** Các chặng **Luyện tập** tương ứng từng dạng bài tập của bài học.
  3. **Cuối lộ trình:** Chặng **Về đích** (tổng hợp nâng cao, phản ví dụ, bẫy khó, tham số $m$ nâng cao / toán thực tế).
- **Mở tự do tất cả các chặng** để học sinh chọn ôn tập tùy ý; **0 trùng lặp** câu hỏi (ID và đề bài duy nhất trong toàn bài học).
- **Không fallback lệch chủ đề:** tuyệt đối không tự kéo câu hỏi từ bài/chương khác cùng khối.

## 2. Quy tắc đặt tên chặng
- Đặt tên ngắn gọn, rõ ràng theo **đúng dạng bài tập bên trong** (ví dụ: `1. Lý thuyết & BBT cơ bản`, `3. Xét dấu f'(x) & Đơn điệu`, `7. Hàm phân thức 1/1 & 2/1`, `9. Tham số m & Thực tế`, `10. Nâng cao & Về đích`).
- **Không** dùng tên chung chung kiểu RPG (*Tân binh*, *Chiến binh*, *Tinh anh*, *Bậc thầy*).
- Khai báo nhãn chặng theo `topicId` trong `EXTENDED_NODE_META_BY_TOPIC` tại `ArenaLessonPath.jsx`.

## 3. Phân tầng độ khó
- Độ khó **tăng dần tự nhiên** cả **trong từng chặng** (câu 1–2 dễ/nhận biết → câu 3–5 thông hiểu → câu 6–7 vận dụng) lẫn **xuyên suốt các chặng** (Lý thuyết → Luyện tập → Về đích).
- Chặng **Lý thuyết** đầu tiên luôn là lý thuyết cơ bản & ví dụ trực quan để học sinh quan sát và làm được ngay.
- **Câu chứa tham số $m$** bắt buộc xếp mức **Vận dụng (`van_dung`, `stage: 3`, mã `V`)** hoặc **Vận dụng cao (`van_dung_cao`, `stage: 4`, mã `C`)** — không đưa vào Nhận biết (`N`) hoặc Thông hiểu (`H`).

## 4. Chất lượng sư phạm & dữ liệu câu hỏi
- Rà soát **đủ kiến thức SGK KNTT 2026** + dạng bài từ **Exambank** (thư mục local `data/`, không commit/push lên GitHub hay Supabase). **Đề bài (`prompt.text`) phải tự đủ dữ kiện** — không ghi dẫn chiếu kiểu `(Bài 5.17)`, `bài 4.35`, `Hình 4.32` (chỉ ghi nguồn SGK ở `metadata.source`).
- Đan xen đa dạng **12 dạng tương tác vừa chơi vừa học**: `mcq`, `short_answer`, `swipe_true_false`, `elimination_drill`, `ordering_steps`, `spot_the_mistake`, `drag_drop_slots`, `speed_match`, `bucket_sorting`, `counterexample_hunter`, `scaffolded_word_problem`, `noise_filter_sufficiency`.
- Mỗi câu bắt buộc có đủ:
  - `id`, `type`, `status: "published"`, `topic_id`, `stage`, `metadata` (`id6`, `grade`, `subject_code`, `chapter_num`, `difficulty`, `content_focus`, `node_role`, `xp_reward`, `source`, `error_tags`)
  - **3 `socratic_hints`** dẫn dắt từng bước (gợi ý 1 không tiết lộ thẳng đáp án)
  - `solution.text` ngắn gọn, rõ bản chất
  - `feedback.correct_message` & `feedback.diagnostic_explanation` (tích cực, chỉ rõ bẫy thường gặp)
- **Kiểm chứng bắt buộc:** 100% câu phải được kiểm tra toán học và chạy test đúng/sai bằng `gradingEngine.js`.

## 5. Đồ thị & Bảng biến thiên (SVG vector)
- Phải có câu đọc **đồ thị** ($f(x)$, $f'(x)$, đồ thị thực tế...) và **bảng biến thiên chuẩn SGK** (vạch 2 gạch tại điểm gián đoạn, dấu $+$/$-$, mũi tên rõ nét) cho những bài có nội dung hình ảnh/trực quan.
- Sinh bằng **SVG vector thuần từ công thức toán thật**, lưu tại `frontend/public/arena_bank/v2/assets/<topic>_<ten>.svg`.
- Nền trắng `#ffffff` sắc nét ở cả chế độ sáng/tối, màu nhấn `#9d5c63` / `#0f766e`.
- **Không lộ đáp án / công thức trong SVG:** Hình minh họa chỉ được hiển thị giả thiết hình học (tên điểm, bán kính, trục, góc, dữ kiện đề đã cho). Tuyệt đối không ghi sẵn công thức, kết luận hoặc kết quả mà câu hỏi bên dưới đang yêu cầu học sinh điền/chọn (ví dụ: không ghi `(x-a)²+(y-b)²+(z-c)²=R²`, `r=√(R²-d²)`, `dùng SIN`, `tiếp xúc ngoài`...).
- Dung lượng mục tiêu: **< 5 KB/BBT**, **< 15 KB/đồ thị** (chưa nén).

## 6. Định dạng hiển thị LaTeX & chữ
- **Quy tắc phân số `\dfrac` vs `\tfrac`:**
  - Phân số đứng riêng (hoặc trong biểu thức chính / trong tử, mẫu của phân số) dùng **`\dfrac`**.
  - Phân số nằm trong **chỉ số trên (`^{...}`), chỉ số dưới (`_{...}`), cận của tích phân (`\int_{...}^{...}`), cận sigma (`\sum_{...}^{...}`), số mũ** dùng **`\tfrac`** (không dùng `\dfrac` hay `\frac`).
- **Ký hiệu thế cận tích phân chuẩn SGK:** Luôn có dấu gạch sọc trước hai cận — viết `\Big[F(x)\Big]\Big|_a^b` (hoặc `\left.F(x)\right|_a^b`), **không** viết `\Big[F(x)\Big]_a^b` thiếu gạch sọc.
- **Quy tắc bài giải nhiều bước (`guided_proof` — bắt buộc cho mọi bài cần nháp/biến đổi):**
  - Mọi câu hỏi **không thể đọc đề khoanh/nhập đáp án ngay** mà phải nháp, biến đổi hoặc làm nhiều bước (tính đạo hàm, xét dấu, lập bảng biến thiên, tham số $m$, tìm nguyên hàm/tích phân/hằng số $C$, diện tích/thể tích, lập PT mặt phẳng/đường thẳng/mặt cầu, tính góc/khoảng cách, toàn phần/Bayes...) **bắt buộc dùng dạng trình bày như một lời giải tự luận liền mạch (`guided_proof` trong `scaffolded_word_problem`) và đục lỗ từng ý nhỏ** để học sinh đọc hiểu và chọn thẻ điền đúng vị trí (không dùng `short_answer` nhập đáp số cuối chay, không tách hộp khóa từng bước rườm rà).
  - Ví dụ mạch trình bày chuẩn (Hàm số): `Tập xác định ...` → `Ta có y' = [?]x^2 - 18x + [?]` → `Xét y' = 0 ⇔ x = 1 hoặc x = [?]` → `Ta có bảng biến thiên:` (tương tác điền dấu, mũi tên, cực trị, hỗ trợ vạch đôi `||` và gạch chéo `///`) → `Từ bảng biến thiên ta có ... [?]`.
  - Với câu **`swipe_true_false`** cần lập BBT/TXĐ/đạo hàm trước mới trả lời được mệnh đề: gắn **`proof_gate`** (hoặc **`bbt_gate`** nếu đã cho sẵn $y'$) để học sinh hoàn thiện đúng lời giải/BBT ở trên trước khi mở khóa 4 mệnh đề Đúng/Sai phía dưới.
  - Chỉ giữ **`mcq`** cho câu **đọc đề là khoanh ngay** (lý thuyết, công thức cơ bản, đọc trực tiếp đồ thị/BBT, nhận dạng phương trình).
- **Câu hỏi săn lỗi sai (`spot_the_mistake`):** đặt câu hỏi tự nhiên, rõ nghĩa theo mẫu **`Xét lời giải ... Bài giải này sai từ bước nào?`** — **không** dùng câu cứng kiểu *"Chạm vào dòng đầu tiên bị sai..."*.
- **Chuỗi biến đổi khuyết nhỏ (`drag_drop_slots` inline — áp dụng toàn bộ 3 khối):** Mọi câu hỏi liên quan đến **công thức và tính toán dựa trên công thức** (tích phân, diện tích, thể tích, vectơ, tích có hướng, phương trình mặt phẳng, khoảng cách, góc...) ưu tiên dùng **`drag_drop_slots` inline dạng chuỗi dấu `=` / `⇒` liên tiếp**, **giữ sẵn khung biểu thức xung quanh và chỉ đục lỗ 1 ý nhỏ / điểm bẫy trong mỗi bước** (ví dụ: $d(M,(\alpha)) = \dfrac{|2\cdot [?] - 1\cdot [?] + 2\cdot 3 - 5|}{\sqrt{2^2 + (-1)^2 + 2^2}} = \dfrac{[?]}{3} = [?]$). **Không** bắt học sinh nhập thẳng đáp số cuối hay chọn nguyên cả vế dài.
- Với `drag_drop_slots` (`DragDropSlotsRenderer.jsx`) và `guided_proof` (`GuidedProofView.jsx`), parser hỗ trợ **phân số `\dfrac{...}{...}` và căn thức `\sqrt{...}` chứa ô trống `\placeholder[...]{}` trực tiếp** — nhờ đó các công thức như khoảng cách, góc, phân thức có thể đục lỗ ngay trên tử/mẫu/dưới căn (không đặt `\placeholder` trong `^{...}`, `_{...}` hoặc `\left(...\right)`).
- Nhấn mạnh từ khóa bẫy bằng `**...**` (render in đậm và giữ nguyên khoảng trắng đầu/cuối qua `ArenaMathText.jsx`).
- Chip công thức (`bucket_sorting`, `word_bank`...) hiển thị trọn công thức trên 1 ô, **không** sinh thanh cuộn ngang/dọc.
- Mọi trường chứa LaTeX (`prompt`, `options`, `correct_message`, `diagnostic_explanation`, `solution`, `socratic_hints`, `corrected_line`) đều phải bọc qua `ArenaMathText`.

## 7. Lưu trữ & tối ưu tải (0 byte Supabase)
- Toàn bộ JSON và SVG đặt trong `frontend/public/arena_bank/v2/` và khai báo trong `manifest.json` (phục vụ từ GitHub Pages, **0 byte Database/Storage/Egress trên Supabase**).
- `frontend/vite.config.js` giữ cấu hình `globIgnores: ['arena_bank/**']` và `runtimeCaching` (`StaleWhileRevalidate`, cache name `arena-bank-v2-cache`, 600 file / 30 ngày) để mở bài nào mới tải & cache bài đó.
- Không đẩy `Videos/`, `data/` lên GitHub.

## 8. Quy trình làm từng bài mới
1. Đọc SGK 2026 & lọc dạng bài từ Exambank trong `data/` cho bài tương ứng.
2. Liệt kê danh sách chặng (`Lý thuyết` đầu → `Luyện tập` theo từng dạng → `Về đích` cuối) × **7 câu/chặng**.
3. Biên soạn JSON `frontend/public/arena_bank/v2/<topicId>.json` + sinh SVG cần thiết vào `assets/`.
4. Đăng ký `<topicId>` vào `manifest.json` và tên chặng vào `EXTENDED_NODE_META_BY_TOPIC` (`ArenaLessonPath.jsx`).
5. Chạy kiểm thử tự động (ID duy nhất, đề bài duy nhất, 0 `\frac`, đúng quy tắc `\dfrac`/`\tfrac`, đúng 7 câu/chặng, tham số $m$ đúng mức V/C, tất cả assert `gradingEngine.js` đạt, schema 12 renderer & tất cả SVG tồn tại) + `oxlint` + `npm run build`.
