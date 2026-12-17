# Fiora POC

Bản demo React + Vite chạy độc lập, dùng dữ liệu mẫu. Cần Node.js 22.18+ và npm.

```sh
cd fiora
npm ci
npm run dev
```

Mở địa chỉ Vite in ra trong terminal. Các đường dẫn dưới đây tính từ địa chỉ đó.

| Đường dẫn | Nội dung |
| --- | --- |
| / | Canvas mẫu, Setup text, Rename và hiệu ứng dither |
| /blocks.html | Chat Blocks, xem và phát lại từng hiệu ứng |
| /chat.html | Các mẫu hội thoại |
| /components.html | Thư viện component |

## Thử nhanh

Trong màn canvas, nhập `/test` để xem danh sách. Dùng `/test text-one-block` để thử textbox và ảnh hoặc `/test rename-partial` để thử đổi tên 10 layer có cả layer bị khóa. Dùng Reset trước khi thử lại.

## Đọc source

Trong `fiora/src/components/fiora-chat/`:

- `prototype/FioraPrototype.tsx` nhận lệnh, từ khóa và trạng thái chọn layer.
- `compose/scenariosTools.ts` định nghĩa các kịch bản. `compose/useScenarioPlayer.ts` phát sự kiện theo thời gian.
- `prototype/useDirector.ts` điều phối canvas. `prototype/WorkingLayer.tsx` và `PixelDissolve.tsx` vẽ dither trên đối tượng đang xử lý.
- `review/FioraBlocks.tsx` hiển thị từng Chat Block.

Đây là prototype chạy theo kịch bản và từ khóa. Chưa có LLM, OCR thật hay bộ nhận diện ý định hội thoại nâng cao. Canvas dùng dữ liệu mẫu, không cần backend hoặc API key.

Chạy `npm test` để kiểm tra logic Fiora, `npx tsc --noEmit` để kiểm tra kiểu và `npm run build` để tạo bản tĩnh trong `dist/`.
