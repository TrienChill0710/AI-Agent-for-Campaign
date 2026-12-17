# RESEARCH: Customily Element Types — Full Reference for MakeIt

> **Last updated:** 2026-06-24 | **Version:** 2.0
> **Status:** Research Complete — verified against Customily Help Center (live pages)
> **Maintained by:** BA
> **Source:** Customily Help Center (primary, all pages verified via direct extraction)

---

## 0. Mục đích tài liệu

Tài liệu này là bản research **đầy đủ và chính xác** về tất cả element types trong Customily Design Studio — nguồn gốc của các thuật ngữ mà MakeIt đang kế thừa. Mục tiêu: cung cấp thông tin chuẩn xác để team UIUX viết Product Specs cho tính năng cấu hình element types trong Artwork Editor.

**Phạm vi:**
- ✅ Định nghĩa & business semantics của tất cả element types (focus Dynamic Vector & Vector Placeholder)
- ✅ Seller workflow — cách seller thêm & cấu hình từng element type
- ✅ Buyer experience — cách buyer tương tác trên storefront
- ✅ Properties panel — các cấu hình khả thi cho từng element type
- ✅ Mapping sang Option Set (buyer-facing options) qua Functions
- ✅ Visual representation trên canvas
- ✅ File format support & constraints
- ✅ PSD/Canva Import — auto-detect & override rules
- ✅ Các element types khác (Map, Star Map, Curved Text)
- ❌ Không cover: chi tiết kỹ thuật render pipeline, API schema

---

## 1. Tổng quan: Customily Design Studio Elements

Customily Design Studio có **8 element types** (theo help center):

| # | Element Type | Category trong Help Center | Mô tả ngắn |
|---|---|---|---|
| 1 | **Text box** | Text elements | Buyer nhập text tùy chỉnh |
| 2 | **Curved text** | Text elements | Buyer nhập text theo đường cong (circle/ellipse) |
| 3 | **Dynamic vector (clipart)** | Dynamic elements | Seller pre-set vector graphics; buyer chọn từ options |
| 4 | **Dynamic image (clipart)** | Dynamic elements | Seller pre-set images; buyer chọn từ options |
| 5 | **Vector placeholder** | Shopper uploads (placeholders) | Buyer upload vector file của mình |
| 6 | **Image placeholder** | Shopper uploads (placeholders) | Buyer upload image của mình |
| 7 | **Map** | Special elements | Map tương tác dựa trên location |
| 8 | **Star map** | Special elements | Star map dựa trên location + date |

> **MakeIt hiện có 6 element types trong dropdown:** [Select Element Type], Dynamic Vector, Vector Placeholder, Text, Dynamic Image, Image Placeholder. Curved Text, Map, Star Map chưa có trong MakeIt MVP.

---

## 2. Dynamic Vector — Chi tiết đầy đủ

> **Source:** https://help.customily.com/articles/6257837115-dynamic-vector

### 2.1 Định nghĩa chính xác (từ Customily)

> *"Dynamic Vectors are places where you can add pre-set vectors to your designs. It can be a single vector or a collection of vectors for customers to choose from, that is why they are dynamic!"*

**Tóm tắt:** Dynamic Vector là container trên canvas nơi **seller** pre-set một hoặc nhiều vector graphics. Buyer **không upload** — buyer **chọn** từ các vector options mà seller đã cấu hình sẵn.

### 2.2 How It Works (nguyên văn Customily)

When you add a Dynamic Vector to your design:
- Shoppers see a pre-set vector or a list of vector options to choose from.
- If you've uploaded multiple vectors, shoppers can switch between them by selecting from a product option (like dropdowns or swatches). Only one vector will show at a time — whichever one matches their selection.
- You define the position, size, and behavior of the vector; shoppers don't upload or modify the artwork.
- If **multiple color options are added**, shoppers will see options to pick from them.
- If **Movable Vector** is enabled, shoppers can also reposition or resize the vector within the area you define.

### 2.3 File Format

| Format | Support | Note |
|---|---|---|
| **EPS** | ✅ (duy nhất) | *"The file type supported by dynamic vectors is EPS. Make sure the EPS files you upload into the dynamic vector are composed of vector elements. If your EPS file has image elements inside (like PNGs or JPGs) or text elements (with font information) we recommend transforming everything to curves before uploading to Customily."* |
| SVG | ❌ | Không được hỗ trợ cho Dynamic Vector |
| PDF | ❌ | Không được hỗ trợ cho Dynamic Vector |

> **Customily recommendation:** *"If you are unsure whether to use dynamic images or dynamic vectors, we recommend using images, as they load faster on previews."*

### 2.4 Seller Workflow

1. Click **Dynamic Vector button** trên Design Studio toolbar
2. Element xuất hiện trên canvas với dashed line border
3. Mỗi Dynamic Vector có **Name** (editable) và **Unique ID** (auto-generated)
4. Seller add vector options bằng 2 cách:
   - **Manual upload:** Click "+ Add Vector Option" → upload EPS file(s)
   - **Vector Library:** Click "Pick Library" → chọn từ Vector Library đã tạo sẵn
5. Seller có thể:
   - **Delete** vector option (🗑 icon)
   - **Edit** vector option (✏ icon — upload file mới thay thế)
   - **Reorder** vector options (drag & drop dots bên trái)
6. Cấu hình Vector Mode, Transform, Vector Behavior
7. Save → auto-generate Option Set

> **Important:** *"Vectors uploaded into the dynamic vector will be set to fit the dynamic vector area. So we always recommend uploading vectors with the same or very similar sizes, to avoid unwanted changes in size when switching between vector options."*

### 2.5 Properties / Configuration Options

#### 2.5.1 General
| Property | Description |
|---|---|
| **Name** | Tên element, editable |
| **Unique ID** | ID duy nhất để map với Function trong Option Set |

#### 2.5.2 Transform Toolbox
| Property | Description |
|---|---|
| Position | X, Y coordinates |
| Rotation | Degrees |
| Size | Width, Height |
| Flip | Horizontal / Vertical |
| Order | Z-index (front/back) |

> ⚠️ *"Transforming the dynamic vector will transform all the vectors it contains inside. So if for example, you rotate the dynamic vector element, all vectors inside it will be rotated. If you want to transform one vector option only, you should edit the vector before uploading it into the dynamic vector element."*

#### 2.5.3 Vector Options (Content)
| Property | Description |
|---|---|
| **+ Add Vector Option** | Upload EPS file(s) manually |
| **Pick Library** | Select from Vector Library |
| **Delete** (🗑) | Remove a vector option |
| **Edit** (✏) | Replace vector option with new EPS |
| **Reorder** (drag dots) | Change order of vector options |

