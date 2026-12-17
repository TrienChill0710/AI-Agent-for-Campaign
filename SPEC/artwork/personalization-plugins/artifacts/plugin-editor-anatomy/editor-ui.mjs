/**
 * editor-ui.mjs — phục dựng shell Artwork Editor của FE-build cho artifact
 * plugin-editor-anatomy.
 *
 * Nguồn hình học/label/icon: docs/artifacts/plugin-editor-anatomy/ui-source-audit.md
 * Không phụ thuộc mạng, không phụ thuộc React. Chỉ trả chuỗi HTML.
 *
 *   import { editorMarkup, editorUiStep, EDITOR_UI_INITIAL } from "./editor-ui.mjs";
 *   root.innerHTML = editorMarkup(assets, state);
 *   state = editorUiStep(state, el.dataset.uiAction, payload);
 */

const ICONS = {
	type: '<path d="M12 4v16"/><path d="M4 7V5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v2"/><path d="M9 20h6"/>',
	imagePlus:
		'<path d="M16 5h6"/><path d="M19 2v6"/><path d="M21 11.5V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7.5"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/><circle cx="9" cy="9" r="2"/>',
	flower:
		'<circle cx="12" cy="12" r="3"/><path d="M12 16.5A4.5 4.5 0 1 1 7.5 12 4.5 4.5 0 1 1 12 7.5a4.5 4.5 0 1 1 4.5 4.5 4.5 4.5 0 1 1-4.5 4.5"/><path d="M12 7.5V9"/><path d="M7.5 12H9"/><path d="M16.5 12H15"/><path d="M12 16.5V15"/><path d="m8 8 1.88 1.88"/><path d="M14.12 9.88 16 8"/><path d="m8 16 1.88-1.88"/><path d="M14.12 14.12 16 16"/>',
	circlePlus:
		'<circle cx="12" cy="12" r="10"/><path d="M8 12h8"/><path d="M12 8v8"/>',
	smile:
		'<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" x2="9.01" y1="9" y2="9"/><line x1="15" x2="15.01" y1="9" y2="9"/>',
	swatchBook:
		'<path d="M11 17a4 4 0 0 1-8 0V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2Z"/><path d="M16.7 13H19a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H7"/><path d="M 7 17h.01"/><path d="m11 8 2.3-2.3a2.4 2.4 0 0 1 3.404.004L18.6 7.6a2.4 2.4 0 0 1 .026 3.434L9.9 19.8"/>',
	layers:
		'<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"/><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"/><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"/>',
	scaling:
		'<path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M14 15H9v-5"/><path d="M16 3h5v5"/><path d="M21 3 9 15"/>',
	copy: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
	x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
	mousePointer:
		'<path d="M12.586 12.586 19 19"/><path d="M3.688 3.037a.497.497 0 0 0-.651.651l6.5 15.999a.501.501 0 0 0 .947-.062l1.569-6.083a2 2 0 0 1 1.448-1.479l6.124-1.579a.5.5 0 0 0 .063-.947z"/>',
	hand: '<path d="M18 11V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2"/><path d="M14 10V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v2"/><path d="M10 10.5V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>',
	undo2:
		'<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11"/>',
	redo2:
		'<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5A5.5 5.5 0 0 0 4 14.5A5.5 5.5 0 0 0 9.5 20H13"/>',
	chevronDown: '<path d="m6 9 6 6 6-6"/>',
	circleHelp:
		'<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
	eye: '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
	check: '<path d="M20 6 9 17l-5-5"/>',
	minus: '<path d="M5 12h14"/>',
	search: '<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>',
	chevronLeft: '<path d="m15 18-6-6 6-6"/>',
	chevronRight: '<path d="m9 18 6-6-6-6"/>',
	arrowRight: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
	filePlus:
		'<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="M9 15h6"/><path d="M12 18v-6"/>',
	pencilLine:
		'<path d="M13 21h8"/><path d="m15 5 4 4"/><path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/>',
	trash2:
		'<path d="M10 11v6"/><path d="M14 11v6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
	ellipsis:
		'<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
	info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
};

const ICON_ATTRS =
	'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"';

