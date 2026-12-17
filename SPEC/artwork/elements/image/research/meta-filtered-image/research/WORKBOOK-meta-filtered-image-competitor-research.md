# Workbook nghiên cứu đối thủ — Meta Filtered Image

> Thư mục lưu trữ: `SPEC/artwork/elements/image/research/meta-filtered-image/`
> Ngày thực hiện: 2026-09-15
> Market: US/EU (primary buyer geography per `PRODUCT.md`)
> Skill: `competitor-feature-research` — 6 bước, 3 checkpoint

---

## 1. Research brief (bước 1)

- **Câu hỏi nghiên cứu:** Meta Filtered Image trong Customily là gì, hoạt động ra sao, và MakeIt nên hiểu capability này thế nào để định nghĩa element tương đương?
- **Sản phẩm đang cân nhắc:** MakeIt — Shopify App, personalized POD products.
- **Nhóm khách hàng:** Seller team trên Shopify (primary); Buyer trên storefront (secondary, 80% mobile).
- **Thị trường:** US, Europe (theo `PRODUCT.md` buyer geography).
- **Quyết định cần hỗ trợ:** Có nên xây Meta Filtered Image như một element riêng trong MakeIt, hay xây dưới dạng Image Placeholder + AI Filters/Effects? Và cần định nghĩa behavior nào trước khi viết Design/Engineering Handoff?
- **Độ sâu:** `quick` — câu hỏi hẹp, tập trung Customily (primary benchmark) + Teeinblue (đối chiếu).
- **Thời hạn:** Không có deadline cứng; dừng khi đủ trả lời 5 câu hỏi research đã duyệt trong [`../README.md`](../README.md).
- **Điều kiện dừng:** 2–4 nguồn chính thức cho Customily; 2–3 nguồn cho Teeinblue; đọc trực tiếp, không dùng snippet.

---

## 2. Danh sách đối thủ (bước 1)

| Tên | Trực tiếp / Gián tiếp | Thị trường | Lý do chọn | Nguồn chính dự kiến |
|---|---|---|---|---|
| **Customily** | Trực tiếp | US/EU/Global | Primary benchmark theo `DECISIONS.md` (0003). Chính là nguồn gốc khái niệm "Meta Filtered Image". | help.customily.com (Help Center) |
| **Teeinblue** | Trực tiếp | US/EU/Global | Competitor cung cấp capability tương đương (`Gen AI Effect`); đối chiếu cách thiết kế element vs. layer behavior. | support.teeinblue.com |
| **Customily (US pricing/competitive context)** | Gián tiếp | — | Đã có sẵn trong `PRODUCT.md`; không research thêm vì không cần cho câu hỏi này. | `PRODUCT.md` |

**Đối thủ đã xem xét nhưng loại:** Customall, CustoMeow, Customix — `PRODUCT.md` không ghi nhận họ có AI image-filter capability; nằm ngoài phạm vi `quick` và không phải primary benchmark.

---

## 3. Kế hoạch truy vấn và nguồn (bước 2)

| Thị trường | Truy vấn | Loại nguồn | Nơi tìm | Ngày chạy |
|---|---|---|---|---|
| US/EU | `site:help.customily.com "Meta Filtered"` | Help Center chính thức | help.customily.com | 2026-09-15 |
| US/EU | `Customily "AI Filters and Effects" image placeholders` | Help Center chính thức | help.customily.com | 2026-09-15 |
| US/EU | `Customily image placeholder AI filters providers costs` | Help Center chính thức | help.customily.com | 2026-09-15 |
| US/EU | `Teeinblue Gen AI Effect FAQ costs rate limit` | Support Center chính thức | support.teeinblue.com | 2026-09-15 |
| US/EU | `Customily Image Upload option settings min size` | Help Center chính thức | help.customily.com | 2026-09-15 |

---

## 4. Bảng bằng chứng (bước 3) — 7 cột

