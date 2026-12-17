// stack-view.mjs — markup for the split-layer view of the MakeIt Artwork Editor.
//
// The object is the Editor itself: one console of four boards seen in 3D.
//   interface  the Editor UI (top bar, tool rail, Artwork board, property panel)
//   host       MakeIt: read the Plugin's schema, route the Seller's action, keep the candidate
//   plugin     Plugin Dynamic Image: compute the new configuration, validate, resolve, output
//   document   MakeIt: the Seller's Artwork and layout, and the composited preview
//
// Pure string building: no DOM, no imports. `stackMarkup(editorHTML)` returns the stage;
// `stack-runtime.js` binds it, `stack.css` paints it.
//
// Node contract on the lower boards: [data-node="schema|route|candidate|draft|validate|resolve|output|document|canvas-output"]
// Port contract on the injected Editor:  [data-stack-port="sources|tab-design|tab-personalize|enable|opacity|position|save|hair|preview"]

/** The working order of one Seller action. `schema` is read when the panel opens, not per action. */
export const STACK_CHAIN = [
	"route",
	"draft",
	"validate",
	"resolve",
	"output",
	"document",
	"canvas-output",
];

/** Read once, when the Seller opens the Hair panel. */
export const STACK_INIT = ["schema"];

export const STACK_PLANES = {
	interface: {
		level: 0,
		name: "UI Editor",
		role: "Seller thao tác trên Artwork Editor",
	},
	host: {
		level: 1,
		name: "MakeIt · nhận thao tác",
		role: "Đưa lựa chọn của Seller đến đúng công cụ",
	},
	plugin: {
		level: 2,
		name: "Plugin Dynamic Image",
		role: "Quyết định thiết lập và hình ảnh của Tóc",
	},
	document: {
		level: 3,
		name: "MakeIt · Artwork",
		role: "Lưu kết quả và đưa ảnh trở lại Editor",
	},
};

/**
 * One entry per data-node region.
 * `api` is a small secondary line: only names confirmed in FE-build or named by the Owner.
 */