/** SVG icon theo tên lucide. Rail dùng stroke 1.8 giống source. */
function icon(name, size = 16, stroke = 2) {
	return `<svg class="ui-icon" width="${size}" height="${size}" ${ICON_ATTRS} stroke-width="${stroke}">${ICONS[name] ?? ""}</svg>`;
}

/** Nguồn personalize: collection nằm trong library đã gắn với layer. */
export const EDITOR_UI_SOURCES = [
	{ id: "short", name: "Tóc ngắn", items: ["hair", "hairAlt", "hairShared"] },
	{
		id: "long",
		name: "Tóc rẽ ngôi",
		items: ["hairLong", "hairDark", "hairShared"],
	},
];

/** Tên hiển thị của từng ảnh (giống tên item trong library). */
export const EDITOR_UI_ITEM_NAMES = {
	hair: "Tóc vàng",
	hairAlt: "Tóc đen",
	hairShared: "Tóc xám",
	hairLong: "Tóc vàng rẽ ngôi",
	hairDark: "Tóc đen rẽ ngôi",
};

const SOURCE_BY_ID = new Map(
	EDITOR_UI_SOURCES.map((source) => [source.id, source]),
);

/**
 * State mặc định của renderer. Chỉ chứa field renderer đọc; chuyển trạng thái
 * thuộc model của parent (editor-model.mjs).
 *   panelOpen  → property panel 273px + selected
 *   presetOpen → tool panel 262px trái
 */
export const EDITOR_UI_INITIAL = Object.freeze({
	tab: "personalize",
	panelOpen: true,
	presetOpen: false,
	preset: "image",
	panelView: "presets",
	selected: "dynamic-image",
	enabled: true,
	sourceIds: ["short"],
	opacity: 100,
	buyerPreview: false,
	demoPreviewToggle: false,
	previewSource: null,
	buyerAsset: "",
	activeSource: null,
	saved: false,
	unbound: false,
	undo: [],
});

const isPersonalize = (state) => state.tab === "personalize";
const sourceList = (state) =>
	state.sourceIds.map((id) => SOURCE_BY_ID.get(id)).filter(Boolean);
const assetOf = (assets, key) => (key && assets ? assets[key] || "" : "");

/* ── vùng nhỏ ────────────────────────────────────────────────────────── */

function toggleMarkup(state) {
	return `<button type="button" id="ui-personalize-toggle" class="ui-toggle${state.enabled ? " is-on" : ""}" role="switch" aria-checked="${state.enabled}" aria-label="Personalize image" data-ui-action="toggle-personalize"><span class="ui-toggle-thumb"></span></button>`;
}

function stackThumbnail(assets, keys) {
	const slots = [
		{ left: 30.34, top: 10.37, size: 29.63, rotate: 8 },
		{ left: 0, top: 7.68, size: 29.63, rotate: -8 },
		{ left: 14.65, top: 0, size: 31.92, rotate: 0 },
	];
	const cards = slots
		.map((slot, index) => {
			const src = assetOf(assets, keys[index]);
			if (!src) return "";
			return `<span class="ui-stack-card" style="left:${slot.left}%;top:${slot.top}%;width:${slot.size}%;height:${slot.size}%;transform:rotate(${slot.rotate}deg)"><img src="${src}" alt=""></span>`;
		})
		.join("");
	return `<span class="ui-stack" aria-hidden="true">${cards}</span>`;
}

function sourceCard(state, assets, source) {
	const checked = state.sourceIds.includes(source.id);
	return `<div class="ui-card${checked ? " is-on" : ""}" id="ui-source-${source.id}" data-ui-action="choose-source" data-source-id="${source.id}">
  <button type="button" class="ui-check${checked ? " is-on" : ""}" role="checkbox" aria-checked="${checked}" aria-label="${source.name}" data-ui-action="choose-source" data-source-id="${source.id}">${checked ? icon("check", 12, 3) : ""}</button>
  ${stackThumbnail(assets, source.items)}
  <button type="button" class="ui-card-name" data-ui-action="choose-source" data-source-id="${source.id}">${source.name}</button>
  <button type="button" class="ui-eye" id="ui-eye-${source.id}" aria-label="Preview ${source.name}" aria-haspopup="dialog" aria-expanded="${state.previewSource === source.id}" data-ui-action="open-preview" data-source-id="${source.id}">${icon("eye", 16)}</button>
</div>`;
}

