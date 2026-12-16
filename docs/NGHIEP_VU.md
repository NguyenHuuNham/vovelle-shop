# TÀI LIỆU NGHIỆP VỤ (BUSINESS REQUIREMENTS SPECIFICATION) — VOVELLE

> **Dự án**: VOVELLE Full-Stack E-Commerce Storefront (`VOVELLE GlowWing Projector Kit`)
> **Tham chiếu gốc**: `https://shopstarlight.us/` (bản sao chi tiết 1:1 về cấu trúc & trải nghiệm chuyển đổi, tái thiết kế giao diện cao cấp theo nhận diện thương hiệu **VOVELLE**, nâng cấp thành hệ thống Full-Stack thực tế dùng mượt trên cả Điện thoại và PC).
> **Phiên bản**: 1.0 · **Ngày cập nhật**: 15/12/2026

---

## 1. Mục tiêu dự án & Định vị thương hiệu

### 1.1 Bản sắc thương hiệu VOVELLE
- **Logo chính thức**: Biểu tượng 3D ánh kim kết hợp vòng năng lượng xanh điện (`#00E5FF`) và cam rực (`#FF6B2B`) trên nền tím đêm sâu (`#070514` / `#100C28`), cùng chữ thương hiệu **VOVELLE** sắc nét.
- **Phong cách giao diện (Nocturnal Luxury Tech)**: Chuyển hóa giao diện nền trắng đơn giản của bản gốc thành không gian tối sang trọng (Obsidian & Deep Cosmic Indigo) giúp ánh sáng cánh LED phát sáng cực kỳ nổi bật, đồng thời sử dụng **Dynamic Ambient Aura** đổi màu viền sáng theo từng mẫu cánh người dùng chọn (`Red Devil`, `Blue Angel`, `Pink Angel`, `USA`).
- **Hỗ trợ đa thiết bị (Mobile-First & Desktop-Pro)**:
  - **Mobile (`375px – 430px`)**: Ảnh sản phẩm tràn viền ấn tượng, menu trượt ngón tay cái, bộ chọn combo dễ bấm (`>= 44px`), **Thanh mua hàng nổi cố định cuối màn hình (Sticky Buy Bar)**, Giỏ hàng trượt toàn màn hình.
  - **Desktop (`1280px – 1440px+`)**: Bố cục 2 cột đối xứng, thư viện ảnh sticky bám theo cuộn trang, bảng so sánh đối chiếu rõ ràng, phím tắt tìm kiếm nhanh `Ctrl+K / Cmd+K`, Admin Dashboard dạng bảng điều khiển đầy đủ.

---

## 2. Đối chiếu 1:1 với bản gốc `shopstarlight.us`

