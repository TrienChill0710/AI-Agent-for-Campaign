# MakeIt fe-editor - Agent Instructions
## Overview
Next.js mockup editor app cho phep user chinh sua mockup san pham tren canvas.
## Session Startup (bat buoc)
1. Doc `.agent_skills/README.md` truoc khi lam bat ky task nao.
2. Doc `DESIGN.md` neu task lien quan UI/styling/design/accessibility.
3. Doc `.claude-progress.md` neu file ton tai de resume dung context.
## Single Source of Truth
- Tech stack, coding conventions, state/API/UI/form patterns, workflows, do-not-touch rules: doc trong `.agent_skills/README.md` va cac file duoc map tu do.
- Khong duplicate bang mapping vao file nay de tranh lech version.
## Working Rules
- Preserve shipped behavior tru khi task yeu cau thay doi ro rang.
- Truoc khi sua code, map task -> docs/workflows lien quan trong `.agent_skills/README.md`.
- Neu task dung vao vung nhay cam (transform, undo/redo, mask fidelity), doc ky docs lien quan va note risk.
- **Khi commit, phai fix het tat ca lint error, warning va info.** Khong duoc bo sot bat ky level nao.
- Chi chay test cho nhung file/thanh phan da sua, khong chay toan bo test suite.
- **KHONG DUOC tu dong commit hoac push.** Phai hoi user truoc khi thuc hien bat ky thao tac git nao (commit, push, branch, PR).
- **KHONG DUOC bypass pre-push hoac pre-commit hooks.** Khong dung `--no-verify`, `--force`, hoac bat ky flag nao de bo qua hooks. Neu build/test fail, phai fix het truoc khi push.
## Task Progress Resume
File `.claude-progress.md` o project root duoc cap nhat khi TodoWrite duoc goi. Neu ton tai, doc file nay dau session de tiep tuc dung luong cong viec.