export const STACK_NODES = {
	schema: {
		order: 0,
		init: true,
		plane: "host",
		label: "Hiện các ô thiết lập",
		title: "Khai báo thiết lập, đọc khi mở bảng",
		role: "Khi Seller mở bảng Tóc, MakeIt đọc khai báo của Plugin để biết có những trường nào: cho phép chọn ảnh và bộ sưu tập.",
		inLabel: "Khai báo của Plugin",
		outLabel: "Bảng thiết lập",
		api: "DynamicMediaPersonalizeTab",
	},
	route: {
		order: 1,
		plane: "host",
		label: "Chuyển thao tác đến Plugin",
		title: "MakeIt điều phối thao tác",
		role: "Thao tác trên Editor được chuyển tới đúng công cụ Tóc của Plugin Dynamic Image.",
		inLabel: "Thao tác trên UI",
		outLabel: "Yêu cầu gửi Plugin",
		api: "DynamicImagePersonalizeTab",
	},
	candidate: {
		order: 0,
		plane: "host",
		label: "Giữ thiết lập Seller vừa chọn",
		title: "MakeIt giữ bản đang chỉnh",
		role: "Trong lúc Plugin tính cấu hình mới, MakeIt giữ bản đang chỉnh riêng. Bản đủ điều kiện đang dùng không bị thay giữa chừng.",
		inLabel: "Yêu cầu đang xử lý",
		outLabel: "Bản đang chỉnh",
		api: "",
	},
	draft: {
		order: 2,
		plane: "plugin",
		label: "Cập nhật thiết lập Tóc",
		title: "Plugin tính cấu hình mới",
		role: "Plugin nhận yêu cầu và tính cấu hình mới từ các thiết lập Seller vừa đổi. Cấu hình mới được giữ lại, chưa thay bản đang dùng.",
		inLabel: "Yêu cầu + thiết lập",
		outLabel: "Cấu hình mới",
		api: "changeConfiguration",
	},
	validate: {
		order: 3,
		plane: "plugin",
		label: "Kiểm tra nguồn được phép dùng",
		title: "Kiểm tra hợp đồng hai phía",
		role: "Bật chọn ảnh nhưng chưa có nguồn là bản nháp invalid: vẫn lưu nháp, nhưng chặn sinh Option Set và xuất bản. MakeIt kiểm tra quyền dùng nguồn; Plugin kiểm tra nguồn có đúng khả năng chọn ảnh.",
		inLabel: "Cấu hình mới",
		outLabel: "Đủ điều kiện / chưa",
		api: "MakeIt + Plugin",
	},
	resolve: {
		order: 4,
		plane: "plugin",
		label: "Xác định ảnh cần hiển thị",
		title: "Ảnh có hiệu lực cho lần chọn này",
		role: "Chỉ ảnh thuộc đúng nguồn đang chọn mới có hiệu lực. Không có ảnh hợp lệ thì Tóc ẩn, không lấy ảnh thay thế.",
		inLabel: "Nguồn + ảnh đã chọn",
		outLabel: "Ảnh có hiệu lực",
		api: "",
	},
	output: {
		order: 5,
		plane: "plugin",
		label: "Trả phần hình ảnh cho MakeIt",
		title: "Plugin tạo phần Tóc",
		role: "Plugin dựng phần Tóc từ ảnh có hiệu lực. Không có ảnh hợp lệ thì không trả về GraphicDocument mới; bản đang dùng giữ kết quả trước đó.",
		inLabel: "Ảnh có hiệu lực",
		outLabel: "Phần Tóc đã tạo",
		api: "",
	},
	document: {
		order: 6,
		plane: "document",
		label: "Lưu thiết lập cùng kết quả",
		image: "design",
		title: "Artwork gốc và bố trí của Seller",
		role: "Artwork giữ ảnh gốc của Seller. MakeIt lưu bản nháp vừa tính; phần đang dùng chỉ nhận bản hợp lệ, nếu không thì giữ lần hợp lệ gần nhất. Vị trí và kích thước do MakeIt quản lý.",
		inLabel: "Phần Tóc + bố trí",
		outLabel: "Artwork đang dùng",
		api: "ArtworkBoardCard",
	},
	"canvas-output": {
		order: 7,
		plane: "document",
		label: "Hiển thị kết quả trên canvas",
		image: "preview",
		title: "Ghép vào hình xem trước",
		role: "MakeIt ghép GraphicDocument gần nhất vào đúng phần Tóc theo bố trí Seller đã đặt. Bản nháp invalid giữ ảnh thiết kế của Seller; preview không nhận ảnh chưa hợp lệ.",
		inLabel: "Artwork + phần Tóc",
		outLabel: "Hình xem trước",
		api: "ArtworkCanvasStage",
	},
};

/* ---------------------------------------------------------------- editor UI */

const ICONS = {
	text: '<path d="M4 4h12M10 4v12"/>',
	image:
		'<rect x="3" y="4" width="14" height="12" rx="2"/><path d="M6 12l3-3 2.5 2.5L13 10l4 4"/><circle cx="7" cy="8" r="1.2"/>',
	vector:
		'<path d="M10 3c2 0 4 2 4 4s-2 3-2 5-1 4-3 4-3-2-3-4 1-3 1-5 1-4 3-4z"/><path d="M10 7v6"/>',
	more: '<circle cx="10" cy="10" r="6.5"/><path d="M10 6.5v7M6.5 10h7"/>',
	object:
		'<circle cx="10" cy="10" r="6.5"/><path d="M7 12c1-2 2.5-3 3-3s2 1 3 3"/><circle cx="8" cy="8" r=".9"/><circle cx="12" cy="8" r=".9"/>',
	styles: '<path d="M4 6h5v5H4zM11 6h5v5h-5zM4 13h5v4H4zM11 13h5v4h-5z"/>',
	layer: '<path d="M10 3l7 4-7 4-7-4 7-4z"/><path d="M3 11l7 4 7-4"/>',
};