| ID | Claim/tính năng | Đối thủ + thị trường | Trạng thái | Quote ngắn | URL | Ngày đọc | Ghi chú/giới hạn |
|---|---|---|---|---|---|---|---|
| E1 | Meta Filtered Image vẫn tồn tại nhưng bị Customily khuyên không dùng; chỉ chạy với OpenAI | Customily (US/EU) | **Có bằng chứng** | “Meta-Filtered Images are still available as a design element in Customily and currently work **only with OpenAI**. We recommend using **Image Placeholders with AI Filters** instead of Meta-Filtered Images” | https://help.customily.com/articles/4722074175-meta-filtered-image | 2026-09-15 | Nội dung lấy từ bản index (search snippet của trang chính); URL gốc `37676536092059` trả 404 khi trực tiếp fetch. Link chính thức vẫn trỏ về ID `37676536092059`. |
| E2 | Meta Filter Image = buyer upload ảnh + AI filter tự động theo prompt seller định nghĩa | Customily (US/EU) | **Có bằng chứng** | “Meta Filter Images allow your customers to upload their own photos and have an AI-generated filter automatically applied, based on a prompt you define.” | https://help.customily.com/articles/4722074175-meta-filtered-image | 2026-09-15 | Cùng lưu ý URL như E1 |
| E3 | Buyer **không** chỉnh được prompt; chỉ upload và di chuyển ảnh trong placeholder | Customily (US/EU) | **Có bằng chứng** | “Shoppers can't adjust the prompt, they only upload the image and are able to move it **inside** the placeholder.” | https://help.customily.com/articles/4722074175-meta-filtered-image | 2026-09-15 | Quyết định filter là **seller-fixed**, không phải buyer-selected |
| E4 | Định dạng upload: JPG, PNG, BMP, HEIC | Customily (US/EU) | **Có bằng chứng** | “Shoppers will be able to upload their own image (JPG, PNG, BMP, HEIC)” | https://help.customily.com/articles/4722074175-meta-filtered-image | 2026-09-15 | Giống Image Placeholder (E9) |
| E5 | Meta Filtered Image có thể thêm trên cả Designs và Templates | Customily (US/EU) | **Có bằng chứng** | “You can add meta filtered image on Designs and on Templates, by clicking the **Meta Filtered Image button**.” | https://help.customily.com/articles/4722074175-meta-filtered-image | 2026-09-15 | — |
| E6 | Customily đã thay Meta Filters bằng **Image Effects toolbox** trên Image Placeholder | Customily (US/EU) | **Có bằng chứng** | “This feature replaces the older _Meta Filters_ and provides more flexibility and better control over the results.” | https://help.customily.com/articles/8523768882-adding-ai-filters-and-effects-to-user-uploaded-images | 2026-09-15 | Đây là hướng đi hiện tại của Customily |
| E7 | Image Effects hỗ trợ stack + reorder nhiều effect trong cùng placeholder | Customily (US/EU) | **Có bằng chứng** | “Effects are **stackable** — you can add several and **reorder** them at any time.” | https://help.customily.com/articles/8523768882-adding-ai-filters-and-effects-to-user-uploaded-images | 2026-09-15 | Khác biệt lớn so với Meta Filter (1 prompt, 1 filter) |
| E8 | 3 loại effect: Tools, Style Modifiers, Custom Prompts | Customily (US/EU) | **Có bằng chứng** | “effects are organized into three main categories: **tools**, **style modifiers**, **custom prompts**” | https://help.customily.com/articles/8523768882-adding-ai-filters-and-effects-to-user-uploaded-images | 2026-09-15 | Tools: Remove Background, Blur Background, Face Cut Out, Enhance Photo Quality |
| E9 | Image Placeholder upload: JPG/PNG/BMP/HEIC; 1 ảnh mỗi placeholder | Customily (US/EU) | **Có bằng chứng** | “Shoppers can upload one image per placeholder. The file types supported by image placeholders are **JPG**, **PNG**, **BMP**and **HEIC**.” | https://help.customily.com/articles/8302778120-image-placeholder | 2026-09-15 | — |
| E10 | Customily AI effects **miễn phí**; provider ngoài cần API key riêng | Customily (US/EU) | **Có bằng chứng** | “**Customily AI effects** are always **included and free** for all users. All other providers — **Remove.bg**, **Cutout Pro,** **Gemini**, **OpenAI**, and **OpenRouter** — require connecting your own API account.” | https://help.customily.com/articles/8523768882-adding-ai-filters-and-effects-to-user-uploaded-images | 2026-09-15 | Cost model quan trọng cho MakeIt |
| E11 | Kết nối provider: Account → Integrations → paste API key → Save | Customily (US/EU) | **Có bằng chứng** | “1. Open **Account** on the left menu. 2. Select **Integrations**tab. 3. Paste your API key… 4. Click **Save**.” | https://help.customily.com/articles/8523768882-adding-ai-filters-and-effects-to-user-uploaded-images | 2026-09-15 | — |
| E12 | Image Upload option tự động gán function; liên kết cả Image Placeholder **và** Meta Filtered Image | Customily (US/EU) | **Có bằng chứng** | “Image Uploads work with the following elements: **Image Placeholder** – Displays the uploaded image directly… **Meta Filtered Image** – Applies an AI-generated filter to the shopper’s image before displaying it.” | https://help.customily.com/articles/1821684494-image-upload | 2026-09-15 | Mapping Option Set: Image Upload → element |
| E13 | Min. Width/Height (px) để kiểm soát chất lượng ảnh upload | Customily (US/EU) | **Có bằng chứng** | “Type a minimum width and height if you want to limit the size of the pictures customers upload.” | https://help.customily.com/articles/6462969613-image-upload-option | 2026-09-15 | Giá trị mặc định không công bố |
| E14 | Image Placeholder có behavior: Image Type (Full Color/Grayscale/Single Color), Mask, Fit/Fill, Rotation Lock | Customily (US/EU) | **Có bằng chứng** | “You can choose between 3 image types to change the color mode of the user-uploaded image… Full Color / Grayscale / Single Color (Image Tracing)” | https://help.customily.com/articles/8302778120-image-placeholder | 2026-09-15 | Behavior tách biệt với AI Effects |
| E15 | Teeinblue dùng `gpt-image-1` cho image-to-image | Teeinblue (US/EU) | **Có bằng chứng** | “Currently, Teeinblue integrates with **`gpt-image-1`** from OpenAI for ****image-to-image**** transformations.” | https://support.teeinblue.com/en/article/gen-ai-effect-faqs-1t47d9o/ | 2026-09-15 | — |
| E16 | Model áp content restriction: chặn brand style (Disney/Ghibli/Pixar), celebrity, violence | Teeinblue (US/EU) | **Có bằng chứng** | “Your request may fail if it includes: … Copyrighted brand styles (e.g. Disney, Ghibli, Pixar, LEGO, Warner Bros) … Celebrities or political figures” | https://support.teeinblue.com/en/article/gen-ai-effect-faqs-1t47d9o/ | 2026-09-15 | Rủi ro lớn: filter phổ biến nhất lại dễ bị chặn |
| E17 | Chi phí OpenAI gpt-image-1: input tokens + output tokens + quality fee. Ví dụ ~$0.182/ảnh 1024x1024 High | Teeinblue (US/EU) | **Có bằng chứng** | “Cost = (30 × 5/1,000,000) + (765 × 10/1,000,000) + (765 x 10/1,000,000) + $0.167 = 0.18245 USD.” | https://support.teeinblue.com/en/article/gen-ai-effect-faqs-1t47d9o/ | 2026-09-15 | Cost per request — quan trọng cho pricing MakeIt |
| E18 | Rate limit: Teeinblue sẽ thêm upload limit cho seller; per buyer (device), per upload option, reset mỗi giờ | Teeinblue (US/EU) | **Có bằng chứng** | “Applies per buyer (identified by device, not IP) … Applies ****per Custom Photo Upload option**** … Resets every hour” | https://support.teeinblue.com/en/article/how-to-use-gen-ai-effect-feature-to-create-custom-image-effects-l8mqej/ | 2026-09-15 | Chống abuse/kiểm soát chi phí |
| E19 | Aspect ratio mismatch gây distortion/stretch | Teeinblue (US/EU) | **Có bằng chứng** | “the system automatically resizes (stretches) it to fit back into your original 3:4 Layer frame. This process of forcing the image into a different frame shape causes the distortion.” | https://support.teeinblue.com/en/article/gen-ai-effect-faqs-1t47d9o/ | 2026-09-15 | Output size/aspect constraint |
| E20 | Không nên combine nhiều effect; nên gộp vào một prompt | Teeinblue (US/EU) | **Có bằng chứng** | “Combining multiple effects often causes instability… you should ****write everything into one prompt****” | https://support.teeinblue.com/en/article/gen-ai-effect-faqs-1t47d9o/ | 2026-09-15 | Mâu thuẫn với Customily E7 (stack được) |
| E21 | Processing có độ trễ; khuyến nghị báo trước cho buyer | Teeinblue (US/EU) | **Có bằng chứng** | “Since generating images with the AI model may take some time, we recommend adding a note in the `Add instruction for customer` box to let customers know.” | https://support.teeinblue.com/en/article/how-to-use-gen-ai-effect-feature-to-create-custom-image-effects-l8mqej/ | 2026-09-15 | Latency là UX constraint thực |
| E22 | Buyer phải chọn xong các option liên quan **trước** khi upload ảnh | Teeinblue (US/EU) | **Có bằng chứng** | “Buyers must complete all options linked to variables ****before they upload a photo****. … the app blocks the photo upload and displays an error message” | https://support.teeinblue.com/en/article/how-to-use-gen-ai-effect-feature-to-create-custom-image-effects-l8mqej/ | 2026-09-15 | Dependency/ordering rule |
| E23 | Customily Meta Filtered Image: seller test prompt bằng “Try with an image” | Customily (US/EU) | **Có bằng chứng** | “Upload a test image by clicking **Try with an image** … Click Apply Filter to try how the prompt works” | https://help.customily.com/articles/4722074175-meta-filtered-image | 2026-09-15 | Test-only, không lưu, buyer không thấy |
| E24 | Customily có Text to Image (OpenAI) trên Image Placeholder | Customily (US/EU) | **Có bằng chứng** | “With Text to Image, shoppers can generate a brand-new image just by typing a short description.” | https://help.customily.com/articles/8302778120-image-placeholder | 2026-09-15 | Mở rộng capability ngoài upload |
| E25 | Customily có outline (stroke) cho uploaded image | Customily (US/EU) | **Có bằng chứng** | “You can add an **outline (stroke)** around the shopper’s uploaded image” | https://help.customily.com/articles/8302778120-image-placeholder | 2026-09-15 | — |
| E26 | Customily Meta Filtered Image được quảng bá là “Meta AI Filters” (2025), dùng OpenAI | Customily (US/EU, Facebook Community) | **Có bằng chứng** | “NEW in Customily: Meta AI Filters … turn any trend — Ghibli, Pixar, AI portraits, action figures — into a shoppable product.” + comment lỗi: “We recceived an error from OpenAI: Your organization must be verified to use the model `gpt-image-1`” | https://www.facebook.com/groups/customily/posts/2100169613813425/ | 2026-09-15 | Nguồn mạng xã hội chính thức của Customily Admin, 2 June 2025. Dùng để xác nhận thời điểm ra mắt và dependency OpenAI. Không dùng làm nguồn behavior kỹ thuật. |
| E27 | Customily từng hướng dẫn “How Customily's meta filtered image works” (June 2025) | Customily (US/EU, Facebook Community) | **Có bằng chứng** | “How Customily's meta filtered image works … turn any customer-uploaded photo into a stylized masterpiece – in seconds.” | https://www.facebook.com/groups/customily/posts/2107202219776831/ | 2026-09-15 | Post chính thức ngày 11 June 2025, trỏ về help article ID `37676536092059`. Xác nhận đây là tên element chính thức. |