/* ── top bar ─────────────────────────────────────────────────────────── */
function topbarMarkup(state) {
	const saving = state.saving === true || state.save === "saving";
	const saved = state.saved === true || state.save === "saved";
	const label = saving ? "Saving…" : saved ? "Saved" : "Save";
	return `<header class="ui-topbar" id="ui-topbar" data-node="ui-panel">
  <div class="ui-title-pill">
    <button type="button" class="ui-logo" aria-label="Back to artwork list" disabled aria-disabled="true">${LOGO}</button>
    <span class="ui-vline"></span>
    <button type="button" class="ui-title" title="Untitled Artwork" disabled aria-disabled="true"><span>Untitled Artwork</span></button>
  </div>
  <div class="ui-topbar-right">
    <button type="button" class="ui-pages" disabled aria-disabled="true">${icon("copy", 16)}<span>Pages 1</span></button>
    <div class="ui-size-chip"><button type="button" class="ui-size-btn" disabled aria-disabled="true">${icon("scaling", 16)}<span>${state.geometry.layoutWidth} x ${state.geometry.layoutHeight} (px)</span></button></div>
    <button type="button" class="ui-save${saving ? " is-busy" : ""}${saved ? " is-done" : ""}" id="ui-save" data-ui-action="save"${saving ? ' disabled aria-disabled="true"' : ""}><span>${label}</span></button>
    <span class="ui-save-status" id="ui-save-status" role="status" aria-live="polite">${saving ? "Saving artwork…" : saved ? "All changes saved" : ""}</span>
  </div>
</header>`;
}

const LOGO =
	'<svg class="ui-logo-mark" width="28" height="16" viewBox="0 0 28 16" fill="none" aria-hidden="true"><path d="M16.1649 0.00539858C19.7132 -0.190943 17.5611 5.02032 16.7036 7.14266C17.5256 5.87661 23.622 -3.06157 25.367 1.64381C25.9736 3.27887 23.9991 7.62162 23.3057 9.54935C24.2862 8.82929 25.7779 6.90664 26.8146 7.02589C27.8512 7.14515 27.1001 8.40223 26.8437 8.99796C25.5752 11.9496 23.2228 14.4384 20.8878 15.6126C19.755 16.1813 17.7568 16.3813 17.3576 14.3627C16.9285 12.2501 18.0621 9.79911 18.7831 8.0195C17.2227 10.264 15.6978 12.328 13.9118 14.2427C12.8445 15.2526 9.71271 17.536 9.02087 14.3746C8.55386 12.2436 10.1466 9.02283 10.9907 7.14915C8.62566 9.86506 6.69767 13.1875 3.92086 15.1942C1.33968 17.0603 -0.865993 15.4147 0.337818 11.2976C1.61578 6.92535 4.4352 2.9276 7.45024 0.728487C8.00482 0.324344 8.91201 0.0863742 9.51077 0.442838C10.997 1.31221 9.73165 4.30004 9.25517 5.62902C11.2258 3.17259 13.4228 0.542526 16.1649 0.00539858Z" fill="currentColor"/></svg>';

/* ── rail trái (7 tool, 3 nhóm) ───────────────────────────────────────── */

const RAIL_GROUPS = [
	[
		{ label: "Text", icon: "type" },
		{ label: "Image", icon: "imagePlus" },
		{ label: "Vector", icon: "flower" },
		{ label: "More", icon: "circlePlus" },
	],
	[
		{ label: "Object", icon: "smile" },
		{ label: "Styles", icon: "swatchBook" },
	],
	[{ label: "Layer", icon: "layers" }],
];