#### 2.5.4 Vector Mode (Color)
| Mode | Description |
|---|---|
| **Full Color** | *"Vectors in full-color mode will remain exactly as you uploaded them. This is the standard mode for vectors."* |
| **Single Color** | *"This converts the vector into a solid color silhouette. It's ideal for laser cutting, engraving, or simple monogram-style designs. You can define which color is used, or allow the shopper to choose from a list of color options."* |

Color configuration:
- Color picker with Hex, RGB-A, or CMYK-A values
- Alpha (transparency) slider
- Multiple color options via **+ Add color option** or **Color Library**
- *"Keep in mind the single color will be applied to all the vector options on your dynamic vector."*

#### 2.5.5 Vector Behavior
| Property | Description |
|---|---|
| **Allow moving vector bounding box** | Toggle — khi enable, buyer có thể click & drag vector trong bounding box đỏ |

> *"Once enabled: The dynamic vector bounding box turns red, showing the area within which the customer can move the vector. This red area defines the limits — the customer won't be able to drag the vector outside of it. If you want to make the area bigger, just resize the vector placeholder on the canvas or with the tool box."*

### 2.6 Buyer Experience

| Scenario | Buyer sees | Buyer action |
|---|---|---|
| 1 vector (fixed) | Fixed graphic trên sản phẩm | Không tương tác |
| Multiple vectors | Dropdown hoặc Swatch option | Chọn 1 vector từ list → preview cập nhật |
| Single Color + color options | Color Swatch option | Chọn màu → vector đổi sang màu đó |
| Allow moving enabled | Có thể drag vector trong bounding box | Click & drag để reposition |

### 2.7 Use Cases (từ Customily)

- *"if you want to add a fixed graphic to your design (like a nice quote, or a frame) you can add it as a dynamic vector"*
- *"if you want to give customers clipart options to choose from (like choosing quotes, or logos) you can upload all those options into a dynamic vector"*
- *"if you want to add a mask to your designs (to give it a cool shape) you can upload it into a dynamic vector"*

### 2.8 Visual Representation

- **Dashed line** border trên canvas
- Hiển thị vector được chọn bên trong
- Nếu nhiều vectors: chỉ hiển thị 1 tại 1 thời điểm
- Bounding box **đỏ** khi "Allow moving" được enable

### 2.9 Option Set Mapping

| Scenario | Auto-generated Option Type | Function Type |
|---|---|---|
| Multiple vectors | Dropdown / Swatch | **Dynamic Vector** |
| Single Color + colors | Color Swatch | **Dynamic Vector Color** |
| 1 vector only (fixed) | Không tạo option | N/A |

> **Dynamic Vector Function detail:** *"This function executes the change of a dynamic vector in the preview. The changes will always be between the different options available in the dynamic vector element. It is used with dropdowns and swatch options."* — Function connects via **Personalizable Element ID** (Unique ID của Dynamic Vector element). Vector position = dynamic vector option (1, 2, 3...).

---

## 3. Vector Placeholder — Chi tiết đầy đủ

> **Source:** https://help.customily.com/articles/2935892575-vector-placeholder

### 3.1 Định nghĩa chính xác (từ Customily)

> *"Vector placeholders are places where customers can upload their own vectors. A vector placeholder sets the boundaries where the vector will be uploaded, and is represented on the canvas by a dashed line. You can format vector placeholders in many ways to give customers further options."*

**Tóm tắt:** Vector Placeholder là container trên canvas nơi **buyer upload vector file của chính họ**. Seller chỉ định nghĩa boundaries và behavior — không cung cấp nội dung.

### 3.2 How It Works (nguyên văn Customily)

When you add a Vector placeholder to your design:
- Shoppers will be able to upload their own vectors (PDF, SVG, EPS).
- The vector appears inside the placeholder you set on the design.
- You control the shape, position, and size of the placeholder.
- Shoppers are able to move the vector **inside** the placeholder.
- If **multiple color options are added**, shoppers will see options to pick from them.

> *"Shoppers can upload one vector per placeholder."*

### 3.3 File Format

| Format | Support | Note |
|---|---|---|
| **PDF** | ✅ | Vector PDF |
| **SVG** | ✅ | SVG vector |
| **EPS** | ✅ | EPS vector |
| PNG/JPG | ❌ | *"If you want customers to upload other formats, such as PNG or other images, check image placeholders."* |

> **1 vector per placeholder** — buyer chỉ upload được 1 file cho 1 placeholder.

### 3.4 Seller Workflow

1. Click **Vector Placeholder button** trên Design Studio toolbar
2. Element xuất hiện trên canvas với dashed line border
3. Mỗi Vector Placeholder có **Name** (editable) và **Unique ID** (auto-generated)
4. Seller cấu hình:
   - Transform (position, size, rotation, flip, order)
   - Vector Behavior (Fit/Fill, Rotation Lock)
   - Vector Mode (Full Color / Single Color + color options)
5. Seller có thể test bằng **"Try with a SVG, EPS, or PDF"** button
6. Save → auto-generate Option Set với File Upload option

### 3.5 Properties / Configuration Options

#### 3.5.1 General
| Property | Description |
|---|---|
| **Name** | Tên element, editable |
| **Unique ID** | ID duy nhất để map với Function |

#### 3.5.2 Transform Toolbox
| Property | Description |
|---|---|
| Position | X, Y coordinates |
| Rotation | Degrees |
| Size | Width, Height |
| Flip | Horizontal / Vertical |
| Order | Z-index (front/back) |

#### 3.5.3 Vector Behavior Toolbox
| Property | Description | Default |
|---|---|---|
| **Fit / Fill** | *"By default, customer-uploaded vectors are set to fit the placeholder. If you'd like the vector to cover the entire placeholder, then you should enable the fill checkbox. When vectors fill the placeholder, they are resized (proportionally) to occupy the entire placeholder."* | Fit |
| **90 Degree Rotation Lock** | *"By default, customer-uploaded vectors can be rotated freely inside the placeholder. If you want customers only to be able to rotate it in 90° increments, then you should enable the 90 Degree Rotation Lock checkbox."* | Free rotation |

#### 3.5.4 Vector Mode Toolbox
| Mode | Description |
|---|---|
| **Full Color** | *"This will display the uploaded vector exactly as it was designed, with all its original colors and details. Best for detailed logos, multicolor artwork, or designs that must preserve branding."* |
| **Single Color** | *"This converts the vector into a solid color silhouette. It's ideal for laser cutting, engraving, or simple monogram-style designs. You can define which color is used, or allow the shopper to choose from a list of color options."* |

