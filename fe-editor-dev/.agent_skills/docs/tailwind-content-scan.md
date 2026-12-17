# Tailwind v4 Content Scan Pitfall

Last updated: 2026-05-21

## Purpose

Tailwind v4 (`@import "tailwindcss"`) tu dong scan toan bo file trong project de tim class candidates. Cac literal text trong tai lieu/script trong giong arbitrary class (vd: `[font:var(...)]`, `[property:value]`) bi xem la class va sinh ra CSS khong hop le, lam vo PostCSS build.

## Symptom

Loi build kieu:

```
./src/app/globals.css:NNNN:NN
  .\[font\:var\(\.\.\.\)\] {
    font: var(...);  // invalid CSS
  }
  .\[property\:value\] {
    property: value; // invalid CSS
  }
```

## Root cause

- `DESIGN.md` dan vi du arbitrary class duoi dang `[font:var(...)]`.
- `scripts/check-no-tailwind-arbitrary.mjs` co comment `[property:value]`.
- Tailwind v4 scan ca `.md` va `scripts/**`, treat literal nhu candidate.

## Fix

Trong `src/app/globals.css`, sau cac `@import`:

```css
@source not "../../**/*.md";
@source not "../../scripts/**";
```

Path tinh tuong doi tu file CSS (`src/app/globals.css` -> root la `../../`).

## When this re-appears

Khi them file moi (md, txt, script, mdx, ...) chua literal trong giong arbitrary class. Cach xu ly:

1. Xac dinh file chua literal -> `grep -rn '\[font:\|\[property:' .`
2. Them them `@source not "..."` cho path do.

## Don't

- Khong remove `[font:var(...)]` examples trong DESIGN.md vi do la documentation can thiet.
- Khong dat `@source not` cho `src/**` vi se mat scan code that.
