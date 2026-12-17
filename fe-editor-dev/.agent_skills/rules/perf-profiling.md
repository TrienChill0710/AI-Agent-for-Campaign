# Performance Profiling Rules

Last updated: 2026-06-24

Moi muc dang **DO** / **DON'T** / **WHY**. Quy uoc do hieu nang cho repo: khi nghi mot thao tac "lag/giat", **DO BANG SO TRUOC, sua sau** — dung dung cong cu co san thay vi doan.

## Apply when

- User bao "lag", "giat", "cham" o editor (resize, drag, shadow/stroke, warp, di chuyen layer...).
- Truoc khi toi uu render / canvas / store: phai biet bottleneck that nam o dau.
- Khi nghi ngo mot ham hot-path nao do dat (layout font, ve canvas, transform mesh...).

## 1. Dung `textEngine/utils/perf.ts`, dung tu che timer moi

- **DO** dung helper o `src/lib/artwork/textEngine/utils/perf.ts`: `time(label, fn)` (sync), `timeAsync(label, fn)` (async), `count(label)` (chi dem so lan / ghi gia tri DIAG).
- **DON'T** rai `console.log(performance.now())` lam tay, hay tao module do moi.
- **WHY:** perf.ts zero-cost khi tat (cac helper return thang fn() neu chua bat), gom thong ke (calls / total / avg / max) va in bang `console.table` qua global `__textPerf`. Mot cho duy nhat → so sanh duoc giua cac lan do.

## 2. Bat / tat tu console, khong bat mac dinh

```js
__textPerf.on()      // bat thu thap + tu in bang moi 1s
__textPerf.off()     // dung + in lan cuoi + clear
__textPerf.report()  // in ngay bay gio
__textPerf.reset()   // xoa counter
```

- **DO** bat bang `__textPerf.on()` trong DevTools console ngay truoc khi tai hien thao tac lag, tat ngay sau.
- **DON'T** de bat san trong code commit.
- **WHY:** flag `enabled` mac dinh `false`; chi bat khi dang do nen khong ton gi luc chay that.

## 3. Instrumentation la TAM THOI — go truoc khi merge

- **DO** dat `time`/`timeAsync`/`count` quanh hot-path khi dang dieu tra, roi **go het** khi xong (giu lai dung `perf.ts`).
- **DON'T** commit cac loi goi `time`/`count`/dong `DIAG ...` vao code production.
- **WHY:** chung lam nhieu code va che logic that. `perf.ts` la cong cu giu lai; con diem do la rac tam thoi. Tach commit: tooling (`perf.ts` + rule nay) rieng, instrumentation khong bao gio vao branch chinh.

## 4. Do dung lop — JS khong phai luc nao cung la thu pham

- **DO** do CA: ham JS (layout, transform, ve canvas), tan suat re-render (`count` o dau effect), va nho rang **React reconcile + Konva redraw + GPU texture upload** thuong KHONG nam trong timer JS.
- **DON'T** ket luan "ham X cham" chi vi no la cho duy nhat ban do.
- **WHY:** vi du that o repo nay: shadow canvas chi ~0.5ms/frame, nhung lag that la do upload texture GPU moi frame + re-layout font vo ich + nhieu `store.set()` moi cu keo (moi set = 1 re-render dong bo qua useSyncExternalStore). Neu timer JS deu ~0 ma van lag → nghi sang tang render/Konva, dung Chrome Performance flame chart de chot.

## 5. Quy trinh chuan

1. Bat `__textPerf.on()`, tai hien lag ~3-4s, `__textPerf.off()`, doc bang.
2. Doc theo `total ms` (tong ganh nang) va `max ms` (spike gay khung hinh giat), khong chi `avg`.
3. Sua dung bottleneck do chi ra, do lai de xac nhan giam.
4. Go instrumentation, giu `perf.ts`.
