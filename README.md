# HanziDaily — Website Flashcard Học Tiếng Trung Theo Ngày

Ứng dụng web flashcard học từ vựng tiếng Trung hiện đại, chạy mượt trên cả máy tính và điện thoại.

## Tính năng chính

1. **Thêm & quản lý từ tiếng Trung theo ngày**
   - Lưu **Tiếng Trung (Chữ Hán)**, **Pinyin**, **Nghĩa Tiếng Việt**, và **Ghi chú** (âm Hán-Việt, ví dụ câu, bộ thủ...).
   - Hỗ trợ nghe phát âm tiếng Trung trực tiếp bằng giọng đọc của trình duyệt (Web Speech API `zh-CN`).
   - Lọc nhanh theo ngày đã thêm, tìm kiếm toàn bộ kho từ (hỗ trợ tìm cả Pinyin không dấu thanh), sửa/xóa trực tiếp.
2. **Chọn phạm vi học linh hoạt**
   - Học theo **1 ngày** cụ thể.
   - Học theo **nhiều ngày được chọn**.
   - Học theo **khoảng thời gian** (Từ ngày ... đến ngày ..., kèm chọn nhanh 7 ngày / 30 ngày / Tất cả).
3. **2 chế độ học & 2 chiều luyện tập**
   - **Lật thẻ Flashcard (3D)**: Bấm thẻ hoặc nhấn phím `Space` để lật xem đáp án; đánh dấu **Chưa nhớ** (phím `1`) hoặc **Đã nhớ** (phím `2`).
   - **Luyện gõ (Kiểm tra Đúng/Sai)**:
     - **Trung → Việt**: Hiện Chữ Hán (+ tùy chọn ẩn/hiện Pinyin ở mặt trước) → Nhập nghĩa Tiếng Việt → Kiểm tra Đúng/Sai → Chỉ khi bấm nút **"Xem nghĩa & Pinyin"** mới hiện đáp án.
     - **Việt → Trung**: Hiện nghĩa Tiếng Việt → Nhập Chữ Hán hoặc Pinyin (có dấu thanh hay không dấu thanh đều tính đúng) → Kiểm tra Đúng/Sai → Chỉ khi bấm nút **"Xem Chữ Hán & Pinyin"** mới hiện đáp án & nút nghe.
   - **Ghi chú ngay trong lúc học**: Thêm/chỉnh sửa ghi chú cho từng từ và tự động lưu lại.
   - Tổng kết buổi học + nút **Ôn lại các từ chưa nhớ**.
4. **Truy cập ở mọi thiết bị**
   - Mặc định lưu ngay trên trình duyệt (`localStorage`) + hỗ trợ xuất/nhập file JSON.
   - Tích hợp sẵn **Supabase (miễn phí)** để đồng bộ tự động giữa điện thoại, laptop và máy tính khác.

---

## 1. Chạy dự án trên máy cá nhân

Yêu cầu: đã cài [Node.js](https://nodejs.org/) (phiên bản 18 trở lên).

```bash
npm install
npm run dev
```

Mở trình duyệt tại địa chỉ hiển thị trên terminal (thường là `http://localhost:5173`).

---

## 2. (Khuyên dùng) Bật đồng bộ đa thiết bị miễn phí bằng Supabase

Nếu bạn muốn thêm từ trên máy tính rồi mở điện thoại lên học cùng dữ liệu đó (có thể **dùng chung luôn Project Supabase** của web tiếng Anh `vocal-english` vì tên bảng khác nhau!):

1. Đăng nhập [https://supabase.com](https://supabase.com) và mở Project hiện có (hoặc tạo Project mới miễn phí).
2. Vào mục **SQL Editor** → **New query**, dán đoạn SQL sau rồi bấm **Run**:

```sql
create table if not exists chinese_words (
  id text primary key,
  date text not null,
  hanzi text not null,
  pinyin text not null default '',
  vietnamese text not null,
  note text default '',
  created_at timestamptz default now()
);

alter table chinese_words enable row level security;

create policy "Allow public access"
  on chinese_words
  for all
  using (true)
  with check (true);
```

3. Vào **Project Settings → API**, copy 2 thông số:
   - **Project URL** (`https://xxxxx.supabase.co`)
   - **anon public key**
4. Bạn có thể dùng 1 trong 2 cách:
   - **Cách A (Nhanh nhất trên web)**: Bấm nút **Đồng bộ / Sao lưu** trên thanh menu của web và dán 2 thông số này vào.
   - **Cách B (Tự động cho mọi máy khi deploy)**: Thêm 2 biến môi trường `VITE_SUPABASE_URL` và `VITE_SUPABASE_ANON_KEY` khi deploy lên Vercel/Netlify.

---

## 3. Hướng dẫn Deploy & Có Domain Miễn Phí (Truy cập từ mọi máy)

### Cách 1: Deploy lên Vercel (Khuyên dùng — cực nhanh, miễn phí vĩnh viễn)

1. Đăng nhập [https://github.com](https://github.com) và tạo 1 repository mới (ví dụ `vocal-chinese`).
2. Đẩy toàn bộ code dự án lên GitHub:
   ```bash
   cd D:\vocal-chinese
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/<ten-github-cua-ban>/vocal-chinese.git
   git push -u origin main
   ```
3. Truy cập [https://vercel.com](https://vercel.com) → Đăng nhập bằng GitHub.
4. Bấm **Add New... → Project** → Chọn repo `vocal-chinese` → **Import**.
5. (Nếu dùng Supabase) Mở mục **Environment Variables** và thêm:
   - `VITE_SUPABASE_URL` = Project URL của bạn
   - `VITE_SUPABASE_ANON_KEY` = anon key của bạn
6. Bấm **Deploy** và chờ ~30 giây.
7. Xong! Bạn sẽ nhận ngay domain miễn phí dạng:
   `https://vocal-chinese.vercel.app` (có thể đổi tên subdomain miễn phí trong **Settings → Domains**).

### Cách 2: Deploy lên Netlify (Không cần GitHub, kéo thả trực tiếp)

1. Chạy lệnh build trên máy:
   ```bash
   npm run build
   ```
2. Truy cập [https://app.netlify.com/drop](https://app.netlify.com/drop).
3. Kéo thả thư mục `dist/` vào trang web.
4. Netlify sẽ cấp ngay link miễn phí dạng `https://ten-web-cua-ban.netlify.app`.