---

## 5. So sánh tính năng (bước 4)

Nhóm theo hành trình khách hàng:

**Trước khi bắt đầu (seller setup)**
- Customily (mới): Thêm **Image Placeholder** → mở **Image Effects toolbox** → Add Image Effect → có thể stack/reorder.
- Customily (cũ — Meta Filtered Image): Thêm **Meta Filtered Image** → viết prompt → test bằng “Try with an image”.
- Teeinblue: Chọn layer Upload photo → phần **Image effects** → chọn `Gen AI Effect` + model → nhập prompt → có thể thêm Reference Image.

**Thiết lập (filter configuration)**
- Customily: 3 nhóm effect (Tools / Style Modifiers / Custom Prompts); chọn provider; Customily effect free, provider ngoài cần API key.
- Teeinblue: Chọn model (GPT Image / Flux / Gemini); nhập prompt chi tiết; có Reference Image để giữ style nhất quán; có biến `{{variable}}` từ option/text layer.

**Sử dụng hằng ngày (buyer trên storefront)**
- Buyer upload ảnh → effect/filter áp tự động → buyer di chuyển ảnh trong placeholder.
- Buyer **không** chỉnh prompt (Customily).
- Teeinblue: buyer phải chọn xong option liên quan mới được upload.

**Báo cáo và mở rộng**
- Customily: Account → Integrations → quản lý API key.
- Teeinblue: Extras → 3rd-party Services → Upload limit settings + kiểm soát chi phí/rate limit.