Color configuration:
- Color swatch with Hex, RGB-A, or CMYK-A values
- Alpha (transparency) slider
- Multiple color options via **+ Add color option** or **Color Library**

#### 3.5.5 Test Tool
| Property | Description |
|---|---|
| **Try with a SVG, EPS, or PDF** | *"At any moment while configuring your vector placeholder, you can test how it will look on your design, by clicking Try with a SVG, EPS, or PDF button. This is just for you to test, whatever vector you upload there won't be saved, and won't be visible to your customers ever."* |

> **Test mode interaction:** *"Once you upload a vector, you can also move it around and resize it as your customers would. To do that, double-click the vector placeholder on the workspace until its boundaries turn red, and only the uploaded vector is highlighted in blue. Then, you will be 'acting as your customer' who will be able to move the vector around inside the placeholder. To exit this mode, click anywhere outside the placeholder."*

### 3.6 Buyer Experience

| Scenario | Buyer sees | Buyer action |
|---|---|---|
| Vector upload | File Upload field | Upload PDF/SVG/EPS → preview hiển thị vector |
| Move vector | Có thể drag trong placeholder | Click & drag để reposition |
| Single Color + colors | Color Swatch option | Chọn màu → vector đổi màu |

### 3.7 Use Cases

- Logo upload (công ty, cá nhân, đội nhóm)
- Custom artwork upload
- Monogram/initial upload (kết hợp Single Color mode)
- Team/club logo upload

### 3.8 Visual Representation

- **Dashed line** border trên canvas
- Trống cho đến khi buyer upload (hoặc seller test)
- Test mode: double-click → boundary đỏ, vector xanh → seller "act as customer"

### 3.9 Option Set Mapping

| Scenario | Auto-generated Option Type | Function Type |
|---|---|---|
| Vector upload | **Vector Upload** (File Upload option type) | **Vector Upload** |
| Single Color + colors | Color Swatch | *(color function)* |

---

## 4. So sánh: Dynamic Vector vs Vector Placeholder

| Dimension | Dynamic Vector | Vector Placeholder |
|---|---|---|
| **Ai cung cấp nội dung** | **Seller** pre-set vector graphics | **Buyer** upload vector của mình |
| **Buyer interaction** | Chọn từ pre-set options (dropdown/swatch) hoặc xem fixed graphic | Upload file vector (PDF/SVG/EPS) |
| **Buyer có upload?** | ❌ Không | ✅ Có (1 file per placeholder) |
| **Buyer có chọn?** | ✅ Có (nếu nhiều options) | ❌ Không (chỉ upload) |
| **Buyer có move?** | ✅ Nếu seller enable "Allow moving" | ✅ Mặc định có thể move trong placeholder |
| **File format (seller)** | EPS | N/A (seller không upload) |
| **File format (buyer)** | N/A (buyer không upload) | PDF, SVG, EPS |
| **Số lượng content** | 1 hoặc nhiều vector options | Chỉ 1 vector (buyer upload) |
| **Option Type generated** | Dropdown / Swatch | Vector Upload (File Upload) |
| **Function type** | Dynamic Vector / Dynamic Vector Color | Vector Upload |
| **Use case chính** | Clipart selector, fixed decoration, mask | Logo upload, custom artwork upload |
| **Test tool** | Không cần (seller thấy vector trên canvas) | ✅ "Try with SVG/EPS/PDF" |
| **Visual trên canvas** | Dashed line, hiển thị 1 vector tại 1 thời điểm | Dashed line, trống cho đến khi upload |
| **Vector Library support** | ✅ (Pick Library) | ❌ (buyer upload, không dùng library) |
| **Color Mode** | Full Color / Single Color | Full Color / Single Color |
| **Vector Mode áp dụng cho** | Tất cả vector options trong container | Vector buyer upload |

### 4.1 Decision Framework: Khi nào dùng loại nào?

```
Seller cần thêm vector element:
 │
 ├── "Tôi muốn buyer CHỌN từ designs tôi cung cấp"
 │    → DYNAMIC VECTOR
 │    → VD: buyer chọn pet icon từ list, chọn hairstyle từ list
 │
 ├── "Tôi muốn buyer UPLOAD vector của họ"
 │    → VECTOR PLACEHOLDER
 │    → VD: buyer upload logo, upload custom artwork
 │
 └── "Tôi muốn fixed graphic (buyer không tương tác)"
      → DYNAMIC VECTOR (chỉ 1 option, không tạo buyer option)
      → VD: frame, decorative border, fixed quote
```

---

## 5. Dynamic Image & Image Placeholder — Tham chiếu

### 5.1 Dynamic Image (clipart)

> **Source:** https://help.customily.com/articles/3375921582-dynamic-image

**Định nghĩa:** *"Dynamic images are places where you can add pre-set images to your designs. It can be a single image or a collection of images for customers to choose from, that is why they are dynamic!"*

**How It Works:**
- Shoppers see a pre-set image or a list of image options to choose from.
- If you've uploaded multiple images, shoppers can switch between them by selecting from a product option (like dropdowns or swatches). Only one image will show at a time.
- You define the position, size, and behavior of the image; shoppers don't upload or modify the artwork.
- If **Movable Image** is enabled, shoppers can also reposition or resize the image within the area you define.

**File Format:** JPG and PNG only. *"If you want to add vectors to your design check dynamic vectors."*

**Image Options:** Add manually (+Add image option) hoặc từ Image Library (Pick Library). Có thể reorder, delete, edit.

**Transform:** Position, Rotation, Size, Flip, Order. *"Transforming the dynamic image will transform all the images it contains inside."*

**Allow moving:** *"Enabling this option allows shoppers to move the image around within a defined area. The dynamic image bounding box turns red, showing the area within which the customer can move the image."*

**Use Cases:**
- Fixed graphic (quote, frame)
- Clipart options (pet, hairstyle)
- Mask (texture, distressed effect, shape)

**Option Set Mapping:** Dropdown/Swatch → **Dynamic Image** function

> **Customily recommendation:** *"If you are unsure whether to use dynamic images or dynamic vectors, we recommend using images, as they load faster on previews."*

### 5.2 Image Placeholder

> **Source:** https://help.customily.com/articles/8302778120-image-placeholder

**Định nghĩa:** *"Image placeholders are places where shoppers can upload their own pictures. An image placeholder sets the boundaries where the picture will be uploaded and is represented on the canvas by a dashed line."*

