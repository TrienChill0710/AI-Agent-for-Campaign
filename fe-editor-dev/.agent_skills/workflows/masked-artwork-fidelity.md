# Masked Artwork Fidelity

Last updated: 2026-06-30

Áp dụng khi sửa bất kỳ phần nào liên quan đến:

- masked artwork trong editor
- preview export / final export khi có mask
- khác biệt màu, opacity, edge softness giữa editor và preview/final

## Files liên quan

- `src/components/mockup/editor/nodes/PrintAreaNode.tsx`
- `src/components/mockup/editor/nodes/MaskedArtworkImage.tsx`
- `src/components/mockup/editor/nodes/MaskOverlay.tsx`
- `src/hooks/editor/useCanvasExport.ts`
- `.agent_skills/docs/canvas-architecture.md`
- `.agent_skills/docs/print-area-node.md`

## Rule hiện tại

- Với **artwork có mask thật** (`designImage` + `masks[]`), editor phải ưu tiên render qua `MaskedArtworkImage.tsx`.
- `MaskedArtworkImage.tsx` precompose `artwork + mask` vào `HTMLCanvasElement` trung gian, sau đó mới render lại bằng `KonvaImage`.
- Với **warp print area**, không render qua `MaskedArtworkImage.tsx` trực tiếp. Thay vào đó, precompose `artwork + mask` vào source canvas bên trong `useWarpRenderedCanvas()` rồi mới warp bitmap đó qua `renderWarpMeshToCanvas()`.
- Không quay lại path live `KonvaImage + MaskOverlay(destination-in)` cho masked artwork trừ khi có lý do rõ ràng và đã verify lại preview/final.
- `MaskOverlay.tsx` vẫn dùng được như utility mức thấp:
  - convert ảnh mask opaque sang alpha mask (`toAlphaMask()`)
  - render placeholder / no-artwork mask visualization
- Khi print area đã có `designImage`, editor fill của print area phải là `transparent`.

## Tại sao cần precompose

- Live Konva compositing và exported bitmap không phải lúc nào cũng cho kết quả giống nhau ở vùng alpha mềm.
- Triệu chứng thường gặp:
  - vùng trắng trong editor tối hơn hoặc sáng hơn preview
  - opacity khác nhau ở vùng chi tiết nhỏ như chân, tóc, mép mask
  - soft edge trong preview/final khác editor
- Precompose giúp editor đi gần hơn với pipeline bitmap của preview/final.

## Checklist khi debug mismatch

1. Xác nhận mismatch xuất hiện ở đâu:
   - editor vs preview
   - preview vs final output thực tế
   - hay cả hai
2. Kiểm tra print area có đang render masked artwork qua `MaskedArtworkImage.tsx` không.
   - Riêng warp: kiểm tra source canvas trong `useWarpRenderedCanvas()` có apply mask trước khi warp không.
3. Kiểm tra print area fill có đang vô tình nằm dưới artwork không.
4. Kiểm tra `useCanvasExport.ts`:
   - export có chờ đủ frame (`requestAnimationFrame`) không
   - có crop đúng scene không
   - có dùng `pixelRatio` đủ cao không
   - có dùng `imageSmoothingEnabled: false` không
5. Kiểm tra mask source:
   - mask có alpha sẵn hay là ảnh opaque cần threshold thành alpha
   - `toAlphaMask()` có làm mất chi tiết không
6. So lại vùng trắng và vùng alpha mềm, không chỉ nhìn bounding box hoặc vị trí tổng thể.

## Anti-patterns

- Đừng kết luận do export quality quá sớm khi mismatch chỉ xảy ra ở vùng mask.
- Đừng giữ editor-only fill dưới masked artwork.
- Đừng sửa preview theo hướng giống editor live nếu mục tiêu là bám final exported bitmap.
- Đừng quay lại live sibling compositing cho masked artwork mà không re-check white/opacity fidelity.

## Cách verify sau khi sửa

1. Dùng một artwork có:
   - vùng trắng lớn
   - vùng xám đậm
   - chi tiết nhỏ / chân / edge mềm
2. So editor với preview ở đúng cùng mockup.
3. Nếu có final export riêng, so tiếp preview với final output.
4. Ưu tiên quan sát:
   - white intensity
   - opacity ở chi tiết mảnh
   - mép alpha của mask
5. Nếu fix được màu nhưng opacity vẫn lệch, tiếp tục kiểm tra mask compositing path trước khi đụng các phần transform khác.