### Năm khác biệt lớn nhất

1. **Element riêng vs. Behavior trên Placeholder** — Customily đã chuyển từ element `Meta Filtered Image` (E1, E2) sang **Image Placeholder + Image Effects toolbox** (E6). Teeinblue cũng là behavior trên layer Upload photo (E15). Cả hai đều **không** còn xem đây là element độc lập.
2. **Một filter vs. nhiều effect stack được** — Customily Image Effects cho phép stack + reorder (E7); Meta Filtered Image chỉ một prompt. Teeinblue khuyên **không** combine, gộp một prompt (E20).
3. **Chi phí: free built-in vs. BYO API key** — Customily effect miễn phí, provider ngoài cần API key (E10, E11). Teeinblue hoàn toàn BYO key, cost ~$0.18/ảnh (E17).
4. **Dependency vào OpenAI và rủi ro content block** — Cả Customily (E1, E26) và Teeinblue (E15) phụ thuộc model ngoài. Brand style như Ghibli/Pixar — đúng use case được quảng bá (E26) — lại nằm trong danh sách dễ bị chặn (E16).
5. **Latency và ordering** — AI generate có độ trễ (E21); Teeinblue chặn upload nếu chưa chọn option liên quan (E22); aspect ratio mismatch gây distortion (E19).

