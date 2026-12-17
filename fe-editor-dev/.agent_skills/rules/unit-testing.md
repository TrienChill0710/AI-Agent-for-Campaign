# Unit Testing Rules

Last updated: 2026-08-09

Moi muc la mot lenh ngan: **DO** lam dung, **DON'T** lam sai, kem **WHY** de hieu vi sao. Day la quy uoc unit test (Vitest) cho repo — khong phai huong dan tung case. Chien luoc tong quan: `docs/testing-guide.md`. E2e Playwright: `workflows/e2e-testing.md`.

## Apply when

- Them / sua / fix unit test (`*.test.ts`, `*.test.tsx`).
- Task yeu cau "tang coverage".
- Doc test cu va khong hieu vi sao no chay theo cach do.

## 1. Moi truong chay

- **DO** chay `nvm use 24.15.0` truoc moi lenh test.
- **DO** dung `pnpm` (`pnpm test`, `pnpm test:watch`, `pnpm test:coverage`, loc nhanh: `pnpm test <pattern>`).
- **DON'T** dung `npm` / `yarn`.
- **WHY:** node mac dinh may co the la v18 → `node_modules` (cai bang pnpm 11, can Node >= 22.13) khong chay duoc; `preinstall` chan npm/yarn de khoa lock-file ve 1 package manager.

## 2. Vi tri file: trong `__tests__/` canh source

- **DO** dat test trong thu muc `__tests__/` ngay canh source: `src/stores/__tests__/foo.test.ts` hoac `src/views/__tests__/MyView.test.tsx`.
- **DON'T** colocate phang `foo.test.ts` ngay canh `foo.ts`.
- **WHY:** gom test + fixture dung chung vao 1 cho, giu source folder sach. Day la convention chot cho repo — moi test cu deu theo no.
- **Component tests** (`.test.tsx`): Supported as of 2026-08-09 via `esbuild: { jsx: 'automatic' }` in `vitest.config.ts`. Use for React component behavior; follow role-based queries (section 5).

## 3. Import vitest tuong minh

```ts
// DO
import { beforeEach, describe, expect, it, vi } from 'vitest';
// DON'T — dua vao globals (config co globals: true nhung khong dung)
describe(/* ... */); // khong import
```

- **DO** import `describe/it/expect/...` tuong minh tu `vitest`.
- **WHY:** dong nhat voi toan bo test hien co, doc ra biet ngay symbol tu dau, khong phu thuoc magic global.

## 4. Test hanh vi, khong test chi tiet trien khai

- **DO** logic da export → test truc tiep input→output, phu het edge case (empty, boundary, invalid).
- **DO** logic internal (arrange/grid/naming trong store) → test **qua action cong khai**, seed state bang `hydrate()`.
- **DON'T** assert vao internal state / bien private / ten ham noi bo.
- **WHY:** test bam vao hop dong cong khai thi refactor ben trong khong lam vo test; test bam vao internal se gay false-positive moi lan don dep code.

## 5. Component: query theo vai tro, khong theo markup

```tsx
// DO
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

it('submits form when Save is clicked', async () => {
  const user = userEvent.setup();
  render(<MyForm />);
  await user.click(screen.getByRole('button', { name: /save/i }));
  expect(screen.getByText('Saved')).toBeInTheDocument();
});

// DON'T
container.querySelector('div.btn-primary > span');
```

- **DO** query bang `getByRole` / `getByLabelText` / `getByText`; tuong tac bang `@testing-library/user-event` (`userEvent.setup()` + `user.click/type/...`).
- **DON'T** selector theo class / cau truc DOM.
- **WHY:** class va cau truc DOM doi lien tuc khi style/refactor; role + text la hop dong nguoi dung thay → test ben hon va kiem luon accessibility.

## 6. Undo/redo: commit thu cong, dung cho timer

- **DO** goi `commitCanvas()` thu cong khi can mot diem snapshot tat dinh.
- **DON'T** `await` / `advanceTimersByTime` cho auto-commit roi assert.
- **WHY:** auto-commit la debounce 100ms qua subscribe → dua vao timer lam test flaky va cham; `commitCanvas()` cho ket qua tat dinh. Chi tiet: `docs/state-management.md`.

## 7. Moi test phai tu co lap

- **DO** reset state trong `beforeEach` (store: `hydrate()` lai baseline; mock: `vi.clearAllMocks()`).
- **DON'T** de test phu thuoc thu tu chay hoac state ro ri tu test truoc.
- **WHY:** Vitest chay song song / co the doi thu tu; test ngam phu thuoc nhau se xanh khi chay full nhung do khi chay le (hoac nguoc lai) → rat kho debug.

## 8. Coverage: biet vung nao duoc tinh

- **DO** khi task "tang coverage" ma khong chi ro → uu tien `src/stores/**`, `src/lib/artwork/**`, `src/hooks/artwork/**`.
- **DON'T** ky vong coverage cho UI/view — chung khong nam trong `coverage.include`.
- **WHY:** `vitest.config.ts` chi include 3 vung tren — la business logic thuan, gia tri test cao nhat va de do dac. Bao cao coverage cho vung khac se la 0/khong tinh.

## 9. Quy uoc dien dat trong test

- **DO** gan ma User Story vao `describe` neu task co: `describe('addLayout (US-03B)', ...)`.
- **DO** dung fixture builder co `overrides` thay vi lap object lon.
- **DO** comment giai thich magic number ngay tai assertion: `expect(x).toBe(564); // 0 + 500 + 64`.
- **DO** moi `it` test 1 hanh vi, mo ta "does X when Y" (tieng Anh, ngan).
- **WHY:** truy nguoc ve US, giam lap, va nguoi doc sau hieu con so/ky vong tu dau ma khong phai chay debug.

## 10. Tranh

- **DON'T** snapshot lon vo nghia → vo vat khi UI doi, khong noi len dieu gi.
- **DON'T** bao "xong" khi chua `pnpm test <pattern>` xanh.
- **DON'T** sua code goc cho vua test tru khi do thuc su la bug — doc ky output, xac dinh loi o test hay o code truoc.

## Quick checklist (truoc khi mo PR test)

1. `nvm use 24.15.0`.
2. Doc source + 1 test gan nhat de khop phong cach.
3. Liet ke nhanh hanh vi: happy / edge / error.
4. Viet test dung `__tests__/`, import vitest tuong minh, mot test co lap.
5. `pnpm test <pattern>` den khi xanh.
6. Neu task coverage: `pnpm test:coverage`, chi ro dong/nhanh chua phu trong 3 vung uu tien.

## References

- `docs/testing-guide.md` — chien luoc test tong quan + moi truong chay
- `docs/state-management.md` — `commitCanvas()`, undo/redo snapshot
- `workflows/e2e-testing.md` — e2e Playwright (ngoai pham vi unit test)
- `rules/zustand.md` — quy uoc store (seed `hydrate`, selector)
- `rules/custom-hooks.md` — quy uoc hook (renderHook target)
- Test mau: `src/stores/__tests__/`, `src/utils/__tests__/artworkEditorUtil.test.ts`, `@makeit-pod/core/artwork/layers/text/warp/**/__tests__/`
