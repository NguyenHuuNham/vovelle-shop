# WORKFLOW PHÁT TRIỂN & VẬN HÀNH — VOVELLE

Quy trình chuẩn hóa toàn bộ vòng đời vibe-coding, phát triển tính năng, kiểm thử đa thiết bị (Mobile + PC), và quản trị chất lượng cho dự án **VOVELLE** kết hợp cả **5 bộ skill đã cài đặt** trong `.agents/skills/`.

---

## Tổng quan chuỗi Workflow 6 Giai đoạn

```mermaid
flowchart LR
    A["1. Khảo sát & Đồ thị\n(graphify)"] --> B["2. Thiết kế UI/UX\n(frontend-design)"]
    B --> C["3. Lập trình Tinh gọn\n(ponytail)"]
    C --> D["4. Tích hợp AI/Gateway\n(omniroute)"]
    D --> E["5. Kiểm thử PC & Mobile\n(playwright-cli)"]
    E --> F["6. Build, Audit & Release\n(ponytail-review)"]
```

---

## Workflow 1 — Phân tích kiến trúc & Đồng bộ Knowledge Graph (`graphify`)
**Khi nào dùng**: Trước khi mở rộng module lớn hoặc khi cần truy vấn quan hệ giữa các route API, component và bảng DB.
1. Xây dựng hoặc cập nhật đồ thị tri thức codebase:
   - Chạy skill `graphify` trên thư mục dự án (`d:\HUANSHOP`).
2. Trước khi sửa logic chia sẻ (như `pricing.ts` hoặc `db.ts`), truy vấn các điểm phụ thuộc để tránh sót caller.

## Workflow 2 — Thiết kế & Nâng cấp giao diện (`frontend-design` + `agent-skills-spec`)
**Khi nào dùng**: Tạo trang mới, sửa giao diện, thêm section chuyển đổi hoặc tạo skill mới cho đội ngũ.
1. Đối chiếu bảng màu VOVELLE (`#070514`, `#100C28`, `#00E5FF`, `#FF6B2B`) và font chữ (`Space Grotesk` + `Plus Jakarta Sans`).
2. Kiểm tra tiêu chuẩn thẩm mỹ chống giao diện AI rập khuôn: khoảng thở rộng, phân cấp rõ ràng, `tabular-nums` cho giá tiền, không trang trí thừa.
3. Thiết kế song song 2 kích thước bắt buộc: **Mobile (`390×844`)** và **Desktop (`1440×900`)**.

## Workflow 3 — Triển khai tính năng Full-Stack Tinh gọn (`ponytail`)
**Khi nào dùng**: Thêm chức năng nghiệp vụ mới (API, DB table, UI flow).
1. Cập nhật Schema & Seed tại `src/lib/db.ts` và kiểu dữ liệu tại `src/lib/types.ts`.
2. Viết logic tính toán thuần & có kiểm thử ở `src/lib/pricing.ts` (luôn tính tiền ở server).
3. Tạo Route Handler tại `src/app/api/.../route.ts` với validate input rõ ràng & HTTP status code đúng chuẩn (`200/201/400/401/403/404`).
4. Kết nối UI Client Component gọn nhẹ, phản hồi trạng thái loading/error/toast ngay lập tức.
5. Tự soát lại theo `/ponytail-review`: xóa bỏ code dư thừa, kiểm tra edge-case về tiền bạc & bảo mật.

## Workflow 4 — Tích hợp AI Gateway & Định tuyến đa mô hình (`omniroute`)
**Khi nào dùng**: Khi mở rộng tính năng AI cho cửa hàng (ví dụ: trợ lý tư vấn chọn mẫu cánh cho từng giống chó, tự động tóm tắt hộp thư hỗ trợ khách hàng).
1. Khởi chạy OmniRoute cục bộ (`omniroute serve --headless`) và kiểm tra trạng thái (`omniroute health`).
2. Thiết lập fallback combo nhiều provider qua API phía Server (tuyệt đối không lộ API key ra trình duyệt).
3. Tra cứu danh mục 45 skill chuyên sâu tại `.agents/skills/omniroute/references/SKILLS-CATALOG.md` (bộ skill cài sẵn tại `.agents/vendor-skills/omniroute/`).

## Workflow 5 — Kiểm thử E2E & Trực quan trên PC + Điện thoại (`playwright-cli`)
**Khi nào dùng**: Bắt buộc trước khi bàn giao bất kỳ thay đổi nào.
1. Khởi động server (`npm run dev` hoặc `npm run build && npm run start`).
2. Chạy bộ kiểm thử API tự động: `npm run test:api`.
3. Chạy kiểm thử trình duyệt thật bằng **`playwright-cli`**:
   - Mở `http://localhost:3000` ở **Desktop (`1440×900`)** và **Mobile (`390×844`)**.
   - Kiểm tra 0 lỗi Console, 0 lỗi mạng 4xx/5xx, 0 ảnh gãy (`naturalWidth > 0`), 0 tràn ngang trên mobile (`scrollWidth <= innerWidth`).
   - Thực thi trọn vẹn hành trình thật: Chọn mẫu cánh → Chọn combo 2 vòng mix màu → Bật Order Bumps → Add to Cart → Mở Cart Drawer → Nhập mã `VOVELLE10` → Checkout → Xác nhận đơn → Tra cứu đơn tại `/track-order` → Đăng nhập `/admin` xác nhận đơn vừa tạo hiển thị & cập nhật trạng thái `SHIPPED`.
   - Chụp ảnh nghiệm thu Desktop & Mobile.

## Workflow 6 — Quy trình bàn giao & Vận hành nhanh
```powershell
# 1. Cài đặt phụ thuộc
npm install

# 2. Khởi tạo / seed cơ sở dữ liệu SQLite
npm run db:seed

# 3. Chạy môi trường phát triển
npm run dev

# 4. Build bản production & kiểm thử
npm run build
npm run test:api
```