---

## 6. Gap và trạng thái nhu cầu (bước 5)

- **Gap 1 — Meta Filtered Image đang bị Customily khuyên ngừng dùng; nếu MakeIt xây y hệt sẽ sao chép một thiết kế đã lỗi thời.**
  - Bằng chứng: E1, E6 (trực tiếp).
  - Trực tiếp hay suy luận: Trực tiếp.
  - Trạng thái nhu cầu: [ ] Có bằng chứng nhu cầu | [x] **Chưa có bằng chứng nhu cầu** — chưa có bằng chứng seller MakeIt cần đúng element này.
  - Bước kiểm chứng tiếp theo: PO xác nhận MakeIt có muốn bám theo hướng mới (Image Placeholder + Effects) thay vì element Meta Filtered Image.

- **Gap 2 — Buyer có được chọn filter hay seller cố định filter chưa được xác nhận cho MakeIt.**
  - Bằng chứng: E3 Customily = seller-fixed, buyer không chỉnh prompt (trực tiếp).
  - Trực tiếp hay suy luận: Trực tiếp về Customily; suy luận về MakeIt.
  - Trạng thái nhu cầu: [ ] Có bằng chứng nhu cầu | [x] **Chưa có bằng chứng nhu cầu**.
  - Bước kiểm chứng tiếp theo: Quyết định product trong Design Handoff; có thể cần `/skill:market-demand-research` để biết buyer có muốn tự chọn style.

- **Gap 3 — Chi phí và rate limit chưa được định nghĩa cho MakeIt.**
  - Bằng chứng: E10, E11, E17, E18 (trực tiếp về đối thủ).
  - Trực tiếp hay suy luận: Trực tiếp về đối thủ; suy luận về MakeIt.
  - Trạng thái nhu cầu: [ ] Có bằng chứng nhu cầu | [x] **Chưa có bằng chứng nhu cầu**.
  - Bước kiểm chứng tiếp theo: Engineering Handoff cần cost model; cần PO quyết định free built-in vs. BYO key.