function tool(id, label) {
	return `<button class="stk-tool" type="button" data-part="tool" data-tool="${id}" tabindex="-1" aria-hidden="true"><svg viewBox="0 0 20 20" aria-hidden="true">${ICONS[id]}</svg><small>${label}</small></button>`;
}

/**
 * The built-in Editor chrome, used only when the page does not inject its own.
 * It stays deliberately empty: no drawn artwork, no drawn hair, no Option Set controls.
 * The real UI and the real hair PNG arrive from the parent build.
 */
export function defaultEditorMarkup() {
	return `<div class="stk-win" data-stk-win>
	<header class="stk-bar">
		<span class="stk-mark" aria-hidden="true">M</span>
		<button class="stk-back" type="button" tabindex="-1" aria-hidden="true">‹</button>
		<span class="stk-title">Artwork<small>Layout 1</small></span>
		<span class="stk-meta" data-stack-port="position" title="Kích thước khung Artwork"><b>2400 × 3000</b> px</span>
		<span class="stk-meta stk-meta-quiet">Trang 1 / 1</span>
		<span class="stk-draft" data-stk-draft>Bản đang chỉnh</span>
		<button class="stk-save" type="button" data-stack-port="save" tabindex="-1" aria-hidden="true">Lưu</button>
	</header>
	<div class="stk-body">
		<nav class="stk-rail" aria-label="Công cụ Artwork">
			${tool("text", "Văn bản")}
			${tool("image", "Ảnh")}
			${tool("vector", "Vector")}
			${tool("more", "Thêm")}
			<span class="stk-rule" aria-hidden="true"></span>
			${tool("object", "Đối tượng")}
			${tool("styles", "Kiểu")}
			<span class="stk-rule" aria-hidden="true"></span>
			${tool("layer", "Lớp")}
		</nav>
		<main class="stk-board" aria-label="Khung Artwork">
			<div class="stk-dots" aria-hidden="true"></div>
			<div class="stk-artboard" data-stack-port="preview">
				<span class="stk-board-empty" aria-hidden="true">Artwork</span>
				<img class="stk-hair-img" data-hair-img data-stack-port="hair" alt="" />
				<span class="stk-sel" aria-hidden="true">
					<i class="stk-handle" data-h="nw"></i><i class="stk-handle" data-h="n"></i><i class="stk-handle" data-h="ne"></i>
					<i class="stk-handle" data-h="e"></i><i class="stk-handle" data-h="se"></i><i class="stk-handle" data-h="s"></i>
					<i class="stk-handle" data-h="sw"></i><i class="stk-handle" data-h="w"></i>
					<i class="stk-rotate" aria-hidden="true"></i>
				</span>
			</div>
			<span class="stk-zoom" aria-hidden="true">100%</span>
			<span class="stk-pagechip" aria-hidden="true">Trang 1</span>
		</main>
		<aside class="stk-panel" aria-label="Bảng thiết lập">
			<div class="stk-tabs" role="tablist" aria-label="Thiết lập phần Tóc">
				<button class="stk-tab" type="button" role="tab" data-stack-port="tab-design" aria-selected="true" tabindex="-1" aria-hidden="true">Thiết kế</button>
				<button class="stk-tab" type="button" role="tab" data-stack-port="tab-personalize" aria-selected="false" tabindex="-1" aria-hidden="true">Cá nhân hóa</button>
			</div>
			<div class="stk-fields" data-stack-el="fields">
				<label>Rộng <span data-stk-width>100%</span></label>
				<label>Dịch dọc <span>0</span></label>
			</div>
			<button class="stk-row stk-row-static" type="button" data-stack-port="opacity" tabindex="-1" aria-hidden="true">
				<span>Độ hiện của ảnh <code class="stk-row-api">opacity</code></span>
				<span class="stk-opacity"><i data-stk-opacity-track><b data-stk-opacity-fill></b></i><em data-stk-opacity-value>100%</em></span>
			</button>
			<div class="stk-sec" data-stack-port="sources">
				<h5>Nguồn ảnh <em data-stk-count>Cần ít nhất 1</em></h5>
				<button class="stk-card" type="button" data-source-card="0" tabindex="-1" aria-hidden="true"><i class="stk-thumb" data-thumb="0"></i><b>Tóc ngắn</b><small>2 ảnh</small><span class="stk-tick" aria-hidden="true"></span></button>
				<button class="stk-card" type="button" data-source-card="1" tabindex="-1" aria-hidden="true"><i class="stk-thumb" data-thumb="1"></i><b>Tóc rẽ ngôi</b><small>3 ảnh</small><span class="stk-tick" aria-hidden="true"></span></button>
			</div>
			<div class="stk-sec stk-sec-tight">
				<button class="stk-row" type="button" data-stack-port="enable" tabindex="-1" aria-hidden="true"><span>Cho người mua chọn Tóc</span><i class="stk-switch" aria-hidden="true"></i></button>
			</div>
			<p class="stk-note" data-stack-port="draft">Bản nháp chưa đủ nguồn vẫn được lưu, nhưng chưa sinh Option Set và chưa xuất bản.</p>
		</aside>
	</div>
</div>`;
}