function railMarkup(state) {
	const activeTool = state.presetOpen
		? String(state.preset || "").toLowerCase()
		: "";
	const groups = RAIL_GROUPS.map(
		(group) =>
			`<div class="ui-rail-group">${group
				.map((tool) =>
					tool.label === "Image"
						? `<button type="button" class="ui-rail-btn${activeTool === "image" ? " is-active" : ""}" aria-label="Image" title="Image" aria-pressed="${activeTool === "image"}" data-ui-action="open-preset" data-ui-payload="image" data-tool="Image">${icon(tool.icon, 20, 1.8)}<span>Image</span></button>`
						: `<button type="button" class="ui-rail-btn" aria-label="${tool.label}" title="${tool.label} (chưa có trong bản mẫu)" aria-pressed="false" disabled aria-disabled="true" data-tool="${tool.label}">${icon(tool.icon, 20, 1.8)}<span>${tool.label}</span></button>`,
				)
				.join("")}</div>`,
	).join('<hr class="ui-rail-hr">');
	return `<aside class="ui-rail" id="ui-rail" data-node="ui-panel" aria-label="Artwork tools">${groups}</aside>`;
}
/* ── tool panel 262px ────────────────────────────────────────────────── */

function toolPanelMarkup(state, assets) {
	if (state.panelView === "chooser") {
		return `<section class="ui-toolpanel" id="ui-tool-panel" data-node="ui-panel" aria-label="Image presets">
  <div class="ui-tool-head"><p>Choose image</p><button type="button" class="ui-close" aria-label="Close" data-ui-action="close-preset">${icon("x", 16)}</button></div>
  <div class="ui-tool-search"><span class="ui-search-field">${icon("search", 16)}<span>Search all libraries...</span></span></div>
  <div class="ui-divider"></div>
  <div class="ui-chooser">
    <p class="ui-chooser-hint">Library · 3 collections</p>
    ${EDITOR_UI_SOURCES.map(
			(
				source,
			) => `<button type="button" class="ui-strip" data-ui-action="add-source" data-source-id="${source.id}">
        <span class="ui-strip-head"><span class="ui-strip-name">${source.name}</span><span class="ui-strip-all">View all</span></span>
        <span class="ui-strip-row">${source.items.map((key) => `<span class="ui-tile">${assetOf(assets, key) ? `<img src="${assetOf(assets, key)}" alt="">` : ""}</span>`).join("")}<span class="ui-tile-more">${icon("arrowRight", 16)}</span></span>
      </button>`,
		).join("")}
  </div>
</section>`;
	}
	return `<section class="ui-toolpanel" id="ui-tool-panel" data-node="ui-panel" aria-label="Image presets">
  <div class="ui-tool-head"><p>Image</p><button type="button" class="ui-close" aria-label="Close" data-ui-action="close-preset">${icon("x", 16)}</button></div>
  <div class="ui-divider"></div>
  <div class="ui-presets">
    <button type="button" class="ui-preset" disabled aria-disabled="true">${assetOf(assets, "hair") ? `<img src="${assetOf(assets, "hair")}" alt="">` : ""}<span>Add Dynamic Image</span></button>
    <button type="button" class="ui-preset" disabled aria-disabled="true">${assetOf(assets, "hairAlt") ? `<img src="${assetOf(assets, "hairAlt")}" alt="">` : ""}<span>Add Image Placeholder</span></button>
  </div>
</section>`;
}

/* ── canvas ──────────────────────────────────────────────────────────── */

const CORNERS = ["nw", "ne", "sw", "se"];
const EDGES = ["n", "e", "s", "w"];

function selectionMarkup() {
	return `<div class="ui-selection" aria-hidden="true">
  <span class="ui-rotator"></span>
  ${CORNERS.map((corner) => `<span class="ui-handle ui-handle-${corner}"></span>`).join("")}
  ${EDGES.map((edge) => `<span class="ui-handle-edge ui-handle-${edge}"></span>`).join("")}
</div>`;
}

function layoutToolbarMarkup() {
	return `<div class="ui-layout-toolbar" id="ui-layout-toolbar" data-node="ui-panel" aria-label="Layout actions">
  <button type="button" class="ui-tb" disabled aria-disabled="true">${icon("filePlus", 20, 1.8)}<span>Create new layout</span></button>
  <button type="button" class="ui-tb" disabled aria-disabled="true">${icon("pencilLine", 20, 1.8)}<span>Rename layout</span></button>
  <button type="button" class="ui-tb" disabled aria-disabled="true"><span class="ui-swatch-dot" aria-hidden="true"></span><span>Background color</span>${icon("chevronDown", 20, 1.8)}</button>
  <span class="ui-tb-divider"></span>
  <button type="button" class="ui-tb ui-tb-icon" disabled aria-disabled="true" aria-label="Delete layout">${icon("trash2", 20, 1.8)}</button>
  <button type="button" class="ui-tb ui-tb-icon" disabled aria-disabled="true" aria-label="More layout actions">${icon("ellipsis", 20, 1.8)}</button>
</div>`;
}