**How It Works:**
- Shoppers will be able to upload their own image (JPG, PNG, BMP, HEIC).
- The image appears inside the placeholder you set on the design.
- You control the shape, position, and size of the placeholder.
- Shoppers are able to move the image **inside** the placeholder.
- You can automatically apply filters, remove the background, cut out faces, to whatever image the shopper uploads.

**File Format:** JPG, PNG, BMP, HEIC. *"If you want customers to upload other formats, such as PDF or Vectors, check vector placeholders."*

**Image Behavior:**
| Property | Description |
|---|---|
| **Image Type** | Full Color (default), Greyscale (B&W), Single Color (image tracing → vector silhouette with color options) |
| **Add a mask** | Upload JPG mask (black shape on white background, ≥1000x1000px) |
| **Fit / Fill** | Fit (default) or Fill (cover toàn bộ placeholder proportionally) |
| **Limit image size to placeholder** | Khi enable với Fill: buyer không thể để blank space |
| **Rotation Lock** | 90° increments only |
| **Text to image with OpenAI** | Buyer nhập prompt → AI generate image (cần OpenAI account) |

**AI Filters & Effects:**
- **Tools:** Remove Background, Blur Background, Face Cut Out, Enhance Photo Quality
- **Style Modifiers:** Pencil Drawing, Watercolor, Sepia/Invert, Anime, Cartoon, Cyberpunk, 3D Art, Retro, Whimsical, Renaissance...
- **Custom Prompts:** AI generation via Gemini, OpenAI, or OpenRouter

**Outline (Stroke):** Width + Color cho outline quanh ảnh buyer upload.

**Test Tool:** "Try with an image" button. Double-click để "act as shopper" — move/resize ảnh trong placeholder.

**Option Set Mapping:** Image Upload (File Upload) → **Image Upload** function; Color options → **Image Color** function

---

## 6. Text Box & Curved Text — Tham chiếu

### 6.1 Text Box

> **Source:** https://help.customily.com/articles/17878483906715-text-box

**Định nghĩa:** *"Text boxes are places where customers can type their own custom text. The box sets the boundaries where text can be typed, and is represented on the canvas by a dashed line around the text."*

**How It Works:**
- Shoppers see a text input to type custom text.
- As they type, their custom text appears live in the design preview.
- You control the font, size, color, alignment, and styling.
- If multiple font or color options are added, shoppers will see options to pick from them.
- You can add a shadow and control its offset setting, angle, and color.
- If Movable Text is enabled, shoppers can also reposition or resize the text within the area you define.

**Character Toolbox:**
| Property | Description |
|---|---|
| **Font Option** | 1 hoặc nhiều fonts (manual add hoặc Font Library) |
| **Font Size** | Min/Max range (pts) — text tự resize khi dài hơn box |
| **Alignment** | Horizontal: Left/Center/Right/Justified; Vertical: Top/Center/Bottom |
| **Tracking** | Character spacing (%) |
| **Line Spacing** | Leading (%) |
| **Automatic Multiline** | Tự động xuống dòng khi text chạm boundary |
| **All Caps** | Force uppercase |
| **Vertical Text** | Text direction dọc |

**Color Toolbox:**
| Property | Description |
|---|---|
| **Fill Color** | Solid / Gradient / Alternating colors; Hex, RGB-A, CMYK-A + Alpha |
| **Stroke** | Width + Color (độc lập với fill) |
| **Patterns & Textures** | Pre-defined patterns hoặc upload custom (metallic, watercolor, glitter...) |

**Shadow Toolbox:** Color + Offset + Angle

**Advanced Toolbox (Templates only):**
| Property | Description |
|---|---|
| **Prefix / Suffix** | Fixed text before/after buyer text |
| **Allow Movable Text** | Buyer drag text trong bounding box đỏ |
| **Use text as mask** | Text cắt qua image layer bên dưới |
| **Autofill** | Order Number hoặc File Name (không visible cho buyer, chỉ trong print file) |

**Option Set Mapping:**
| Function | Option Type |
|---|---|
| **Text** | Text Input |
| **Text Color** | Color Swatch / Color Picker |
| **Text Outline Color** | Color Swatch |
| **Font Type** | Dropdown / Swatch |

### 6.2 Curved Text

> **Source:** https://help.customily.com/articles/16195518018971-curved-text

**Định nghĩa:** *"Curved texts are places where customers can type their own custom text along a curve. The curved text sets the path and boundaries where text can be typed, and is represented on the canvas by a circle or ellipse with the text on it."*

**Key differences from Text Box:**
- Text follows a curved path (circle/ellipse)
- **Text String length:** Start/End markers giới hạn đoạn path text có thể chạy
- **Text Side:** Concave hoặc convex side của path
- Font size range (Min/Max) — tự resize
- Alignment, Tracking, All Caps
- Fill Color + Stroke (multiple options)
- Prefix / Suffix
- Test bằng "Type to try the text box"

---

## 7. Map & Star Map — Tham chiếu

### 7.1 Map

> **Source:** https://help.customily.com/articles/16195841828891

**Định nghĩa:** Map element cho phép buyer search location → hiển thị map trên sản phẩm.

**Properties:**
- Initial location (city, country, address)
- Map styles (multiple — buyer chọn)
- Zoom level
- Map markers

**Option Set Mapping:**
| Function | Option Type |
|---|---|
| **Map Search** | Map (location search field + popup map) |
| **Map Style** | Dropdown / Swatch |

### 7.2 Star Map

> **Source:** https://help.customily.com/articles/16196151019291-star-map

**Định nghĩa:** *"With custom star maps, you can let customers immortalize a special place and moment in time. By choosing a location and a date, the star map will show how the sky looked on that exact occasion."*

**How It Works:**
- Shoppers select a date and location, and the sky map updates automatically.
- The map shows the position of stars and constellations from that moment.
- You customize the style, size labels and layout of the map.
- If multiple style options are added, shoppers will see options to pick from them.

**Star Map Behavior Toolbox:**
| Property | Description |
|---|---|
| **Initial location** | Address, city, or country |
| **Initial date** | Date picker |
| **Constellations** | Show constellation lines (fixed hoặc "let shoppers choose") |
| **Grid lines** | Show latitude/longitude lines |
| **Milky Way** | Show Milky Way band |
| **Map Styles** | Pre-defined styles (dark, navy, transparent...) — multiple → buyer chọn |

> *"The star map styles available are pre-defined by Customily, we offer a wide range of styles including some transparent ones so you can add your own images behind the stars!"*

