# SpeakMate AI — Trợ lý luyện nói & phản xạ Tiếng Anh

> **Dự án AI Innovation Challenge 2026** — Trường Đại học Đông Á – Phân hiệu Đắk Lắk (Lớp EL26M – K26)

SpeakMate AI là ứng dụng web luyện phản xạ nghe – nói tiếng Anh cá nhân hóa dành cho học sinh phổ thông và người mới bắt đầu, chạy trực tiếp trên trình duyệt máy tính và điện thoại.

## Tính năng chính

- **Luyện phản xạ theo chủ đề & trình độ**:
  - 4 chủ đề cốt lõi: *My Family*, *Daily Routines*, *Favorite Food & Drinks*, *School & Hobbies* (+ 2 chủ đề mở rộng và *Chủ đề tự chọn*).
  - 2 mức độ: **Mới bắt đầu** (Pre-A1/A1) và **Cơ bản** (A1/A2).
- **Nhận diện giọng nói & Sửa lỗi tức thì**:
  - Thu âm trực tiếp qua **Web Speech API (Speech-to-Text)**, cho phép **chỉnh sửa nhanh văn bản** trước khi gửi (hữu ích khi môi trường ồn).
  - **Google Gemini AI** phân tích ngữ pháp – dùng từ, gợi ý câu tự nhiên hơn, giải thích ngắn gọn bằng tiếng Việt và chấm điểm phản xạ (thang 1–10).
- **"Phao cứu sinh" & Nghe phát âm chuẩn Mỹ**:
  - Nút **Gợi ý mẫu câu** + từ vựng kèm nghĩa tiếng Việt giúp người học không bị "đứng hình".
  - **Web Speech API (Text-to-Speech)** đọc chuẩn `en-US` với 3 mức tốc độ (`0.7x`, `0.85x`, `1.0x`).
- **Hỗ trợ giáo viên & Bảo mật**:
  - Nút **🔗 Giao bài** tạo link trực tiếp tới chủ đề & trình độ (`?topic=...&level=...`).
  - Nút **📊 Tổng kết / Sao chép báo cáo** để học sinh gửi kết quả cho giáo viên.
  - Không lưu file ghi âm trên máy chủ; API Key Gemini được bảo vệ an toàn phía Cloudflare Worker (`env.GEMINI_API_KEY`) cho nhiều người dùng truy cập cùng lúc.

---

## Kiến trúc hệ thống

- **Frontend (`public/`)**: HTML5, CSS3, Vanilla ES Modules (`index.html`, `styles.css`, `app.js`, `topics.js`) phục vụ qua **Cloudflare Workers Static Assets**.
- **Backend (`src/index.js`)**: Cloudflare Worker xử lý `/api/health` và `/api/practice`, bảo vệ `GEMINI_API_KEY` ở phía máy chủ.

---

## Hướng dẫn đưa lên GitHub & Cloudflare cho nhiều người dùng

### Bước 1: Đưa mã nguồn lên GitHub

Mở PowerShell tại thư mục dự án và chạy:

```powershell
git init
git add .
git commit -m "Initial commit: SpeakMate AI"
git branch -M main
git remote add origin https://github.com/<TEN_TAI_KHOAN>/<TEN_REPO>.git
git push -u origin main
```

*(File `.gitignore` đã được cấu hình sẵn để không đẩy `.dev.vars` hay `node_modules/` lên GitHub.)*

### Bước 2: Triển khai lên Cloudflare Workers (Khuyên dùng — Kết nối trực tiếp GitHub)

1. Đăng nhập [Cloudflare Dashboard](https://dash.cloudflare.com/).
2. Vào **Workers & Pages** → **Create** → **Workers** → **Connect to Git** (hoặc **Import a repository**).
3. Chọn repository GitHub của bạn.
4. Cấu hình build:
   - **Build command**: để trống (không cần build vì dùng HTML/CSS/JS thuần).
   - **Deploy command**: `npx wrangler deploy` (hoặc Cloudflare tự đọc `wrangler.jsonc`).
5. Nhấn **Save and Deploy**.

### Bước 3: Thêm Secret `GEMINI_API_KEY` trên Cloudflare (Bắt buộc để chạy AI thật)

Để hàng trăm học sinh/người dùng truy cập mà không lộ API Key:

1. Lấy API Key miễn phí tại [Google AI Studio](https://aistudio.google.com/apikey).
2. Trên Cloudflare Dashboard, vào Worker **speakmate-ai** → **Settings** → **Variables and Secrets** → **Add**.
3. Chọn **Type: Secret**:
   - **Variable name**: `GEMINI_API_KEY`
   - **Value**: dán key Gemini của bạn vào → **Save and Deploy**.

*(Hoặc dùng CLI nếu máy đã cài Node 18+: `npx wrangler secret put GEMINI_API_KEY`)*

---

## Chạy thử nghiệm trên máy cá nhân (Local)

1. Tạo file `.dev.vars` từ `.dev.vars.example` và điền `GEMINI_API_KEY` của bạn.
2. Chạy lệnh:
   ```powershell
   npx wrangler dev
   ```
   *(Lưu ý: `wrangler` bản mới yêu cầu Node.js >= 18; nếu máy đang dùng Node 16, bạn vẫn có thể đẩy thẳng lên GitHub để Cloudflare Workers Builds tự triển khai trên cloud.)*