function boardMarkup(state, assets) {
	// Board hiển thị ảnh thiết kế của tài liệu; bản thử và graphic Plugin tách riêng.
	const key = state.hostDesignAssetKey || state.assetKey || "hair";
	const design = assetOf(assets, key);
	return `<div class="ui-board-wrap">
  <p class="ui-board-title">Layout #1</p>
  <div class="ui-board" id="ui-board" data-node="ui-canvas" data-ui-selected="${state.selected || ""}" data-ui-asset="${key}">
    <div class="ui-board-bg" id="ui-board-bg" data-ui-action="deselect" aria-hidden="true"></div>
    <div class="ui-hair-layer" style="opacity:${(state.opacity / 100).toFixed(2)}">${design ? `<img src="${design}" alt="Dynamic image layer">` : ""}</div>
    ${selectionMarkup()}
  </div>
</div>`;
}

function buyerPreviewMarkup(state, assets) {
	if (!isPersonalize(state) || !state.buyerPreview) return "";
	const sources = sourceList(state);
	const buyerAsset = state.buyerAsset || "";
	const invalid = state.validationState === "invalid";
	// 1 nguồn → hiển nhiên đang xem nguồn đó. Nhiều nguồn → phải có chỉ định:
	// activeSource của parent, hoặc nguồn chứa ảnh đang thử. Không lấy nguồn đầu.
	const active =
		sources.length === 1
			? sources[0]
			: (state.activeSource &&
					sources.find((source) => source.id === state.activeSource)) ||
				(buyerAsset
					? sources.find((source) => source.items.includes(buyerAsset))
					: null) ||
				null;
	// Cấu hình nháp không hợp lệ → không vẽ ảnh cũ dù buyerAsset còn giá trị.
	const picked = !invalid && buyerAsset ? assetOf(assets, buyerAsset) : "";
	const stage = `<div class="ui-buyer-stage"${invalid ? ' data-ui-blocked="true"' : ""}><div class="ui-buyer-board">${picked ? `<img src="${picked}" alt="${EDITOR_UI_ITEM_NAMES[buyerAsset] ?? buyerAsset}">` : ""}</div></div>`;
	const swatch =
		sources.length === 1
			? ""
			: `<div class="ui-bp-group"><span class="ui-bp-label">Swatch</span><div class="ui-bp-row">${
					sources.length === 0
						? '<p class="ui-bp-hint">No collections selected</p>'
						: sources
								.map(
									(source) =>
										`<button type="button" class="ui-bp-opt${source.id === active?.id ? " is-on" : ""}" aria-label="${source.name}" aria-pressed="${source.id === active?.id}" data-ui-action="buyer-source" data-ui-payload="${source.id}">${assetOf(assets, source.items[0]) ? `<img src="${assetOf(assets, source.items[0])}" alt="">` : ""}</button>`,
								)
								.join("")
				}</div></div>`;
	// Chưa chỉ định nguồn đang xem → danh sách ảnh rỗng (không tự lấy nguồn đầu).
	const items = !active
		? ""
		: `<div class="ui-bp-group"><span class="ui-bp-label">${active.name}</span><div class="ui-bp-row">${active.items
				.map(
					(key) =>
						`<button type="button" class="ui-bp-opt ui-bp-btn${buyerAsset === key ? " is-on" : ""}" aria-label="${EDITOR_UI_ITEM_NAMES[key] ?? key}" aria-pressed="${buyerAsset === key}" data-ui-action="buyer-asset" data-ui-payload="${key}" data-asset-id="${key}">${assetOf(assets, key) ? `<img src="${assetOf(assets, key)}" alt="">` : ""}</button>`,
				)
				.join("")}</div></div>`;
	return `<div class="ui-buyer" id="ui-buyer-preview" data-node="ui-panel" aria-label="Buyer preview">
  <div class="ui-buyer-head">
    <span class="ui-buyer-title">Buyer preview ${icon("info", 12)}</span>
    ${state.demoPreviewToggle ? `<button type="button" class="ui-buyer-toggle" aria-label="Hide buyer preview" aria-pressed="true" data-ui-action="toggle-buyer-preview">${icon("x", 16)}</button>` : ""}
  </div>
  <aside class="ui-buyer-card">${stage}${`<div class="ui-buyer-scroll">${swatch}${items}</div>`}</aside>
</div>`;
}

