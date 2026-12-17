# Collab

Canvas cục bộ trong trình duyệt để designer và coding agent đặt các bản build frontend cạnh nhau, thử trực tiếp và trao đổi qua comment ghim đúng vị trí. Frame có thể là thư mục build tĩnh, tệp HTML, ảnh, video hoặc audio.

Repo này chỉ chứa bản phát hành. Mã nguồn nằm ở một repo riêng.

## Cài đặt

Cần Node.js 22 trở lên, macOS hoặc Linux.

```sh
npm install --global --ignore-scripts https://github.com/anhphamwork99/collab-canvas/releases/latest/download/collab-canvas-cli.tgz &&
  "$(npm prefix --global)/bin/collab" skill install
```

Lệnh cài CLI rồi đồng bộ skill trực tiếp, kể cả khi npm chặn `postinstall`. Nếu agent chưa thấy skill, mở một phiên agent mới rồi dùng:

- `/collab mở canvas`
- `/collab đưa screen Checkout lên canvas`
- `/collab kiểm tra các comment của tôi và update`
- `/collab` kèm bản **Copy changes**

## Nhờ agent cài hộ

Dán nguyên khối dưới đây cho agent đang làm việc trong repo của bạn (Claude Code, Codex, Cursor, pi, Antigravity đều được):

```text
Bạn hãy cài Collab cho máy này và mở canvas cho repo đang làm việc. Làm đúng các bước, không tự mở rộng phạm vi.

1. Kiểm tra nền tảng và Node: `node --version`.
   Cần Node 22 trở lên, macOS hoặc Linux. Thiếu Node, Node cũ hơn 22, hoặc máy Windows thì dừng lại, báo tôi và đề xuất cách cài Node 22 — đừng tự cài.

2. Cài Collab bằng đúng một lệnh, không dùng sudo:
   npm install --global --ignore-scripts https://github.com/anhphamwork99/collab-canvas/releases/latest/download/collab-canvas-cli.tgz &&
     "$(npm prefix --global)/bin/collab" skill install
   npm cài CLI, sau đó lệnh `skill install` phải trả JSON có `ok: true`. Nếu CLI đã có mà thiếu skill, chỉ cần chạy `collab skill install`.

3. Xác nhận: `collab version` phải từ 0.3.3 trở lên.
   - `EACCES`: đừng dùng sudo. Cài Node qua nvm hoặc fnm, hoặc `npm config set prefix ~/.npm-global` rồi thêm `~/.npm-global/bin` vào PATH.
   - `command not found`: thêm `$(npm prefix --global)/bin` vào PATH rồi thử lại.

4. Mở canvas ở thư mục gốc repo: `collab open`.
   - Gửi tôi `url` dạng link bấm được.
   - `started: false` nghĩa là canvas đã chạy sẵn — vẫn dùng `url` đó.

5. Ranh giới: không sửa source, không commit, không đẩy gì lên mạng, không đổi cấu hình ngoài PATH hoặc npm prefix ở bước 3. `.collab/` là dữ liệu chạy của canvas, không commit.

6. Báo lại: version đã cài, link canvas, lỗi nào đã gặp kèm nguyên nhân đã xác định.
```

Cài xong, skill nằm ở `~/.agents/skills/collab/SKILL.md` (Claude Code: `~/.claude/skills/collab`). Các việc sau chỉ cần nói `/collab` hoặc "cập nhật collab".

## Chạy canvas

Trong repo của dự án:

```sh
collab open
```

Lệnh in ra link canvas và giữ nó chạy nền. Đóng bằng `collab stop`.

Máy không vào được mạng để tải: lấy tệp `.tgz` ở [trang Releases](https://github.com/anhphamwork99/collab-canvas/releases/latest) rồi `npm install --global ./collab-canvas-cli.tgz`.

## Cập nhật

```sh
collab upgrade --from https://github.com/anhphamwork99/collab-canvas/releases/latest/download/collab-canvas-cli.tgz
```

Lệnh này cài bản mới, đồng bộ skill và mở lại canvas đang chạy. Muốn ghim một bản cụ thể thì dùng tag: `…/releases/download/v0.3.0/collab-canvas-cli.tgz`.

## Giấy phép

PolyForm Shield 1.0.0: dùng, sửa và chia sẻ lại đều được, miễn không dùng để làm sản phẩm cạnh tranh với Collab. Toàn văn ở [LICENSE.md](LICENSE.md). Giao diện Canvas có kèm các thư viện mã nguồn mở; thông báo của chúng nằm trong tệp `THIRD-PARTY-NOTICES.md` bên trong gói phát hành.
