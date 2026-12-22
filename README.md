# ANCAR B2B Website V2 — Bản Chuẩn Hóa Đăng GitHub Pages

Bộ mã nguồn đã được **tách tài nguyên chuẩn hóa & vá toàn bộ lỗi chặn GitHub Pages** từ gói `ANCAR-Website-V2.zip`.

---

## Cấu trúc thư mục sau khi tối ưu

- `index.html` (~32 KB thay vì 7.71 MB) — Trang cổng sỉ B2B ANCAR.
- `data.js` (~52 KB) — Dữ liệu sản phẩm, danh mục, chính sách và cấu hình thương hiệu.
- `app.js` (~35 KB) — Logic danh mục, tìm kiếm không dấu, giỏ báo giá lưu tự động và bảng quản trị ẩn.
- `vf3-showroom.html` (~43 KB) — Studio tương tác đổi màu sơn xe + ghép 30 mẫu Ca-lăng & 20 mẫu Đèn hậu VinFast VF 3.
- `assets/` — Toàn bộ 87 ảnh sản phẩm WebP, 52 ảnh Showroom VF 3, bộ logo ANCAR và video nền MP4 đã tách thành file tĩnh giúp CDN GitHub Pages tải cực nhanh.
- `.nojekyll` — Tắt bộ biên dịch Jekyll để GitHub Pages xuất bản thẳng không lỗi.
- `CNAME.ancar.vn.txt` — File mẫu tên miền (chỉ đổi tên thành `CNAME` **sau khi** bạn đã mua và trỏ DNS tên miền `ancar.vn`).

---

## Hướng dẫn đăng lên GitHub Pages (Chạy ngay 100%)

### Cách 1: Dùng GitHub Desktop hoặc lệnh Git (Khuyên dùng vì có thư mục `assets/`)
Chạy các lệnh sau trong thư mục dự án:
```bash
git init
git add .
git commit -m "ANCAR B2B Website V2 GitHub Pages Ready"
git branch -M main
git remote add origin https://github.com/<TEN-TAI-KHOAN>/<TEN-REPO>.git
git push -u origin main
```
Sau đó vào kho GitHub → **Settings → Pages → Branch: `main` / `(root)` → Save**.
Đợi 1 phút, website sẽ chạy ngay tại: `https://<ten-tai-khoan>.github.io/<ten-repo>/`

### Cách 2: Kéo thả trên trình duyệt web GitHub.com
1. Tạo repository mới (chọn **Public**), bấm **uploading an existing file**.
2. Mở thư mục `ANCAR-Website-V2-GitHub-Ready`, bôi đen toàn bộ các file (`index.html`, `data.js`, `app.js`, `vf3-showroom.html`, `.nojekyll`) cùng thư mục `assets` rồi kéo thả vào khung Upload của GitHub → bấm **Commit changes**.
   *(Lưu ý: Nếu mạng yếu khi kéo cả thư mục `assets` một lúc, bạn có thể kéo các file `.html/.js` lên trước rồi kéo thư mục `assets` lên ở lần commit thứ 2 — mọi file đều nhỏ dưới 1 MB nên không bao giờ bị treo).*

---

## Cách mở Bảng Quản Trị Ẩn (Khách hàng không nhìn thấy)

Nút quản trị đã được **ẩn khỏi giao diện khách hàng công khai** để đảm bảo tính chuyên nghiệp B2B. Chủ shop mở quản trị bằng 1 trong 2 cách:
1. Thêm **`#admin`** vào cuối đường dẫn web:
   `https://<ten-tai-khoan>.github.io/<ten-repo>/#admin`
2. Hoặc nhấn tổ hợp phím **`Ctrl + Shift + A`** ngay trên trang web.

Sau khi sửa sản phẩm hoặc cập nhật số Zalo / Hotline:
- Bấm nút **Tải file `data.js` (Đăng GitHub)**.
- Tải đè file `data.js` vừa xuất lên kho GitHub → sau ~1 phút mọi khách hàng đều thấy dữ liệu mới!

---

## Khi nào mới dùng tên miền `ancar.vn`?
Chỉ sau khi bạn **đã mua tên miền `ancar.vn`** và cấu hình 4 bản ghi `A` (`185.199.108.153` → `.111.153`) tại nhà đăng ký tên miền, bạn mới vào **Settings → Pages → Custom domain** nhập `ancar.vn` → Save → tích **Enforce HTTPS**.