function canvasToolbarMarkup(state) {
	return `<div class="ui-canvas-toolbar" id="ui-canvas-toolbar" data-node="ui-panel" role="toolbar" aria-label="Canvas tools">
  <button type="button" class="ui-ctool is-active" title="Select (V)" aria-label="Select" aria-pressed="true" disabled aria-disabled="true">${icon("mousePointer", 16)}</button>
  <button type="button" class="ui-ctool" title="Hand tool (H)" aria-label="Hand tool" aria-pressed="false" disabled aria-disabled="true">${icon("hand", 16)}</button>
  <span class="ui-ctool-divider"></span>
  <button type="button" class="ui-ctool" title="Undo (⌘Z)" aria-label="Undo" data-ui-action="undo"${state.undo?.length && !isPersonalize(state) ? "" : ' disabled aria-disabled="true"'}>${icon("undo2", 16)}</button>
  <button type="button" class="ui-ctool" title="Redo (⌘⇧Z)" aria-label="Redo" disabled aria-disabled="true">${icon("redo2", 16)}</button>
  <span class="ui-ctool-divider"></span>
  <button type="button" class="ui-zoom" aria-label="Zoom level" disabled aria-disabled="true">100% ${icon("chevronDown", 16)}</button>
  <span class="ui-ctool-divider"></span>
  <button type="button" class="ui-ctool" aria-label="Help" disabled aria-disabled="true">${icon("circleHelp", 16)}</button>
</div>`;
}

/* ── property panel 273px ────────────────────────────────────────────── */

const ALIGN_GLYPHS = [
	'<rect x="1" y="3" width="1.5" height="10"/><rect x="4" y="5" width="8" height="6"/>',
	'<rect x="7.25" y="3" width="1.5" height="10"/><rect x="3" y="5" width="10" height="6"/>',
	'<rect x="13.5" y="3" width="1.5" height="10"/><rect x="4" y="5" width="8" height="6"/>',
	'<rect x="3" y="1" width="10" height="1.5"/><rect x="5" y="4" width="6" height="8"/>',
	'<rect x="3" y="7.25" width="10" height="1.5"/><rect x="5" y="3" width="6" height="10"/>',
	'<rect x="3" y="13.5" width="10" height="1.5"/><rect x="5" y="4" width="6" height="8"/>',
];

function alignRowMarkup() {
	return `<div class="ui-align-row" role="group" aria-label="Align layer">${ALIGN_GLYPHS.map(
		(glyph, index) =>
			`<button type="button" class="ui-align" aria-label="Align ${["left", "center", "right", "top", "middle", "bottom"][index]} (chưa có trong bản mẫu)" aria-pressed="false" disabled aria-disabled="true" data-align="${index}"><svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">${glyph}</svg></button>`,
	).join("")}</div>`;
}

function designBodyMarkup(state) {
	return `<section class="ui-section">
  <div class="ui-section-head"><span class="ui-section-title">Transform <span class="ui-section-sub">px</span></span><button type="button" class="ui-section-more" aria-label="Transform options" disabled aria-disabled="true">${icon("ellipsis", 16)}</button></div>
  ${alignRowMarkup()}
  <div class="ui-field-row">
    <label class="ui-field"><span>W</span><input value="${state.geometry.layerWidth}" inputmode="numeric" aria-label="Width" disabled aria-disabled="true"></label>
    <label class="ui-field"><span>H</span><input value="${state.geometry.layerHeight}" inputmode="numeric" aria-label="Height" disabled aria-disabled="true"></label>
    <button type="button" class="ui-link-btn" aria-label="Lock aspect ratio" aria-pressed="true" disabled aria-disabled="true">${icon("layers", 14)}</button>
  </div>
  <div class="ui-field-row">
    <label class="ui-field"><span>R</span><input value="${state.geometry.rotation}" inputmode="numeric" aria-label="Rotation" disabled aria-disabled="true"></label>
  </div>
