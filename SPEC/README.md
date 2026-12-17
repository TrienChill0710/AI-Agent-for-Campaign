# MakeIt — Kho đặc tả tính năng (`SPEC/`)

Thư mục `SPEC/` là nguồn lưu trữ duy nhất cho toàn bộ tài liệu đặc tả tính năng (nghiệp vụ, luồng người dùng, giao diện, quy tắc kiểm tra và các quyết định nghiệp vụ) của MakeIt. Cấu trúc cây trong thư mục này đồng bộ 1:1 với bản đồ tính năng tại [FEATURE-MAP.md](../FEATURE-MAP.md).

Trạng thái tài liệu gồm hai mức:
- `production`: đặc tả của tính năng đã triển khai.
- `ready-for-dev`: đặc tả của tính năng đang chuẩn bị triển khai.

## Cấu trúc cây đặc tả trong `SPEC/`

```text
SPEC/
├── README.md                                  # Chỉ mục tổng quan SPEC/
├── templates/                                 # Bộ mẫu chuẩn tài liệu đặc tả
│
├── store-setup/                               # Module 1: Store Setup, Settings & Billing
│   ├── overview.md                            # [production / ready-for-dev] Tổng quan Store Setup & 1.1 Onboarding
│   ├── billing-and-pricing/product-spec.md    # [production] 1.2 Subscription & Billing
│   ├── general-settings/product-spec.md       # [ready-for-dev] 1.3 Settings (Printfile Output, Integrations, Developer, Scope)
│   ├── storage-management/product-spec.md     # [ready-for-dev] 1.4 Printfile Storage & Quota Management
│   └── multi-store-sync/product-spec.md       # [ready-for-dev] 1.5 Multi-Store Connection & Resource Sync
│
├── assets/                                    # Module 2: Asset Libraries
│   ├── overview.md                            # [production] Tổng quan Assets
│   ├── clipart/product-spec.md                # [production] Clipart Library
│   ├── vector/product-spec.md                 # [production] Vector Library
│   ├── font/product-spec.md                   # [production] Font Library
│   ├── pattern/product-spec.md                # [production] Pattern Library
│   ├── color/product-spec.md                  # [production] Color Collection Library
│   ├── character/product-spec.md              # [production] Character Library
│   └── thumbnail/product-spec.md              # [production] Quy tắc hiển thị Thumbnail dùng chung
│
├── artwork/                                   # Module 3: Artwork Library & Editor
│   ├── overview.md                            # [production] Concept Artwork
│   ├── manage-artwork/product-spec.md         # [production] Quản lý Thư viện Artwork & Folder
│   ├── create-artwork/product-spec.md         # [production] Tạo Artwork
│   ├── layout-and-page/
│   │   ├── pages/product-spec.md              # [production] Pages (Multi-Page)
│   │   └── layout/product-spec.md             # [production] Layouts & Layout Mask
│   ├── layer-panel-and-mask/product-spec.md   # [production] Layer Panel
│   │   ├── shared-layer/product-spec.md       # [production] Shared Layer
│   │   └── multiple-layer-behavior/product-spec.md  # [production] Multiple Layer Behavior
│   ├── character/product-spec.md              # [production] Character Library trong Editor
│   ├── elements/                              # [production / ready-for-dev] Toàn bộ Elements
│   │   ├── overview.md                        # Tổng quan Elements (Core + 9 Personalize Elements)
│   │   ├── text/
│   │   │   ├── textbox/product-spec.md        # [production] Textbox
│   │   │   └── special-text/product-spec.md   # [production] Special Text
│   │   ├── image/
│   │   │   ├── image-placeholder/product-spec.md  # [production / ready-for-dev] Image Placeholder
│   │   │   └── dynamic-image/product-spec.md      # [production] Dynamic Image
│   │   ├── vector/
│   │   │   ├── vector-placeholder/product-spec.md # [production / ready-for-dev] Vector Placeholder
│   │   │   └── dynamic-vector/product-spec.md     # [production] Dynamic Vector
│   │   ├── starmap/product-spec.md            # [production / ready-for-dev] Star Map
│   │   ├── crossword/product-spec.md          # [production / ready-for-dev] Crossword
│   │   ├── qr-code/product-spec.md            # [ready-for-dev] QR Code
│   │   ├── word-search/product-spec.md        # [ready-for-dev] Word Search
│   │   ├── word-cloud/product-spec.md         # [ready-for-dev] Word Cloud
│   │   ├── calendar/product-spec.md           # [ready-for-dev] Calendar
│   │   ├── spotify/product-spec.md            # [ready-for-dev] Spotify
│   │   ├── moonphase/product-spec.md          # [ready-for-dev] Moonphase
│   │   └── map/product-spec.md                # [ready-for-dev] Map
│   ├── personalization-plugins/product-spec.md # [ready-for-dev] Personalization Plugin Platform
│   └── ai-assisted-setup/product-spec.md       # [ready-for-dev] AI-Assisted Artwork & Layout Setup
│
├── mockup/                                    # Module 4: Mockup Library & Editor
│   ├── overview.md                            # [production] Tổng quan Mockup Library & Editor
│   ├── library-and-upload/product-spec.md     # [production] 4.1 Mockup Library, Upload & Templates
│   ├── canvas-and-print-area/product-spec.md  # [production] 4.2 Multi-Print Area & Canvas Editor
│   ├── masking/product-spec.md                # [production] 4.3 Masking (Shape, Image, PSD)
│   ├── transform-tools/product-spec.md        # [production] 4.4 Biến đổi phối cảnh (Skew, Perspective, Warp)
│   ├── live-test-preview/product-spec.md      # [production] 4.5 Kiểm tra trực tiếp cùng Artwork (Live Test)
│   ├── flows-and-analysis/                    # Tài liệu phân tích chi tiết luồng & giao diện
│   └── edge-cases/                            # Tài liệu các trường hợp biên của Mockup Editor
│
├── campaign/                                  # Module 5: Campaign & Option Set
│   ├── overview.md                            # [production / ready-for-dev] Tổng quan, Quản lý & Xuất bản Campaign
│   ├── step1/product-spec.md                  # [production / ready-for-dev] Step 1: Add Artwork & Mockup
│   ├── step2/product-spec.md                  # [production / ready-for-dev] Step 2: Shopify Products & Variant Linking
│   ├── step3-option-set/product-spec.md       # [production / ready-for-dev] Step 3: Option Set, Multi-Page & Logic
│   └── scenario/product-spec.md               # [ready-for-dev] Tự động sinh Scenario từ Artwork
│
├── storefront/                                # Module 6: Storefront (Settings & Widget)
│   ├── overview.md                            # [production / ready-for-dev] Tổng quan Storefront (2 mảng Settings & Widget)
│   ├── settings/                              # 6.1 Storefront Settings (Admin MakeIt)
│   │   ├── overview.md                        # [production / ready-for-dev] Quản lý đa cửa hàng, Theme & Template
│   │   ├── product-page/product-spec.md       # [production / ready-for-dev] Thiết lập Product Page (Global, Preview, Option, CTA)
│   │   └── cart-page/product-spec.md          # [ready-for-dev] Thiết lập Cart Page (Progressive Disclosure & Validate Gate)
│   └── widget/                                # 6.2 Storefront Widget (Storefront thực tế)
│       ├── overview.md                        # [ready-for-dev] Tổng quan Storefront Widget & ánh xạ từ Admin Settings
│       ├── product-page/product-spec.md       # [ready-for-dev] Product Page Widget & Live Preview (Mobile & Desktop)
│       └── cart-page/product-spec.md          # [ready-for-dev] Cart Page Personalization Editing (Trải nghiệm Buyer)
│
└── orders/                                    # Module 7: Orders & Printfile Fulfillment
    └── product-spec.md                        # [production / ready-for-dev] Quản lý đơn hàng & Async Printfile
```

## Tài liệu nền tảng liên quan

- [Bản đồ tính năng sản phẩm (FEATURE-MAP.md)](../FEATURE-MAP.md)
- [Tổng quan sản phẩm (PRODUCT.md)](../PRODUCT.md)
- [Từ điển thuật ngữ nghiệp vụ (CONTEXT.md)](../CONTEXT.md)
- [Mô hình miền và vòng đời (DOMAIN-MODEL.md)](../DOMAIN-MODEL.md)
- [Hành trình Seller và Buyer (USER-JOURNEYS.md)](../USER-JOURNEYS.md)
- [Hệ thống thiết kế (DESIGN.md)](../DESIGN.md)
- [Tài nguyên và liên kết thiết kế (RESOURCES/README.md)](../RESOURCES/README.md)