**Option Set Mapping:**
| Function | Option Type |
|---|---|
| **Star Map Search** | Star Map (location + date picker) |
| **Star Map Style** | Dropdown / Swatch |
| **Star Map Display** | Checkbox (constellations, grid lines, Milky Way toggles) |

---

## 8. Functions & Option Set Mapping — Đầy đủ

> **Source:** https://help.customily.com/articles/3655088369-understanding-functions-in-option-sets

### 8.1 Kiến trúc Option Set

```
Option Set
 ├── Option 1
 │    ├── Option Type (cách buyer tương tác)
 │    └── Function (kết nối với element trên canvas)
 ├── Option 2
 │    ├── Option Type
 │    └── Function
 └── ...
```

- **Option Type** = defines HOW shoppers interact (text input, dropdown, swatch, upload...)
- **Function** = defines WHAT the option does (change text, replace image, change color...)
- **Function connects to Element** via Unique ID (Personalizable Element ID)

> *"In most cases, you won't have to connect any of this yourself. Customily handles it automatically when creating option sets."*

### 8.2 Complete Function List

#### ✏️ Text & Style Functions
| Function | Description | Connects to |
|---|---|---|
| **Text** | Replaces the content of a text element | Text box, Curved text |
| **Text Color** | Changes the fill color of a text element | Text box, Curved text |
| **Text Outline Color** | Changes the outline (stroke) color of a text element | Text box, Curved text |
| **Font Type** | Changes the font used in a text element | Text box, Curved text |

#### 🖼️ Image & Vector Functions
| Function | Description | Connects to |
|---|---|---|
| **Image Upload** | Displays an image uploaded by the shopper in an image placeholder | Image Placeholder |
| **Vector Upload** | Displays a vector file uploaded by the shopper in a vector placeholder | Vector Placeholder |
| **Dynamic Image** | Displays a pre-set image from the Dynamic Image element based on the shopper's selection | Dynamic Image |
| **Dynamic Vector** | Displays a pre-set vector from the Dynamic Vector element based on the shopper's selection | Dynamic Vector |
| **Image Color** | Changes the color fill of an image placeholder | Image Placeholder |
| **Dynamic Vector Color** | Changes the color fill of a dynamic vector | Dynamic Vector |

#### 🤖 AI & Interactive Functions
| Function | Description |
|---|---|
| **Prompt** | Generates an AI-created image based on a shopper's text prompt |
| **Crossword** | Displays a personalized crossword puzzle based on shopper input |
| **Spotify Player** | Loads song information (track title, artist, album art) |
| **QR Code** | Generates a scannable QR code using a URL provided by the shopper |
| **Calendar** | Displays a selected date inside a calendar design |
| **Moon Phase Calendar** | Shows the moon phase based on the selected date |

#### 🗺️ Location & Map Functions
| Function | Description | Connects to |
|---|---|---|
| **Map Search** | Generates a map based on a typed location | Map |
| **Map Style** | Changes the map's visual theme | Map |
| **Star Map Search** | Generates a star map based on a typed location and date | Star Map |
| **Star Map Style** | Changes the star map's visual theme | Star Map |
| **Star Map Display** | Toggles optional visual layers (grid lines, constellations) | Star Map |

#### 🔗 Utility & Add-ons
| Function | Description |
|---|---|
| **Change Template** | Switches to a different design template based on the option selected |
| **Layout Visibility** | Shows or hides a layout section in your design |
| **Add Shopify Product** | Adds an additional Shopify product to the cart (bundles/upsells) |

### 8.3 Complete Option Type List

> **Source:** https://help.customily.com/articles/9382915242-what-are-option-types

| Option Type | Description | Used with Functions |
|---|---|---|
| **Text Input** | Simple text field (single or multi-line) | Text |
| **Dropdown** | Compact list of predefined options | Dynamic Image, Dynamic Vector, Font Type, Map Style, Star Map Style |
| **Dropdown with Swatch** | Dropdown + visual previews | Dynamic Image, Dynamic Vector, Font Type |
| **Swatches** | All options visible at once (colors or images) | Dynamic Image, Dynamic Vector, Text Color, Image Color, Dynamic Vector Color |
| **Text Swatches** | Text buttons instead of images/colors | Font Type, quick selections |
| **Image Upload** | Upload button for shopper images | Image Upload |
| **Vector Upload** | Upload button for shopper vector files | Vector Upload |
| **Color Picker** | Free-form color selection tool | Text Color, Image Color, Dynamic Vector Color |
| **Checkbox** | Simple yes/no toggle | Layout Visibility, Star Map Display |
| **Map** | Location search field + popup map | Map Search |
| **Star Map** | Location + date picker | Star Map Search |
| **Date Picker** | Calendar-style date input | Calendar, Moon Phase Calendar |
| **QR Code** | Text input for URL → QR code generation | QR Code |

### 8.4 Element Type → Function → Option Type Mapping

| Element Type | Primary Function | Primary Option Type | Secondary Functions | Secondary Option Types |
|---|---|---|---|---|
| **Text box** | Text | Text Input | Text Color, Text Outline Color, Font Type | Color Swatch/Picker, Dropdown/Swatch |
| **Curved text** | Text | Text Input | Text Color, Text Outline Color, Font Type | Color Swatch/Picker, Dropdown/Swatch |
| **Dynamic Vector** | Dynamic Vector | Dropdown / Swatch | Dynamic Vector Color | Color Swatch / Picker |
| **Vector Placeholder** | Vector Upload | Vector Upload (File Upload) | *(color)* | Color Swatch |
| **Dynamic Image** | Dynamic Image | Dropdown / Swatch | Image Color | Color Swatch / Picker |
| **Image Placeholder** | Image Upload | Image Upload (File Upload) | Image Color, Prompt | Color Swatch, Text Input |
| **Map** | Map Search | Map | Map Style | Dropdown / Swatch |
| **Star Map** | Star Map Search | Star Map | Star Map Style, Star Map Display | Dropdown/Swatch, Checkbox |

### 8.5 Multi-Function Capability

> *"A single option can power multiple changes in your design — just assign more than one function! For example: One dropdown can change the font type of several text boxes at once. One color swatch can control the text color and the vector color of different elements."*

> *"Not all functions work with all option types. Some option types — like dropdowns or swatches — support multiple functions. Others — like Image Upload or Star Map — are limited to one specific function. When assigning functions, Customily will only show you compatible combinations to avoid confusion."*

---

## 9. PSD Import — Auto-detect & Override

> **Source:** https://help.customily.com/articles/6132739822-import-elements-from-a-psd-file

### 9.1 How It Works

*"When you import a PSD, Customily reads your file and converts supported layers into personalizable elements."*

