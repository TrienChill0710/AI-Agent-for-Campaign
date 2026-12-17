# Prototype — Storefront Cart (`SPEC/storefront/cart-editing/`)

> **Status:** `ready-for-dev`

## 1. Hiện trạng triển khai trên `FE-build` & `BE-build`

- **Giao diện cấu hình & Khung mô phỏng cho Seller (Đã build trên `FE-build`):**
  - Đường dẫn mở trên ứng dụng: `/storefront-settings` → chọn tab **`Cart page`**.
  - Các thành phần đã hoàn thiện trong codebase (`FE-build/src/components/storefront-settings/cart/`):
    - `CartSettingsContent.tsx` & `CartSettingsSidebar.tsx`: Bảng điều khiển bên trái với công tắc `Show Edit Button` (mở rộng biểu mẫu theo cơ chế Progressive Disclosure), chọn `Editor layout` (`Desktop: Modal`, `Mobile: Modal | Bottom sheet`), chọn `Edit button placement` (`Auto` | `Manual` kèm CSS Selector, vị trí `Above/Below/Left/Right` và nút `Validate`), cùng 3 ô nhập `Text labels`.
    - `CartPreviewPane.tsx`, `CartEditorPreview.tsx`, `CartLineItemMock.tsx`, `CartSummaryMock.tsx`: Khung mô phỏng trực tiếp trang giỏ hàng bên phải, hỗ trợ chuyển đổi Desktop / Mobile, khoanh vùng sáng (`HighlightRingFrame`) khi di chuột vào cài đặt, kiểm chứng CSS Selector trực tiếp trên DOM preview (`useCartAnchorValidation`) và mô phỏng hộp thoại `Modal` / `Bottom sheet`.
- **Phần Backend API & Storefront Theme Extension Runtime (`status: ready-for-dev`):**
  - Hiện tại bản nháp tab `Cart page` được quản lý ở client qua `useCartSettingsDraft.ts` (nút `Save` trên Header khi ở tab `Cart page` đang khóa tạm với lý do `CART_SAVE_DISABLED_REASON` cho tới khi nối endpoint Backend).
  - Các hạng mục sẵn sàng để phát triển tiếp (`ready-for-dev`):
    1. Mở rộng `BE-build/src/modules/storefront-settings` để hỗ trợ lưu/đọc bản ghi `page = 'cart'`.
    2. Xây dựng Storefront Theme App Extension & runtime script chèn nút `Edit personalization` và mở trình chỉnh sửa `Modal` / `Bottom sheet` thật trên trang `/cart` của Shopify theo đúng [`business-rules-and-buyer-flow.md`](business-rules-and-buyer-flow.md).

## 2. Tài liệu đối chiếu

- Đặc tả sản phẩm: [`product-spec.md`](product-spec.md)
- Quy tắc nghiệp vụ & luồng Buyer: [`business-rules-and-buyer-flow.md`](business-rules-and-buyer-flow.md)
- Hồ sơ bàn giao thiết kế: [`design-handoff.md`](design-handoff.md)
- Cài đặt trang sản phẩm (`status: production`): [`SPEC/storefront/product-page-settings/`](../../settings/product-page/product-spec.md)