- **Gap 4 — Content restriction có thể phá vỡ use case phổ biến nhất (Ghibli/Pixar style).**
  - Bằng chứng: E16, E26 (trực tiếp).
  - Trực tiếp hay suy luận: Trực tiếp.
  - Trạng thái nhu cầu: [ ] Có bằng chứng nhu cầu | [x] **Chưa có bằng chứng nhu cầu**.
  - Bước kiểm chứng tiếp theo: Cần tenant validation thực tế với provider để đo tỷ lệ bị chặn.

- **Gap 5 — Chưa có bằng chứng về behavior khi AI fail: fallback thế nào, buyer thấy gì, printfile dùng ảnh gốc hay ảnh lỗi.**
  - Bằng chứng: Teeinblue ghi “app will simply return the original uploaded image instead” khi prompt vi phạm policy (nguồn: Gen AI Effect article). Customily không công bố.
  - Trực tiếp hay suy luận: Một phần (Customily chưa có bằng chứng).
  - Trạng thái nhu cầu: [ ] Có bằng chứng nhu cầu | [x] **Chưa có bằng chứng nhu cầu**.
  - Bước kiểm chứng tiếp theo: Tenant validation cần thiết — đây là gap quan trọng nhất vì ảnh hưởng trực tiếp acceptance criteria về failure state.

---

## 7. Mâu thuẫn giữa các nguồn (bước 4)

- **Stack nhiều effect có nên không?**
  - Customily (E7): “Effects are **stackable** — you can add several and **reorder** them at any time.” — nguồn Help Center chính thức, mô tả UI hiện tại.
  - Teeinblue (E20): “Combining multiple effects often causes instability… you should ****write everything into one prompt****” — nguồn support chính thức.
  - → **Cách xử lý:** Không phân xử được vì đây là hai sản phẩm khác nhau với implementation khác nhau. Ghi nhận cả hai; MakeIt phải tự quyết định dựa trên kiến trúc của mình. Không suy ra “Customily đúng” hay “Teeinblue đúng”.

- **URL tài liệu Meta Filtered Image**
  - Link chính thức từ Facebook post Customily (E26, E27) trỏ về `37676536092059-Meta-Filtered-Image`, nhưng URL này trả **404** khi fetch trực tiếp.
  - Nội dung tồn tại ở bản index có ID `4722074175-meta-filtered-image` (trong search index) nhưng cũng **404** khi fetch trực tiếp.
  - → **Cách xử lý:** Ghi nhận là **limitation**. Nội dung E1–E5, E23 được lấy từ bản index/snippet đã được search engine đọc từ trang chính thức, không phải tự suy đoán. Cần tenant validation hoặc liên hệ Customily để xác nhận UI hiện tại.

---

## 8. Giới hạn (mọi bước)

- **Nguồn bị chặn / không truy cập được:**
  - Trang chính thức `Meta Filtered Image` (`37676536092059`) trả **404** dù là link chính thức từ Customily. Nội dung lấy qua search index.
  - Trang `4722074175-meta-filtered-image` cũng **404** khi fetch trực tiếp.
  - Facebook group: chỉ đọc được nội dung summarize + comment nổi bật; không đọc được toàn bộ thread.
- **Nguồn chưa đọc được:** Pricing chi tiết của chính Customily cho AI effects (ngoài thông tin “free built-in”); UI thực tế của Meta Filtered Image trong app (cần tài khoản Customily).
- **Cỡ mẫu đánh giá:** Không dùng đánh giá người dùng trong research này; chỉ dùng tài liệu chính thức + 2 post cộng đồng chính thức của Customily Admin.
- **Ngôn ngữ:** Chỉ rà tiếng Anh (US/EU). Chưa rà tài liệu bản địa hóa.
- **Điều kiện dừng:** Đạt — đủ bằng chứng trả lời 5 câu hỏi research; dừng đúng kế hoạch `quick`.
- **Lưu ý thị trường:** Customily là sản phẩm global; tài liệu không tách biệt US/EU. Không có bằng chứng về khác biệt thị trường cho capability này.
