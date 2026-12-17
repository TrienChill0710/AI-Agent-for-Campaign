# Validation Rules

Last updated: 2026-06-30

Quy uoc validate data nhap lieu (file, form, input, API boundary) cho toan bo app. **Khong duoc duplicate** logic validate o moi component/hook.

## Apply when

- Tao/sua modal upload, file picker, drag-drop zone, hook xu ly upload file.
- Tao/sua form, input workflow, validation boundary.
- Them flow validate moi (file, text, number, form...).

## 1. Nguyen tac chung

- **DO** tap trung validation logic vao **util/function reusable**, khong inline o component.
- **DO** tao **factory function** (VD `createFileValidator`) khi can config theo loai data.
- **DO** validate **1 lan** tai boundary nhap lieu (modal/hook). Store/API chi nhan data da valid.
- **DON'T** validation o nhieu tang (modal + hook + store) — duplicate + kho bao tri.
- **DON'T** hardcode error message string o nhieu noi. Validator return string, UI chi hien thi.

## 2. File upload validation

### Util chung

- **DO** dung `src/utils/fileValidation.util.ts`:
  - `FileValidator` type: `(file: File) => string | null`
  - `createFileValidator(config)`: factory tao validator tu `{ acceptedTypes, maxFileSize, typeLabel? }`.
- **DO** import constants chung tu `src/constants/format.constant.ts` (`ACCEPTED_TYPES`, `MAX_FILE_SIZE`, `ACCEPTED_IMAGE_INPUT`).
- **DON'T** tao ham `validateFile` inline trong component/modal.

### UploadAssetModal pattern

- **DO** dung `UploadAssetModal` (`src/components/artwork/editor/UploadAssetModal.tsx`) cho moi modal upload don file:
  - `acceptedTypes`, `maxFileSize`, `supportedFilesText` — config hien thi.
  - `validateFile?: FileValidator` — custom validator. Neu truyen → error hien **toast** (modal stay open). Neu khong → default validator tao inline error.
- **DO** tao thin wrapper rieng moi loai upload (VD `UploadPatternModal`, `UploadWarpTextShapeModal`) — chi truyen config, khong duplicate UI.

### Error display rule

- **DO** hien **toast** (sonner) cho validation error khi:
  - Co custom `validateFile` (flow dac thu nhu Wrap: PNG ≤5MB, SVG ≤1MB).
  - Multi-file upload (ke thua `useFileUpload.hook.tsx`).
- **DO** hien **inline error** (trong modal/form) khi:
  - Dung default validator (flow don gian nhu Pattern: SVG/PNG/JPG ≤5MB).
- **DO** dong modal khi upload **thanh cong**. Giu modal mo khi **validation error** (toast case).

## 3. Form / input validation

*(Phan nay se update khi co form validation util chung. Hien tai tham khao `docs/form-pattern.md`)*

- **DO** validate tai submit boundary, khong validate tung keystroke (tru khi can real-time feedback).
- **DO** return error message tu validator function, UI chi render.

## 4. Vi du

```ts
// DO — default file validator (inline error)
import { createFileValidator } from '@/utils/fileValidation.util';

const validator = createFileValidator({
  acceptedTypes: ['image/svg+xml', 'image/png', 'image/jpeg'],
  maxFileSize: 5 * 1024 * 1024,
});

// DO — custom file validator (toast error, logic dac thu)
const validateShapeFile: FileValidator = (file) => {
  if (!ACCEPTED_TYPES.includes(file.type)) return 'Shape upload requires a PNG or SVG file.';
  const isSvg = file.type === 'image/svg+xml';
  const maxSize = isSvg ? MAX_SVG_SIZE : MAX_PNG_SIZE;
  if (file.size > maxSize) return `File size exceeds the limit (${isSvg ? 1 : 5}MB for ${isSvg ? 'SVG' : 'PNG'}).`;
  return null;
};
```