| Thành phần trên `shopstarlight.us` | Triển khai trên **VOVELLE Full-Stack** | Nâng cấp Full-Stack thực tế |
| :--- | :--- | :--- |
| Announcement bar carousel (`Holiday bundles... FREE shipping`) | Giữ nguyên 2 slide xoay vòng kèm nút `<` `>` & link trực tiếp | Quản lý đồng bộ cấu hình khuyến mãi |
| Header (`Logo`, `Home`, `Shop`, `Contact`, `Search`, `Account`, `Cart`) | Logo **VOVELLE** + `Home`, `Shop`, `Track Order`, `Contact` + `Search`, `Account`, `Cart` + nút `Admin` | Predictive Search API, Auth thật, Giỏ hàng đồng bộ DB |
| Hero Split (`Give your dog wings.` + 2 CTA + note bundle) | Giữ trọn thông điệp, CTA kép, ghi chú bundle + ảnh studio sắc nét | Hiệu ứng quầng sáng động theo thương hiệu VOVELLE |
| 5-item Trust Strip (`4 wing designs`, `Matching leash included`, `Adjustable`, `Water resistant`, `USB rechargeable`) | Giữ đủ 5 tiêu chí với icon tinh tế & hiệu ứng responsive | Trượt mượt gọn trên mobile, dàn hàng trên PC |
| 4-Design Grid (`Red Devil`, `Blue Angel`, `Pink Angel`, `USA`) | Giữ đủ 4 mẫu kèm mô tả & CTA `Choose this one` | Bấm chọn cập nhật tức thì vào Buy Box hoặc đi thẳng trang chi tiết với `?design=` |
| Buy Box (Gallery + Swatches + Bundle 1/2/3/4 Collars + Mix-and-Match `#1..#4` + Add-ons) | Đầy đủ gallery 5 ảnh, 4 swatches, 4 gói combo, dropdown chọn màu từng chiếc, 2 Order Bumps (`Shipping Protection`, `Priority Processing`) | Tính giá tự động ở cả UI & Server, kiểm tra tồn kho thật |
| Reviews Grid (`People stop. Then they ask where you got it.`) | Đủ 5 đánh giá gốc 5 sao chuẩn xác | Thêm tính năng **Viết đánh giá mới** lưu vào SQLite + duyệt ở Admin |
| Gift Spotlight + Daylight Collar Spotlight + Comparison Table | Đủ cả 3 section editorial + bảng so sánh 6 tiêu chí `VOVELLE` vs `Regular LED Collar` | Ảnh studio riêng không phụ thuộc link ngoài |
| FAQ Accordion (4 câu ở Home, 9 câu ở Product Page) | Giữ đầy đủ toàn bộ 9 câu hỏi & câu trả lời chi tiết | Animation đóng/mở mượt mà, hỗ trợ bàn phím |
| Slide-out Cart Drawer | Hiển thị từng chiếc vòng đã mix màu, tiến độ Free Goodie Bag, toggle Order Bumps, nhập mã giảm giá | Đồng bộ SQLite theo session cookie, cộng/trừ/xóa theo thời gian thực |
| Checkout & Order Confirmation | Trang `/checkout` đầy đủ thông tin giao hàng, phương thức vận chuyển, thanh toán, tóm tắt đơn | Sinh mã đơn `VVL-2026-XXXXX`, mã vận đơn `VVLTRK...`, trừ kho thật |
| Order Tracking (`/track-order`) | Trang tra cứu trạng thái vận đơn theo mã đơn + email | Timeline 5 bước cập nhật trực tiếp từ Admin Dashboard |
| Contact (`/pages/contact`) & Newsletter | Form liên hệ chuẩn 4 trường + hộp đăng ký email ở Footer | Lưu bảng `contact_messages` & `newsletter_subscribers` trong DB |
| 6 Legal Policy Pages (`/policies/*`) | Privacy, Refund (90-Day Guarantee), Terms, Shipping, Contact Info, Legal Notice | Rebrand đầy đủ sang VOVELLE, đọc dễ trên mobile & PC |
| Quản trị cửa hàng (`/admin`) | *(Nâng cấp Full-Stack)* Bảng điều khiển quản trị bảo mật | Quản lý Đơn hàng, Sản phẩm/Tồn kho, Mã giảm giá, Đánh giá, Hộp thư |

---

## 3. Nghiệp vụ Sản phẩm, Giá & Khuyến mãi (Pricing Rules)

### 3.1 Sản phẩm chủ lực & 4 Biến thể (Variants)
- **Tên sản phẩm**: `VOVELLE GlowWing Projector Kit` (URL chính `/products/vovelle-projector-kit`, hỗ trợ alias `/products/pawsgotwings-projector-kit`).
- **Giá niêm yết gốc (Compare-at Price)**: `$79.99 / bộ`
- **Thông số chuẩn**: Vòng cổ da cao cấp màu đen khóa vàng (điều chỉnh cổ `12–23 in / 30–58 cm`), 2 máy chiếu micro-LED gắn 2 bên, dây dắt đồng bộ màu đen, sạc USB-C, kháng nước nhẹ (IPX4).
- **4 Thiết kế cánh (Variants)**:
  1. `Red Devil` (SKU: `VVL-GW-RED`) — Demon wings trailing chains. Accent: `#FF3B30`.
  2. `Blue Angel` (SKU: `VVL-GW-BLU`) — Electric blue feathers. Accent: `#00E5FF`.
  3. `Pink Angel` (SKU: `VVL-GW-PNK`) — Neon pink feathers. Accent: `#FF38B8`.
  4. `USA` (SKU: `VVL-GW-USA`) — Stars and stripes in red, white and blue. Accent: `#4F7CFF`.

### 3.2 Quy tắc Giá theo Gói (Tiered Bundle Pricing)
Áp dụng tự động dựa trên **tổng số lượng vòng cổ** trong gói / giỏ hàng (tính toán lại ở Server):

| Gói Combo | Số lượng | Đơn giá / cái | Tổng giá gói | Giá gốc niêm yết | Tiết kiệm | Quà tặng kèm | Nhãn nổi bật |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- | :--- |
| **1 Collar** | 1 | `$49.99` | `$49.99` | `$79.99` | `$30.00` (38%) | Free Shipping | — |
| **2 Collars** | 2 | `$36.00` | `$72.00` | `$159.98` | `$87.98` (55%) | **Free Goodie Bag** + Free Shipping | `Most popular` |
| **3 Collars** | 3 | `$34.00` | `$102.00` | `$239.97` | `$137.97` (57%) | **Free Goodie Bag** + Free Shipping | `Best value` |
| **4+ Collars** | 4+ | `$32.00` | `$32 × qty` | `$79.99 × qty` | `60%` | **Free Goodie Bag** + Free Shipping | `Squad pack` |