- **Text layers** → imported as **text boxes**
- **Image (raster) layers** → imported as image elements, either **dynamic images** or **image placeholders**

> ⚠️ **Important:** *"Text styling is not preserved during import. Font resets to a default (Arial). Color resets (usually to black). Font size may not match the original. The text position and bounding area are preserved, but you'll need to restyle the text after importing."*

### 9.2 Import Flow

1. Create/open design → Layers panel → Click **Import** → Select **PSD file**
2. Upload PSD file
3. Dialog shows all layers in PSD
4. Select layers to import
5. **Choose element type for each layer** (dropdown per layer)
6. Confirm import → layers appear on canvas

### 9.3 Default Element Type Assignment

| PSD Layer Type | Default Element Type | Can Override To |
|---|---|---|
| **Text layer** | Text box | Text box (only) |
| **Raster (image) layer** | Dynamic image (clipart) | Dynamic image hoặc Image placeholder |

> *"For example: Switch a raster layer to an image placeholder if you want shoppers to upload their own image. Keep it as a dynamic image if it should be part of a selectable set (clipart). This lets you define the shopper experience directly during import."*

### 9.4 Limitations

- **Only image (raster) and text layers** are supported when importing from PSD
- Vector layers, adjustment layers, smart objects — NOT supported
- Text styling NOT preserved (font, color, size reset)

### 9.5 Recommended PSD Preparation

- Keep layers **separate and well organized**
- Use **text layers** (avoid rasterizing text) for content that will be personalized
- Rasterize text that should remain fixed (like titles or decorative text)
- Use clear layer names to identify elements

### 9.6 MakeIt Mapping

| MakeIt Source | Auto-detect Default | Override Options |
|---|---|---|
| **PSD Text layer** | Text | Text (only) |
| **PSD Raster layer** | Dynamic Image | Dynamic Image hoặc Image Placeholder |
| **Canva Text** | Text | Text (only) |
| **Canva Image/Graphic** | Dynamic Image | Dynamic Image hoặc Image Placeholder |
| **Canva Vector/Shape** | Dynamic Vector | Dynamic Vector hoặc Vector Placeholder |
| **Unknown/Mixed** | [Select Element Type] | All 5 types |

> **MakeIt difference:** Canva có vector/shape layers → MakeIt có thể auto-detect Dynamic Vector (Customily PSD import không hỗ trợ vector layers).

---

## 10. Bảng tổng hợp: Tất cả Element Types trong MakeIt

| # | Element Type | Content Provider | Buyer Action | Buyer Option Type | Function Type | File Format |
|---|---|---|---|---|---|---|
| 1 | **Text** | Buyer (nhập text) | Nhập text vào field | Text Input | Text / Text Color / Font Type / Text Outline Color | N/A |
| 2 | **Dynamic Vector** | Seller (pre-set EPS) | Chọn từ dropdown/swatch | Dropdown / Swatch | Dynamic Vector / Dynamic Vector Color | EPS (seller) |
| 3 | **Vector Placeholder** | Buyer (upload) | Upload vector file | Vector Upload (File Upload) | Vector Upload | PDF, SVG, EPS (buyer) |
| 4 | **Dynamic Image** | Seller (pre-set JPG/PNG) | Chọn từ dropdown/swatch | Dropdown / Swatch | Dynamic Image / Image Color | JPG, PNG (seller) |
| 5 | **Image Placeholder** | Buyer (upload) | Upload image file | Image Upload (File Upload) | Image Upload / Image Color / Prompt | JPG, PNG, BMP, HEIC (buyer) |
| 6 | **[Select Element Type]** | N/A | N/A | N/A | N/A | N/A |

---

## 11. Cấu trúc Properties Panel theo Element Type

### 11.1 Toolbox Matrix

| Toolbox | Text | Dynamic Vector | Vector Placeholder | Dynamic Image | Image Placeholder |
|---|---|---|---|---|---|
| **Transform** | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Character** (font, size, spacing...) | ✅ | — | — | — | — |
| **Color** (fill, stroke, patterns) | ✅ | — | — | — | — |
| **Shadow** | ✅ | — | — | — | — |
| **Vector/Image Options** (content list) | — | ✅ | — | ✅ | — |
| **Vector/Image Mode** (color mode) | — | ✅ | ✅ | ✅ | ✅ |
| **Vector/Image Behavior** (moving) | — | ✅ | — | ✅ | — |
| **Placeholder Behavior** (fit/fill/rotation) | — | — | ✅ | — | ✅ |
| **AI Filters & Effects** | — | — | — | — | ✅ |
| **Outline (Stroke)** | — | — | — | — | ✅ |
| **Mask** | — | — | — | — | ✅ |
| **Test Tool** | ✅ (Type to try) | — | ✅ (Try with SVG/EPS/PDF) | — | ✅ (Try with an image) |
| **Advanced** (prefix/suffix, movable, mask, autofill) | ✅ | — | — | — | — |

### 11.2 Properties Panel Structure (MakeIt blueprint)