</section>
<div class="ui-section-divider"></div>
<section class="ui-section">
  <div class="ui-section-head"><span class="ui-section-title">Appearances</span></div>
  <div class="ui-slider-row"><span class="ui-label">Opacity</span><span class="ui-value" id="ui-opacity-value">${state.opacity}%</span></div>
  <input class="ui-range" id="ui-opacity" type="range" min="0" max="100" step="1" value="${state.opacity}" style="--ui-range:${state.opacity}%" aria-label="Opacity" data-ui-action="opacity">
</section>`;
}

function personalizeBodyMarkup(state, assets) {
	const enabled = state.enabled;
	const sources = enabled
		? state.unbound
			? `<div class="ui-empty">
      <span class="ui-empty-art" aria-hidden="true">${assetOf(assets, "hair") ? `<img src="${assetOf(assets, "hair")}" alt="">` : ""}</span>
      <p class="ui-empty-text">Choose a clipart from your library to start personalizing.</p>
      <button type="button" class="ui-btn-neutral" data-ui-action="add-source">Choose images</button>
    </div>`
			: `<div class="ui-sources" id="ui-sources">
      <span class="ui-sources-label">Clipart sources</span>
      <div class="ui-source-list">${EDITOR_UI_SOURCES.map((source) => sourceCard(state, assets, source)).join("")}</div>
    </div>`
		: "";
	return `<section class="ui-section ui-section-flush">
  <div class="ui-pers-head">
    <span class="ui-pers-title">Personalize image</span>
    ${toggleMarkup(state)}
  </div>
  <p class="ui-pers-desc">Set up how Buyers can customize this clipart</p>
  ${sources}
</section>`;
}

function propertyPanelMarkup(state, assets) {
	if (!state.panelOpen || !state.selected) return "";
	const personalize = isPersonalize(state);
	return `<aside class="ui-property" id="ui-property-panel" data-node="ui-panel" aria-label="Image properties">
  <div class="ui-property-head"><p>Dynamic image</p></div>
  <div class="ui-property-tabs">
    <div class="ui-seg" role="tablist" aria-label="Tabs">
      <button type="button" role="tab" id="ui-tab-design" class="ui-seg-tab${personalize ? "" : " is-on"}" aria-selected="${!personalize}" data-ui-action="tab-design"><span>Design</span></button>
      <button type="button" role="tab" id="ui-tab-personalize" class="ui-seg-tab${personalize ? " is-on" : ""}" aria-selected="${personalize}" data-ui-action="tab-personalize"><span>Personalize</span></button>
    </div>
  </div>
  <div class="ui-property-divider"></div>
  <div class="ui-property-body">${personalize ? personalizeBodyMarkup(state, assets) : designBodyMarkup(state)}</div>
</aside>`;
}

/* ── popover xem trước nguồn (Eye) ───────────────────────────────────── */

function previewPopupMarkup(state, assets) {
	if (!state.previewSource) return "";
	const source = SOURCE_BY_ID.get(state.previewSource);
	if (!source) return "";
	const index = EDITOR_UI_SOURCES.findIndex((item) => item.id === source.id);
	return `<div class="ui-preview-pop" id="ui-preview-modal" role="dialog" aria-label="${source.name}" style="--row:${index}" data-node="ui-panel">
  <div class="ui-preview-head"><span>${source.name}</span><button type="button" class="ui-close" aria-label="Close" data-ui-action="close-preview">${icon("x", 16)}</button></div>
  <div class="ui-preview-list">${source.items
		.map(
			(key) =>
				`<div class="ui-preview-row"><span class="ui-preview-tile">${assetOf(assets, key) ? `<img src="${assetOf(assets, key)}" alt="">` : ""}</span><span class="ui-preview-name">${EDITOR_UI_ITEM_NAMES[key] ?? key}</span></div>`,
		)
		.join("")}</div>