- **Quy tắc Mix-and-Match**: Khi chọn từ 2 vòng trở lên, người dùng chọn thiết kế cánh độc lập cho từng chiếc (`#1`, `#2`, `#3`, `#4`).
- **Quy tắc Quà tặng tự động**: Tổng số lượng vòng cổ trong giỏ `>= 2` tự động mở khóa **1 Free Goodie Bag ($0.00)** kèm trạng thái trực quan trong Cart Drawer & Checkout.

### 3.3 Tiện ích cộng thêm (Order Bumps) & Mã giảm giá (Coupons)
- **Shipping Protection**: `+$4.99` (giá gốc `$5.99`) — Bảo hiểm thất lạc / hư hại khi vận chuyển, đổi mới miễn phí 100%.
- **Priority Processing**: `+$4.99` — Ưu tiên đóng gói & đẩy đơn lên đầu hàng đợi xuất kho trong 24h.
- **Phí vận chuyển**:
  - `Standard Tracked Shipping`: `$0.00` (Miễn phí toàn bộ đơn hàng).
  - `Express Insured Air`: `$9.99` (Giao nhanh ưu tiên).
- **Mã giảm giá mặc định (có thể tạo/tắt trong Admin)**:
  - `VOVELLE10`: Giảm `10%` tổng tiền hàng.
  - `WELCOME5`: Giảm trực tiếp `$5.00` cho đơn từ `$40.00`.
  - `HOLIDAY15`: Giảm `15%` cho đơn từ `$90.00`.

---

## 4. Kiến trúc Dữ liệu (Database Schema — SQLite `data/vovelle.db`)

Hệ thống sử dụng **SQLite ACID (`node:sqlite` trên Node 24)** với chế độ `WAL` và ràng buộc khóa ngoại (`PRAGMA foreign_keys = ON`):

1. **`users`**: `id`, `email` (UNIQUE), `password_hash`, `full_name`, `phone`, `role` (`customer` | `admin`), `default_address_json`, `created_at`
2. **`sessions`**: `token` (PK), `user_id` (FK), `expires_at`, `created_at`
3. **`products`**: `id`, `slug` (UNIQUE), `title`, `subtitle`, `description`, `base_price_cents`, `compare_at_cents`, `rating_avg`, `review_count`, `active`, `created_at`
4. **`product_variants`**: `id`, `product_id` (FK), `sku` (UNIQUE), `name` (`Red Devil`...), `tagline`, `accent_hex`, `image_url`, `stock_qty`, `sort_order`
5. **`carts`**: `id` (cookie cart ID), `user_id` (nullable FK), `shipping_protection` (0/1), `priority_processing` (0/1), `coupon_code`, `updated_at`
6. **`cart_items`**: `id`, `cart_id` (FK), `product_id` (FK), `variant_id` (FK), `quantity`
7. **`orders`**: `id`, `order_number` (UNIQUE `VVL-2026-XXXXX`), `tracking_code`, `user_id` (nullable FK), `customer_email`, `customer_name`, `customer_phone`, `shipping_address_json`, `shipping_method`, `payment_method`, `payment_last4`, `status` (`PENDING` | `PROCESSING` | `PACKED` | `SHIPPED` | `DELIVERED` | `CANCELLED`), `subtotal_cents`, `bundle_discount_cents`, `coupon_code`, `coupon_discount_cents`, `shipping_protection_cents`, `priority_processing_cents`, `shipping_cents`, `total_cents`, `free_goodie_bag` (0/1), `timeline_json`, `created_at`, `updated_at`
8. **`order_items`**: `id`, `order_id` (FK), `product_id`, `variant_id`, `product_title`, `variant_name`, `variant_image`, `unit_price_cents`, `quantity`
9. **`reviews`**: `id`, `product_id` (FK), `author_name`, `dog_breed`, `variant_name`, `rating` (1–5), `title`, `body`, `verified_purchase` (0/1), `approved` (0/1), `created_at`
10. **`coupons`**: `id`, `code` (UNIQUE), `type` (`percent` | `fixed`), `value`, `min_order_cents`, `active`, `usage_count`, `created_at`
11. **`contact_messages`**: `id`, `name`, `email`, `phone`, `comment`, `status` (`NEW` | `REPLIED` | `ARCHIVED`), `created_at`
12. **`newsletter_subscribers`**: `id`, `email` (UNIQUE), `subscribed_at`
13. **`chat_sessions`**: `id` (PK), `customer_name`, `customer_email`, `order_number`, `status` (`OPEN` | `RESOLVED`), `unread_admin`, `unread_customer`, `last_message_preview`, `last_message_at`, `created_at`
14. **`chat_messages`**: `id`, `session_id` (FK), `sender_role` (`customer` | `admin` | `system`), `sender_name`, `body`, `created_at`
*(Bảng `orders` bổ sung các cột vận hành: `carrier`, `admin_note`, `approved_at`, `shipped_at`; hỗ trợ cả Netlify Managed PostgreSQL và SQLite cục bộ.)*