/* ------------------------------------------------------------------- boards */

function pad(node) {
	const n = STACK_NODES[node];
	const api = n.api ? `<code class="stk-pad-api">${n.api}</code>` : "";
	const thumb = n.image
		? `<span class="stk-pad-thumb" aria-hidden="true"><img data-stack-thumb="${n.image}" alt="" /></span>`
		: "";
	return `<button class="stk-pad${thumb ? " stk-pad-thumbed" : ""}" type="button" data-node="${node}" aria-pressed="false" title="${n.title}">
		${thumb}<span class="stk-pad-dot" aria-hidden="true"></span>
		<b>${n.label}</b>
		<span class="component-purpose" data-component-purpose></span>
		<i data-pad-state>chờ</i>
	</button>`;
}

function substrate(plane) {
	const slots = {
		host: `<span class="stk-slot" data-slot="enabled">Cho chọn ảnh · tắt</span>
			<span class="stk-slot" data-slot="sources">Nguồn · chưa chọn</span>
			<span class="stk-slot" data-slot="draft">Bản đang chỉnh · trống</span>`,
		plugin: `<span class="stk-slot" data-slot="config">Cấu hình mới · chưa tính</span>
			<span class="stk-slot" data-slot="valid">Kiểm tra · chờ</span>
			<span class="stk-slot" data-slot="effective">Hiệu lực · chưa có ảnh</span>`,
		document: `<span class="stk-slot" data-slot="layout">Bố trí · rộng 100%</span>
			<span class="stk-slot" data-slot="applied">Đang dùng · thiết kế gốc</span>
			<span class="stk-slot" data-slot="out">Hình xem trước · chờ</span>`,
	};
	return `<div class="stk-sub">
		<div class="stk-sub-slots">${slots[plane]}</div>
	</div>`;
}

function front(plane) {
	const nodes = Object.keys(STACK_NODES).filter(
		(node) => STACK_NODES[node].plane === plane,
	);
	const meta = STACK_PLANES[plane];
	return `<div class="stk-front" data-stack-edge>
		<div class="stk-edge-id">
			<b>${meta.name}</b>
			<span>${meta.role}</span>
		</div>
		<div class="stk-pads" role="group" aria-label="${meta.name} — các vùng xử lý">${nodes.map(pad).join("")}</div>
	</div>`;
}

function plane(name, body) {
	const meta = STACK_PLANES[name];
	return `<section class="stack-plane" data-plane="${name}" data-level="${meta.level}" aria-label="${meta.name}" style="--stack-level:${meta.level}">
		<div class="stack-slab">
			<div class="stack-cut">${body}${name === "interface" ? "" : front(name)}</div>
			<div class="stack-edge-face" aria-hidden="true"></div>
			<div class="stack-side-face" aria-hidden="true"></div>
		</div>
	</section>`;
}

/* ------------------------------------------------------------------- column */