```
Properties Panel (Right Sidebar)
 │
 ├── [Element Name] + [Unique ID] (read-only)
 │
 ├── ▸ Transform Toolbox (ALL types)
 │    ├── Position X, Y
 │    ├── Size W, H
 │    ├── Rotation (degrees)
 │    ├── Flip (H / V / None)
 │    └── Order (z-index)
 │
 ├── [Type-specific sections — collapsible]
 │
 │    TEXT:
 │    ├── ▸ Character Toolbox
 │    │    ├── Font (dropdown + Add Font Option / Pick Font Library)
 │    │    ├── Font Size (Min / Max in pts)
 │    │    ├── Horizontal Alignment (Left / Center / Right / Justified)
 │    │    ├── Vertical Alignment (Top / Center / Bottom)
 │    │    ├── Tracking (%)
 │    │    ├── Line Spacing (%)
 │    │    ├── Automatic Multiline (toggle)
 │    │    ├── All Caps (toggle)
 │    │    └── Vertical Text (toggle)
 │    ├── ▸ Color Toolbox
 │    │    ├── Fill Color (Solid / Gradient / Alternating)
 │    │    │    └── Color swatch (Hex, RGB-A, CMYK-A + Alpha)
 │    │    │    └── + Add color option / Pick Color Library
 │    │    ├── Stroke (Width + Color)
 │    │    │    └── + Add color option
 │    │    └── Patterns & Textures (pre-defined / upload custom)
 │    ├── ▸ Shadow Toolbox
 │    │    ├── Color + Offset + Angle
 │    │    └── + Add color option
 │    └── ▸ Advanced Toolbox (Templates only)
 │         ├── Prefix / Suffix
 │         ├── Allow Movable Text (toggle → red bounding box)
 │         ├── Use Text as Mask (toggle)
 │         └── Autofill (Order Number / File Name)
 │
 │    DYNAMIC VECTOR:
 │    ├── ▸ Vector Options Toolbox
 │    │    ├── Vector options list (reorderable via drag)
 │    │    ├── + Add Vector Option (upload EPS)
 │    │    ├── Pick Library (Vector Library selector)
 │    │    ├── Delete (🗑 per option)
 │    │    └── Edit (✏ per option)
 │    ├── ▸ Vector Mode Toolbox
 │    │    ├── Mode: Full Color / Single Color
 │    │    └── (If Single Color) Color swatches + Add color option / Pick Color Library
 │    └── ▸ Vector Behavior Toolbox
 │         └── Allow moving vector bounding box (toggle → red bounding box)
 │
 │    VECTOR PLACEHOLDER:
 │    ├── ▸ Vector Behavior Toolbox
 │    │    ├── Fit / Fill (toggle)
 │    │    └── 90° Rotation Lock (toggle)
 │    ├── ▸ Vector Mode Toolbox
 │    │    ├── Mode: Full Color / Single Color
 │    │    └── (If Single Color) Color swatches + Add color option / Pick Color Library
 │    └── ▸ Test Tool
 │         └── [Try with a SVG, EPS, or PDF] button
 │
 │    DYNAMIC IMAGE:
 │    ├── ▸ Image Options Toolbox
 │    │    ├── Image options list (reorderable)
 │    │    ├── + Add Image Option (upload JPG/PNG)
 │    │    ├── Pick Library (Image Library selector)
 │    │    ├── Delete (🗑 per option)
 │    │    └── Edit (✏ per option)
 │    ├── ▸ Image Mode Toolbox
 │    │    ├── Mode: Full Color / Greyscale / Single Color
 │    │    └── (If Single Color) Color swatches + Add color option
 │    └── ▸ Image Behavior Toolbox
 │         └── Allow moving image bounding box (toggle → red bounding box)
 │
 │    IMAGE PLACEHOLDER:
 │    ├── ▸ Image Behavior Toolbox
 │    │    ├── Image Type: Full Color / Greyscale / Single Color
 │    │    │    └── (If Single Color) Color swatches + Add color option
 │    │    ├── Fit / Fill (toggle)
 │    │    ├── Limit image size to placeholder (toggle, requires Fill)
 │    │    ├── 90° Rotation Lock (toggle)
 │    │    ├── Upload Mask (JPG, black shape on white bg)
 │    │    └── Text to Image with OpenAI (toggle + default prompt)
 │    ├── ▸ Image Effects Toolbox
 │    │    ├── Add Image Effect (browse/search)
 │    │    ├── Effect categories: Tools / Style Modifiers / Custom Prompts
 │    │    └── Stack & reorder effects
 │    ├── ▸ Advanced Toolbox
 │    │    └── Outline (Width + Color)
 │    └── ▸ Test Tool
 │         └── [Try with an image] button
 │
 └── [Common: Visibility toggle, Lock toggle]
```

---

## 12. End-to-End Flow: Seller → Element → Buyer

```
SELLER (Artwork Editor)                         BUYER (Storefront Widget)
═══════════════════════                         ═════════════════════════

1. THÊM ELEMENT LÊN CANVAS
   │
   ├── Click button trên Left Tool Panel:
   │    ├── "Text" → Text box
   │    ├── "Dynamic Vector" → Dynamic Vector
   │    ├── "Vector Placeholder" → Vector Placeholder
   │    ├── "Dynamic Image" → Dynamic Image
   │    └── "Image Placeholder" → Image Placeholder
   │
   └── HOẶC Import PSD/Canva:
        └── Map layer → chọn element type (dropdown)

2. CẤU HÌNH ELEMENT (Properties Panel)
   │
   ├── Transform (position, size, rotation, flip, order)
   ├── Type-specific properties (content, mode, behavior)
   └── Test (nếu là placeholder)

3. SAVE ARTWORK → AUTO-GENERATE OPTION SET
   │
   │  Mỗi element → 1 Option trong Option Set:
   │
   ├── Text box → Text Input option + Text function
   │    └── (+ optional: Text Color, Font Type options)
   │
   ├── Dynamic Vector (1 vector) → No option (fixed graphic)
   ├── Dynamic Vector (N vectors) → Dropdown/Swatch + Dynamic Vector function
   │    └── (+ optional: Color Swatch + Dynamic Vector Color function)
   │
   ├── Vector Placeholder → Vector Upload option + Vector Upload function
   │    └── (+ optional: Color Swatch)
   │
   ├── Dynamic Image (1 image) → No option (fixed graphic)
   ├── Dynamic Image (N images) → Dropdown/Swatch + Dynamic Image function
   │    └── (+ optional: Color Swatch + Image Color function)
   │
   └── Image Placeholder → Image Upload option + Image Upload function
        └── (+ optional: Color Swatch, Prompt/Text Input)

                    4. BUYER SEES ON STOREFRONT:
                       │
                       ├── Text Input field → type text → preview updates
                       ├── Dropdown/Swatch → select option → preview updates
                       ├── File Upload → upload file → preview updates
                       ├── Color Swatch/Picker → pick color → preview updates
                       └── Map/Star Map → search location → preview updates

                    5. BUYER CHECKOUT → PRINTFILE ENGINE RENDERS
                       └── Printfile = artwork template + buyer customization data
```

---

## 13. Open Questions & Items cần Confirm