</div>`;
}

/* ── khối chính ──────────────────────────────────────────────────────── */

/**
 * editorMarkup(assets, state) → chuỗi HTML của toàn khối Editor.
 * assets: {hair, hairAlt, hairShared, hairLong, hairDark} (dataURL).
 */
export function editorMarkup(assets = {}, state = {}) {
	const s = { ...EDITOR_UI_INITIAL, ...state };
	s.geometry ||= {
		layoutWidth: 1200,
		layoutHeight: 1200,
		layerX: 300,
		layerY: 200,
		layerWidth: 600,
		layerHeight: 450,
		rotation: 0,
	};
	const g = s.geometry;
	const geometryStyle = `--ui-layer-left:${(g.layerX / g.layoutWidth) * 100}%;--ui-layer-top:${(g.layerY / g.layoutHeight) * 100}%;--ui-layer-width:${(g.layerWidth / g.layoutWidth) * 100}%;--ui-layer-height:${(g.layerHeight / g.layoutHeight) * 100}%;--ui-layer-opacity:${s.opacity / 100}`;
	// Tương thích state của editor-model.mjs (parent).
	if (!s.buyerAsset && typeof state.picked === "string")
		s.buyerAsset = state.picked; // tên cũ của renderer
	if (state.propertyPanelOpen === false) s.panelOpen = false;
	if (state.libraryId === null || state.libraryId === "") s.unbound = true;
	if (state.modalOpen) s.panelView = "chooser";
	s.sourceIds = Array.isArray(s.sourceIds) ? s.sourceIds : [];
	s.undo = Array.isArray(s.undo) ? s.undo : [];
	const personalize = isPersonalize(s);
	const html = `<div class="ui-shell${personalize ? " is-personalize" : ""}" id="ui-shell" style="${geometryStyle}" data-node="ui-shell" data-ui-mode="${personalize ? "personalize" : "design"}" data-ui-tab="${s.tab}" data-ui-selected="${s.selected}">
${topbarMarkup(s)}
${personalize ? "" : railMarkup(s)}
${personalize || !s.presetOpen ? "" : toolPanelMarkup(s, assets)}
<div class="ui-canvas" id="ui-canvas" data-node="ui-canvas">
${layoutToolbarMarkup()}
${boardMarkup(s, assets)}
${buyerPreviewMarkup(s, assets)}
${personalize && !s.buyerPreview && s.demoPreviewToggle ? `<button type="button" class="ui-preview-toggle" id="ui-preview-toggle" data-ui-action="toggle-buyer-preview" aria-pressed="false">${icon("eye", 16)}<span>Buyer preview</span></button>` : ""}
${personalize ? `<button type="button" class="ui-back" id="ui-back-to-design" data-ui-action="tab-design">Back to design</button>` : ""}
${canvasToolbarMarkup(s)}
</div>
${propertyPanelMarkup(s, assets)}
${previewPopupMarkup(s, assets)}
</div>`;
	// Mọi control có data-ui-action đều được đánh dấu data-node="ui-control"
	// (hợp đồng DOM với parent: ui-shell / ui-panel / ui-canvas / ui-control).
	return html.replace(
		/<(button|input)([^>]*data-ui-action="[^"]+"[^>]*)>/g,
		(match, tag, attrs) =>
			attrs.includes("data-node=")
				? match
				: `<${tag}${attrs} data-node="ui-control">`,
	);
}

/**
 * Giữ focus qua lần render lại toàn khối (innerHTML) — cần cho slider/checkbox
 * khi người dùng thao tác bằng bàn phím.
 *
 *   editorUiPreserveFocus(root, () => { root.innerHTML = editorMarkup(assets, state); });
 */
export function editorUiPreserveFocus(root, apply) {
	const doc = root?.ownerDocument;
	const active = doc?.activeElement;
	const key = active && root.contains(active) ? active.id : null;
	apply();
	if (!key || !/^ui-[a-z-]+$/.test(key)) return;
	const next = root.querySelector(`#${key}`);
	if (next && typeof next.focus === "function") next.focus();
}