/* -------------------------------------------------------------------- stage */

const HINT =
	"Kéo thanh Tách lớp hoặc dùng phím: ↑↓ tách lớp, ←→ chọn lớp, Space đóng mở, Home/End.";

const DATA = {
	chain: STACK_CHAIN,
	init: STACK_INIT,
	nodes: STACK_NODES,
	planes: STACK_PLANES,
};

export function stackMarkup(editorHTML = "") {
	const raw = String(editorHTML || "").trim() || defaultEditorMarkup();
	// The parent passes `<div id="editor-mount">...</div>` so it can re-render that node on actions.
	// A bare markup string is given the same mount, so the runtime always has one place to watch.
	const inject = /id=["']editor-mount["']/.test(raw)
		? raw
		: `<div id="editor-mount">${raw}</div>`;
	const data = JSON.stringify(DATA).replace(/</g, "\\u003c");
	return `<div id="stack-stage" class="stack-stage" data-stack data-spread="55" data-spread-now="0.55" data-mode="personalize" data-active-node="route" data-valid="true" data-bypass="false" tabindex="0" role="group" aria-label="Artwork Editor và bốn lớp xử lý: UI Editor, MakeIt điều phối, Plugin Dynamic Image, MakeIt Artwork. ${HINT}">
	<script type="application/json" data-stack-data>${data}</script>
	<div class="stack-figure">
		<div class="stack-camera" data-camera>
			<div class="stack-ground" aria-hidden="true"></div>
			<div class="stack-deck" data-deck>
				${plane("document", substrate("document"))}
				${plane("plugin", substrate("plugin"))}
				${plane("host", substrate("host"))}
				${plane("interface", `<div class="stack-editor" data-stack-editor>${inject}</div>`)}
			</div>
			<svg id="stk-links" class="stack-links" data-links aria-hidden="true"></svg>
		</div>
	</div>
	<div class="stack-controls" data-stack-controls>
 <span class="component-hint">Bấm vào từng ô để xem nó làm gì với thao tác vừa thực hiện.</span>
		<label class="stk-spread" for="stk-spread">
			<span>Tách lớp</span>
			<input id="stk-spread" data-stack-control="spread" type="range" min="0" max="100" step="1" value="55" aria-label="Tách lớp, 0 là khép, 100 là mở hết">
			<b data-spread-label>55</b>
		</label>
		<div class="stk-jump" role="group" aria-label="Trạng thái lớp">
			<button type="button" data-stack-jump="0" aria-pressed="false">Khép</button>
			<button type="button" data-stack-jump="100" aria-pressed="false">Mở hết</button>
		</div>
		<span class="stk-readout" data-readout>tách 55 · 4 lớp</span>
	</div>
	<aside id="component-inspector" class="component-inspector" hidden aria-label="Giải thích component đang chọn">
 <header><span id="business-owner"></span><button id="inspector-close" type="button" aria-label="Đóng giải thích">×</button></header>
 <h2 id="business-title"></h2><p id="component-purpose-detail"></p>
 <div class="component-now"><small>THAO TÁC ĐANG XEM</small><p id="component-action"></p></div>
 <dl><div><dt>Nhận</dt><dd id="business-input"></dd></div><div><dt>Kết quả</dt><dd id="business-output"></dd></div></dl>
 <p id="business-why"></p>
 <nav class="component-nav"><button id="flow-previous" type="button" aria-label="Bước trước">←</button><button id="flow-play" type="button">Theo dõi một lần</button><button id="flow-next" type="button" aria-label="Bước tiếp theo">→</button></nav>
 <div id="flow-steps" hidden></div>
 <details><summary>Tên component và hợp đồng</summary><p id="component-technical"></p><p>UI theo FE-build; đường xử lý Plugin mô phỏng spec quy hoạch.</p><button id="try-source-error" type="button">Thử nguồn bị từ chối</button><button id="try-source-again" type="button">Thử lại</button></details>
 </aside>
	<p class="stk-sr" id="stk-say" role="status" aria-live="polite"></p>
</div>`;
}