---

## 5. Danh mục REST API Contracts

| Nhóm | Method & Endpoint | Chức năng |
| :--- | :--- | :--- |
| **Storefront** | `GET /api/products` | Trả về sản phẩm, 4 biến thể, tồn kho, bảng giá bundle |
| | `GET /api/products/[slug]` | Chi tiết sản phẩm + reviews đã duyệt + specs |
| | `GET /api/search?q=...` | Tìm kiếm thời gian thực theo sản phẩm, mẫu cánh, FAQ, chính sách |
| **Cart** | `GET /api/cart` | Lấy giỏ hàng hiện tại kèm tính toán giá chuẩn từ server |
| | `POST /api/cart/items` | Thêm 1 chiếc hoặc 1 gói bundle nhiều màu (mix-and-match) + add-ons |
| | `PATCH /api/cart/items/[id]` | Cập nhật số lượng item |
| | `DELETE /api/cart/items/[id]` | Xóa item khỏi giỏ |
| | `PATCH /api/cart/options` | Bật/tắt `shippingProtection`, `priorityProcessing`, áp dụng/gỡ `couponCode` |
| **Checkout & Orders** | `POST /api/checkout` | Validate dữ liệu, tính lại giá server, trừ tồn kho (transaction), tạo đơn hàng & xóa giỏ |
| | `GET /api/orders/[orderNumber]` | Chi tiết hóa đơn & trạng thái đơn (theo order number + email hoặc phiên đăng nhập) |
| | `GET /api/orders/track?orderNumber=...&email=...` | Tra cứu hành trình vận đơn công khai |
| **Customer Auth** | `POST /api/auth/register` | Đăng ký tài khoản mới + cấp session cookie `HttpOnly` |
| | `POST /api/auth/login` | Đăng nhập xác thực mật khẩu `scrypt` |
| | `POST /api/auth/logout` | Xóa phiên đăng nhập |
| | `GET /api/auth/me` | Lấy thông tin người dùng hiện tại + danh sách đơn hàng đã mua |
| **Engagement** | `GET /api/reviews` · `POST /api/reviews` | Lấy & gửi đánh giá khách hàng mới |
| | `POST /api/contact` | Lưu liên hệ khách hàng vào DB |
| | `POST /api/newsletter` | Lưu email đăng ký nhận mẫu cánh mới (chống trùng lặp) |
| **Admin Portal** | `GET /api/admin/overview` | Thống kê doanh thu, số đơn, AOV, tin nhắn, subscribers |
| | `GET /api/admin/orders` · `PATCH /api/admin/orders/[id]` | Xem & cập nhật trạng thái đơn, mã vận đơn, timeline |
| | `PATCH /api/admin/variants/[id]` | Cập nhật tồn kho mẫu cánh |
| | `GET /api/admin/reviews` · `PATCH /api/admin/reviews/[id]` | Duyệt / ẩn đánh giá khách hàng |
| | `GET /api/admin/coupons` · `POST /api/admin/coupons` · `PATCH /api/admin/coupons/[id]` | Quản lý mã khuyến mãi |
| | `GET /api/admin/messages` · `PATCH /api/admin/messages/[id]` | Xem & đánh dấu đã xử lý hộp thư liên hệ |

---

## 6. Tài khoản Quản trị & Bảo mật
- **Admin Portal**: `/admin` (ẩn hoàn toàn khỏi Navbar & Footer công khai; Admin đăng nhập bình thường qua `/account` bằng tài khoản có `role = 'admin'`).
- **Thông tin đăng nhập & khóa mã hóa**: Cấu hình qua biến môi trường server (`SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `PAYMENT_SETTINGS_SECRET`) — **không bao giờ lưu mật khẩu thật hoặc thông tin tài khoản thanh toán trong source code hay Git**.
- **Demo Tracking Order**: `VVL-2026-88421` — tra cứu công khai có tự động che mờ PII (`sanitizePublicOrder`) nếu chưa xác thực chủ đơn.