| # | Question | Owner | Impact | Priority |
|---|---|---|---|---|
| 1 | **File format cho Dynamic Vector:** Customily chỉ EPS. MakeIt có hỗ trợ SVG? SVG phổ biến hơn web. | Dev / TL | Render pipeline, upload validation | **High** |
| 2 | **Clipart Library mapping:** Dynamic Vector dùng Clipart Library làm source. Cấu trúc Library đã shipped có đủ metadata? | Dev / PO | UX flow "Pick from Library" | **High** |
| 3 | **AI Features cho Image Placeholder:** Remove bg, face cutout, text-to-image. Có trong MVP scope? | PO | Scope, roadmap | **High** |
| 4 | **Left Tool Panel navigation:** Click "Vector" → chọn Dynamic Vector hay Vector Placeholder? Flow cần define. | UX / BA | UX flow design | **High** |
| 5 | **Vector Mode - Single Color:** Convert vector → silhouette. Dev confirm render pipeline capability? | Dev / TL | Render capability | **Medium** |
| 6 | **"Allow moving" feature:** Buyer move/resize trong bounding box. Complex UX — trong MVP scope? | PO | Scope | **Medium** |
| 7 | **Test Tool cho Placeholder:** "Try with..." cho seller preview. Cần cho MVP? | PO / UX | UX completeness | **Low** |
| 8 | **Mask feature:** Text/Dynamic Vector/Image làm mask. MakeIt support mask rendering? | Dev / TL | Render pipeline | **Medium** |
| 9 | **Greyscale / Image Tracing:** Image Placeholder có Greyscale và Single Color (image→vector). Technical feasibility? | Dev / TL | Render pipeline | **Medium** |
| 10 | **Multiple functions per option:** 1 option control nhiều elements. MakeIt support? | Dev / PO | Option Set complexity | **Medium** |
| 11 | **Curved Text, Map, Star Map:** Có trong MakeIt MVP scope? Hiện tại dropdown chỉ có 6 types. | PO | Scope, roadmap | **Medium** |
| 12 | **Canva import vector layers:** Canva có shape/vector layers → auto-detect Dynamic Vector. Customily PSD import không có case này. | Dev / BA | Import flow | **Medium** |

---

## 14. Recommendations cho UIUX Product Spec

### 14.1 Cấu trúc Spec đề xuất

| Section | Scope | Element Types |
|---|---|---|
| **Spec A: Element Type Selection** | Flow thêm element (Left Tool Panel / Import) → chọn type | All 6 types |
| **Spec B: Properties Panel — Transform** | Toolbox Transform (dùng chung) | All types |
| **Spec C: Properties Panel — Text** | Character, Color, Shadow, Advanced | Text only |
| **Spec D: Properties Panel — Dynamic Vector** | Vector Options, Vector Mode, Vector Behavior | Dynamic Vector only |
| **Spec E: Properties Panel — Vector Placeholder** | Vector Behavior, Vector Mode, Test Tool | Vector Placeholder only |
| **Spec F: Properties Panel — Dynamic Image** | Image Options, Image Mode, Image Behavior | Dynamic Image only |
| **Spec G: Properties Panel — Image Placeholder** | Image Behavior, Image Type, AI Effects, Outline, Test Tool | Image Placeholder only |

### 14.2 Key UX Considerations

1. **Dashed line visual differentiation:** Dynamic Vector và Vector Placeholder đều dùng dashed line. Cần visual distinction (icon badge, label, hoặc dash style khác).

2. **Empty state cho Placeholder:** Khi chưa có buyer upload, placeholder trống. Cần empty state design cho cả editor view và storefront view.

3. **Library picker integration:** Dynamic Vector/Image có "Pick Library" — reuse UI từ Library Management đã shipped.

4. **Vector Options ordering:** Drag & drop reorder ảnh hưởng buyer dropdown/swatch order.

5. **Test Tool UX:** "Try with..." flow — temporary state, exit mode, visual feedback.

6. **Color Mode visual feedback:** Single Color mode → canvas preview silhouette effect ngay lập tức.

7. **Bounding box visual:** Red bounding box khi "Allow moving" enable — drag interaction design.

8. **Properties Panel responsive:** Nhiều collapsible toolboxes — cần scrollable, ưu tiên toolbox quan trọng.

---

## 15. Source URLs

| # | Source | URL |
|---|---|---|
| 1 | Customily — Dynamic Vector | https://help.customily.com/articles/6257837115-dynamic-vector |
| 2 | Customily — Vector Placeholder | https://help.customily.com/articles/2935892575-vector-placeholder |
| 3 | Customily — Dynamic Image | https://help.customily.com/articles/3375921582-dynamic-image |
| 4 | Customily — Image Placeholder | https://help.customily.com/articles/8302778120-image-placeholder |
| 5 | Customily — Text Box | https://help.customily.com/articles/17878483906715-text-box |
| 6 | Customily — Curved Text | https://help.customily.com/articles/16195518018971-curved-text |
| 7 | Customily — Map | https://help.customily.com/articles/16195841828891-map |
| 8 | Customily — Star Map | https://help.customily.com/articles/16196151019291-star-map |
| 9 | Customily — Design Studio Overview | https://help.customily.com/articles/9567605332-understanding-the-design-studio |
| 10 | Customily — PSD Import | https://help.customily.com/articles/6132739822-import-elements-from-a-psd-file |
| 11 | Customily — Functions in Option Sets | https://help.customily.com/articles/3655088369-understanding-functions-in-option-sets |
| 12 | Customily — Change Dynamic Vector Function | https://help.customily.com/articles/6486946382-change-dynamic-vector-function |
| 13 | Customily — Assigning Functions to Options | https://help.customily.com/articles/6732447523-assigning-functions-to-your-options |
| 14 | Customily — Option Types | https://help.customily.com/articles/9382915242-what-are-option-types |
| 15 | Customily — How Option Sets Work | https://help.customily.com/articles/1529215350-understanding-how-option-sets-work |

---

<!--
  RESEARCH STATUS
  ✅ Section 2 — Dynamic Vector: full definition, workflow, properties, use cases, file formats, visual, option mapping
  ✅ Section 3 — Vector Placeholder: full definition, workflow, properties, use cases, file formats, visual, option mapping
  ✅ Section 4 — Comparison table: Dynamic Vector vs Vector Placeholder + decision framework
  ✅ Section 5 — Dynamic Image & Image Placeholder: summary with key properties
  ✅ Section 6 — Text Box & Curved Text: full properties reference
  ✅ Section 7 — Map & Star Map: properties and option mapping
  ✅ Section 8 — Functions & Option Set mapping: complete function list, option type list, element→function→option mapping
  ✅ Section 9 — PSD Import: auto-detect rules, override, limitations, MakeIt mapping
  ✅ Section 10 — All 6 MakeIt element types summary table
  ✅ Section 11 — Properties Panel structure blueprint for UIUX
  ✅ Section 12 — End-to-end flow: Seller → Element → Buyer
  ✅ Section 13 — Open questions for team confirm
  ✅ Section 14 — Recommendations for UIUX Product Spec
  ✅ Section 15 — All source URLs consulted

  ALL SOURCES VERIFIED via direct page extraction from Customily Help Center (live pages, June 2026)

  NEXT STEPS:
  ☐ PO review — confirm scope (AI features, "allow moving", test tool, Curved Text/Map/Star Map for MVP?)
  ☐ Dev confirm — file formats, render pipeline capabilities
  ☐ UIUX write Product Specs based on this research
═══════════════════════════════════════════════════
-->
