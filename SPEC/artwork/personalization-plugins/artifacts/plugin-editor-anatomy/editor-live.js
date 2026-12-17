const byId = (id) => document.getElementById(id);
const docEscape = (value) =>
	String(value ?? "")
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;");
let editorState = initialEditor(),
	editorFlow = editorTransition(editorState, { type: "mount" }).flow,
	editorStep = 0,
	editorPlaying = false,
	editorTimer = 0,
	inspectorOpen = false,
	inspectedNode = null;
const reducedEditorMotion = matchMedia("(prefers-reduced-motion: reduce)");
function stopEditorTour() {
	editorPlaying = false;
	clearTimeout(editorTimer);
}
function editorAction(action) {
	stopEditorTour();
	const result = editorTransition(editorState, action);
	editorState = result.state;
	editorFlow = result.flow;
	editorStep = result.flow.findIndex((x) => x.status === "blocked");
	if (editorStep < 0)
		editorStep = Math.max(
			0,
			editorFlow.findIndex(
				(x) =>
					x.node ===
					({
						opacity: "document",
						source: "draft",
						"toggle-personalize": "draft",
						"tab-personalize": "schema",
						"buyer-asset": "resolve",
						"buyer-source": "resolve",
					}[action.type] || "route"),
			),
		);
	inspectorOpen = ["simulate-error", "retry"].includes(action.type);
	inspectedNode = null;
	renderEditorPage(true);
}
function decorateEditor() {
	for (const [id, port] of Object.entries({
		"ui-sources": "sources",
		"ui-personalize-toggle": "enable",
		"ui-tab-design": "tab-design",
		"ui-tab-personalize": "tab-personalize",
		"ui-opacity": "opacity",
		"ui-save": "save",
		"ui-buyer-preview": "preview",
	})) {
		const el = byId(id);
		if (el) el.dataset.stackPort = port;
	}
	const hair = byId("ui-board")?.querySelector(".ui-hair-layer");
	if (hair) hair.dataset.stackPort = "hair";
	const ui = byId("editor-mount");
	if (!ui.querySelector('[data-node="ui-control"]')) {
		const el =
			byId(editorState.tab === "personalize" ? "ui-sources" : "ui-opacity") ||
			byId("ui-property-panel") ||
			byId("ui-board");
		if (el) el.dataset.node = "ui-control";
	}
}
function currentStackContext() {
	const f = editorFlow[editorStep],
		g = resolveEditor(
			editorState,
			editorState.eventKey.startsWith("buyer-") && editorState.buyerPreview
				? "buyer"
				: ["source", "toggle-personalize", "simulate-error", "retry"].includes(
							editorState.eventKey,
						)
					? "plugin"
					: "design",
		);
	return {
		eventKey: editorState.eventKey,
		activeNode: inspectedNode || f.node,
		mode: editorState.tab,
		enabled: editorState.enabled,
		sourceNames: editorState.sourceIds.map((id) => EDITOR_SOURCES[id].name),
		appliedNames: editorState.applied.sourceIds.map(
			(id) => EDITOR_SOURCES[id].name,
		),
		assetURL: g.visible ? DEMO_ASSETS[g.assetKey] : null,
		designAssetURL: DEMO_ASSETS[editorState.assetKey],
		opacity: editorState.opacity / 100,
		bypass: editorState.eventKey === "opacity",
		valid: !editorState.issue && editorState.validationState === "valid",
		message: f.detail,
		traceStep: editorStep,
		validationState: editorState.validationState,
		flow: editorFlow,
		revision: editorState.revision,
		issue: editorState.issue,
	};
}
function renderEditorPage(rebuild = false) {
	if (rebuild) {
		const focus = document.activeElement?.id;
		byId("editor-mount").innerHTML = editorMarkup(DEMO_ASSETS, {
			...editorState,
			hostDesignAssetKey: editorState.assetKey,
			selected: editorState.selected ? "hair" : null,
			save: editorState.saved ? "saved" : "idle",
			previewAsset: editorState.buyerAsset,
			buyerAsset: editorState.buyerAsset,
			buyerAssets: editorBuyerAssets(editorState),
			appliedSourceIds: editorState.applied.sourceIds,
			previewSource: editorState.previewSource || null,
			validationState: editorState.validationState,
		});
		decorateEditor();
		if (focus) byId(focus)?.focus({ preventScroll: true });
	}
	renderComponentInspector();
	for (const b of document.querySelectorAll("[data-preset]"))
		b.setAttribute(
			"aria-pressed",
			String(
				(b.dataset.preset === "personalize" &&
					editorState.tab === "personalize") ||
					(b.dataset.preset === "design" && editorState.tab === "design") ||
					(b.dataset.preset === "preview" && editorState.buyerPreview),
			),
		);
	document.querySelector('[data-preset="source"]').disabled =
		!editorState.enabled;
	updateStack(currentStackContext());
	renderComponentCards();
	window.dynamicImageEditor = {
		state: copyEditor(editorState),
		flow: copyEditor(editorFlow),
		step: editorStep,
		graphic: editorGraphic(editorState),
		playing: editorPlaying,
	};
}
function selectEditorStep(i) {
	stopEditorTour();
	inspectorOpen = true;
	inspectedNode = null;
	editorStep = Math.max(0, Math.min(editorFlow.length - 1, i));
	renderEditorPage();
}
function uiActionFromElement(el) {
	const raw = el.dataset.uiAction,
		payload =
			el.dataset.uiPayload ||
			el.dataset.payload ||
			el.dataset.sourceId ||
			el.dataset.assetId ||
			el.dataset.id;
	const map = {
		"select-source": "buyer-source",
		"choose-source": "source",
		"open-preview": "view-source",
		"close-preview": "close-preview",
		"toggle-buyer-preview": "buyer-preview",
		"add-source": "open-chooser",
	};
	let type = map[raw] || raw;
	const a = { type };
	if (payload) a.id = payload;
	if (raw === "toggle-personalize" && el.matches("input")) a.value = el.checked;
	if (type === "opacity") a.value = Number(el.value);
	return a;
}
byId("editor-mount").addEventListener("click", (e) => {
	const el = e.target.closest("[data-ui-action]");
	if (!el || el.disabled || el.matches("input,select")) return;
	const raw = el.dataset.uiAction;
	if (raw === "opacity") return;
	editorAction(uiActionFromElement(el));
});
byId("editor-mount").addEventListener("change", (e) => {
	const el = e.target.closest("[data-ui-action]");
	if (el && el.matches("input,select")) editorAction(uiActionFromElement(el));
});
byId("flow-steps").addEventListener("click", (e) => {
	const el = e.target.closest("[data-flow-step]");
	if (el) selectEditorStep(Number(el.dataset.flowStep));
});
byId("flow-previous").onclick = () => selectEditorStep(editorStep - 1);
byId("flow-next").onclick = () => selectEditorStep(editorStep + 1);
function editorTourTick() {
	if (!editorPlaying) return;
	if (editorStep === editorFlow.length - 1) {
		stopEditorTour();
		renderEditorPage();
		return;
	}
	editorStep++;
	renderEditorPage();
	editorTimer = setTimeout(editorTourTick, 1800);
}
byId("flow-play").onclick = () => {
	if (editorPlaying) {
		stopEditorTour();
		renderEditorPage();
		return;
	}
	if (reducedEditorMotion.matches) {
		selectEditorStep((editorStep + 1) % editorFlow.length);
		return;
	}
	if (editorStep === editorFlow.length - 1) editorStep = 0;
	editorPlaying = true;
	renderEditorPage();
	editorTimer = setTimeout(editorTourTick, 1400);
};
for (const b of document.querySelectorAll("[data-preset]"))
	b.onclick = () => {
		const action = {
			personalize: { type: "tab-personalize" },
			design: { type: "tab-design" },
			source: { type: "source", id: "long" },
			preview: { type: "buyer-preview" },
			select: { type: "select-image" },
		}[b.dataset.preset];
		if (action) {
			if (b.dataset.preset === "source" && editorState.tab !== "personalize")
				editorState = editorTransition(editorState, {
					type: "tab-personalize",
				}).state;
			editorAction(action);
		}
	};
byId("doc-theme").onclick = () => {
	document.body.dataset.theme =
		document.body.dataset.theme === "dark" ? "light" : "dark";
	byId("doc-theme").textContent =
		document.body.dataset.theme === "dark" ? "Giao diện sáng" : "Giao diện tối";
	renderEditorPage(true);
};
byId("demo-reset").onclick = () => {
	stopEditorTour();
	editorState = initialEditor();
	editorFlow = editorTransition(editorState, { type: "mount" }).flow;
	editorStep = 0;
	inspectorOpen = false;
	inspectedNode = null;
	renderEditorPage(true);
};
byId("try-source-error").onclick = () =>
	editorAction({ type: "simulate-error" });
byId("try-source-again").onclick = () => editorAction({ type: "retry" });
window.addEventListener("stack-select", (e) => {
	const index = editorFlow.findIndex((x) => x.node === e.detail?.node);
	if (index >= 0) selectEditorStep(index);
	else {
		stopEditorTour();
		inspectorOpen = true;
		inspectedNode = e.detail?.node;
		renderEditorPage();
	}
});
document.addEventListener("visibilitychange", () => {
	byId("stack-stage").dataset.windowHidden = String(document.hidden);
	if (document.hidden) {
		stopEditorTour();
		renderEditorPage();
	}
});
new IntersectionObserver((entries) => {
	byId("stack-stage").dataset.offscreen = String(!entries[0].isIntersecting);
	if (!entries[0].isIntersecting && editorPlaying) {
		stopEditorTour();
		renderEditorPage();
	}
}).observe(byId("stack-stage"));
reducedEditorMotion.addEventListener("change", () => {
	stopEditorTour();
	renderEditorPage();
});
const COMPONENT_COPY = {
	schema: {
		title: "Hiện các ô thiết lập",
		owner: "MakeIt",
		purpose:
			"Đọc khai báo của Plugin để biết phải hiện công tắc và danh sách bộ sưu tập nào cho ảnh Tóc.",
		short: "Dựng switch và danh sách nguồn trong panel.",
		technical:
			"FE: DynamicMediaPersonalizeTab, CollectionSourcesSection. Quy hoạch: config_schema và khai báo UI của Plugin.",
	},
	route: {
		title: "Chuyển thao tác đến Plugin",
		owner: "MakeIt",
		purpose:
			"Xác định Seller vừa sửa trường nào của ảnh Tóc, rồi chuyển thay đổi đó đến Plugin Dynamic Image.",
		short: "Gửi đúng thay đổi của Tóc tới Plugin.",
		technical:
			"FE: DynamicImagePersonalizeTab. Quy hoạch: setting_key / event_key / value.",
	},
	candidate: {
		title: "Giữ thiết lập Seller vừa chọn",
		owner: "MakeIt",
		purpose:
			"Giữ lựa chọn đang chỉnh để Seller nhìn và sửa được. Chỉ thay kết quả đang dùng khi thay đổi đủ điều kiện.",
		short: "Tách lựa chọn đang sửa khỏi kết quả đã nhận.",
		technical: "Quy hoạch: cấu hình ứng viên và bản hợp lệ đang dùng.",
	},
	draft: {
		title: "Cập nhật thiết lập Tóc",
		owner: "Plugin Dynamic Image",
		purpose:
			"Từ thao tác của Seller, tính lại việc có cho buyer chọn ảnh hay không và những bộ sưu tập nào được dùng.",
		short: "Đổi quyền chọn ảnh và danh sách nguồn.",
		technical: "Quy hoạch: changeConfiguration.",
	},
	validate: {
		title: "Kiểm tra nguồn được phép dùng",
		owner: "MakeIt + Plugin",
		purpose:
			"Kiểm tra nguồn có được cấp và đáp ứng thiết lập không. Bật chọn ảnh mà chưa có nguồn vẫn lưu nháp, nhưng chưa thể sinh Option Set hoặc xuất bản.",
		short: "Kiểm tra quyền dùng nguồn và dữ liệu còn thiếu.",
		technical:
			"Quy hoạch: validateConfiguration, validation_issues và kiểm tra quyền/phạm vi của MakeIt.",
	},
	resolve: {
		title: "Xác định ảnh cần hiển thị",
		owner: "Plugin Dynamic Image",
		purpose:
			"Khi thiết kế, dùng ảnh Seller đã đặt. Khi thử buyer, dùng đúng ảnh đã chọn trong nguồn cho phép; chưa chọn thì ẩn phần Tóc trong preview.",
		short: "Phân biệt ảnh thiết kế với ảnh buyer đang thử.",
		technical: "Quy hoạch: resolve theo ngữ cảnh thiết kế / buyer preview.",
	},
	output: {
		title: "Trả phần hình ảnh cho MakeIt",
		owner: "Plugin Dynamic Image",
		purpose:
			"Mô tả phần Tóc phải vẽ từ ảnh hợp lệ. Plugin trả kết quả để MakeIt ghép, không tự sửa toàn bộ Artwork.",
		short: "Trả mô tả hình ảnh, không vẽ lại cả Artwork.",
		technical: "Quy hoạch: GraphicDocument. Ảnh là tài nguyên được MakeIt cấp.",
	},
	document: {
		title: "Lưu thiết lập cùng kết quả",
		owner: "MakeIt",
		purpose:
			"Nhận thiết lập và kết quả hợp lệ cùng nhau để lưu và Undo nhất quán. Nếu nháp còn lỗi, giữ kết quả hợp lệ trước và cho Seller sửa tiếp.",
		short: "Lưu đồng bộ; lỗi thì giữ kết quả hợp lệ trước.",
		technical:
			"FE: tài liệu Artwork, ArtworkBoardCard là UI hiển thị board. Quy hoạch: nhận cấu hình + đồ họa cùng revision.",
	},
	"canvas-output": {
		title: "Hiển thị kết quả trên canvas",
		owner: "MakeIt",
		purpose:
			"Đặt phần Tóc vào vị trí và kích thước Seller đã thiết kế. Vùng Buyer preview chỉ thử ảnh, không ghi đè ảnh thiết kế gốc.",
		short: "Đặt ảnh vào đúng bố trí, tách preview khỏi bản gốc.",
		technical:
			"FE: ArtworkCanvasStage. Quy hoạch: MakeIt ghép GraphicDocument.",
	},
};
function friendlyOutcome(key, entry) {
	if (!entry) return "Không tham gia thao tác này.";
	const s = editorState,
		names = s.sourceIds.map((id) => EDITOR_SOURCES[id].name).join(" + ");
	if (key === "schema")
		return "Panel hiện switch Personalize image và nguồn ảnh.";
	if (key === "route")
		return editorState.eventKey === "opacity"
			? "Độ đậm được MakeIt xử lý trực tiếp."
			: "Thay đổi đã được gắn đúng vào công cụ Tóc.";
	if (key === "candidate" || key === "draft")
		return s.enabled
			? names
				? "Cho chọn ảnh từ " + names + "."
				: "Đã bật chọn ảnh; cần bổ sung nguồn."
			: "Đã tắt chọn ảnh; dùng ảnh thiết kế.";
	if (key === "validate")
		return s.validationState === "invalid"
			? s.sourceIds.length
				? "Nguồn chưa được cấp; chưa nhận kết quả mới."
				: "Thiếu nguồn: chỉ lưu nháp, chưa được xuất bản."
			: "Nguồn và thiết lập đủ điều kiện.";
	if (key === "resolve") {
		if (entry.status === "bypass")
			return "Không cần Plugin: nội dung ảnh không đổi.";
		if (entry.status === "blocked")
			return "Thiết lập chưa hợp lệ; chưa chọn được ảnh mới.";
		const buyer = s.eventKey.startsWith("buyer-");
		const g = resolveEditor(s, buyer && s.buyerPreview ? "buyer" : "design");
		return g.visible
			? (buyer ? "Ảnh đang thử: " : "Giữ ảnh thiết kế: ") +
					EDITOR_ASSET_NAMES[g.assetKey] +
					"."
			: "Buyer chưa chọn ảnh: preview tạm ẩn Tóc.";
	}
	if (key === "output")
		return entry.status === "blocked"
			? "Chưa trả hình mới vì thiết lập còn lỗi."
			: entry.status === "empty"
				? "Không có ảnh được chọn: phần Tóc tạm ẩn."
				: "MakeIt nhận mô tả phần Tóc để hiển thị.";
	if (key === "document")
		return entry.status === "draft"
			? "Lưu tình trạng nháp; giữ kết quả hợp lệ trước."
			: s.eventKey === "opacity"
				? "Độ đậm mới: " + s.opacity + "%."
				: s.eventKey === "mount" || s.eventKey.startsWith("tab-")
					? "Chỉ xem panel: không sửa Artwork."
					: "Thiết lập và kết quả được giữ đồng bộ.";
	if (key === "canvas-output")
		return s.eventKey.startsWith("buyer-")
			? editorGraphic(s).visible
				? "Chỉ preview thay ảnh; Artwork gốc giữ nguyên."
				: "Preview ẩn Tóc; Artwork gốc vẫn giữ ảnh."
			: s.eventKey === "opacity"
				? "Ảnh thiết kế hiển thị ở độ đậm " + s.opacity + "%."
				: "Ảnh thiết kế vẫn là " + EDITOR_ASSET_NAMES[s.assetKey] + ".";
	return entry.output;
}
function renderComponentCards() {
	for (const [key, copy] of Object.entries(COMPONENT_COPY)) {
		const pad = document.querySelector('.stk-pad[data-node="' + key + '"]');
		if (!pad) continue;
		pad.querySelector("b").textContent = copy.title;
		pad.querySelector("[data-component-purpose]").textContent = copy.short;
		const entry = editorFlow.find(
			(x) => (x.node === "ui-canvas" ? "canvas-output" : x.node) === key,
		);
		pad.querySelector("[data-pad-state]").textContent = friendlyOutcome(
			key,
			entry,
		);
		pad.setAttribute(
			"aria-label",
			copy.title + ". " + copy.short + " Bấm để xem giải thích.",
		);
	}
}
function renderComponentInspector() {
	const flowEntry = editorFlow[editorStep];
	const key =
		inspectedNode ||
		(flowEntry.node === "ui-canvas"
			? "canvas-output"
			: flowEntry.node === "ui-control"
				? "route"
				: flowEntry.node);
	const copy = COMPONENT_COPY[key] || COMPONENT_COPY.route;
	const entry = inspectedNode
		? editorFlow.find((x) => x.node === key)
		: flowEntry;
	const panel = byId("component-inspector");
	panel.hidden = !inspectorOpen;
	byId("business-title").textContent = copy.title;
	byId("business-owner").textContent = copy.owner;
	byId("component-purpose-detail").textContent = copy.purpose;
	byId("component-action").textContent = editorFlow[0].title;
	const inputs = {
		schema: "Danh sách ô thiết lập do Plugin định nghĩa.",
		route: "Thao tác Seller vừa thực hiện trên ảnh Tóc.",
		candidate: "Lựa chọn Seller đang chỉnh trong panel.",
		draft: "Bật / tắt chọn ảnh và các bộ sưu tập vừa tick.",
		validate:
			"Nguồn đã chọn: " +
			(editorState.sourceIds.map((id) => EDITOR_SOURCES[id].name).join(" + ") ||
				"chưa có nguồn") +
			".",
		resolve: editorState.eventKey.startsWith("buyer-")
			? "Ảnh đang thử trong Buyer preview."
			: "Ảnh thiết kế và nguồn Seller đã cho phép.",
		output: "Ảnh hợp lệ được xác định ở bước trước.",
		document: "Thiết lập và phần hình ảnh được trả về.",
		"canvas-output": "Ảnh cùng vị trí, kích thước và độ đậm Seller đã đặt.",
	};
	byId("business-input").textContent = entry
		? inputs[key] || entry.input
		: "Không nhận dữ liệu mới trong thao tác này.";
	byId("business-output").textContent = friendlyOutcome(key, entry);
	byId("business-why").textContent = !entry
		? "Thao tác này không cần gọi đến thành phần đang xem."
		: editorState.eventKey === "source"
			? "Tick nguồn chỉ đổi danh sách ảnh buyer được phép chọn. Ảnh thiết kế trên Artwork vẫn giữ nguyên."
			: editorState.eventKey === "toggle-personalize"
				? "Tắt rồi bật lại sẽ xóa danh sách nguồn đã tick. Seller cần chọn lại nguồn trước khi tạo lựa chọn mua hoàn chỉnh."
				: editorState.eventKey === "opacity"
					? "Độ đậm là cách MakeIt hiển thị ảnh; không làm đổi nguồn hoặc ảnh được chọn."
					: editorState.eventKey.startsWith("buyer-")
						? "Lựa chọn đang thử chỉ đổi Buyer preview. Ảnh thiết kế gốc của Seller không bị thay thế."
						: "Chỉ mở hoặc xem thiết lập không làm thay đổi nội dung Artwork.";
	byId("component-technical").textContent = copy.technical;
	byId("flow-previous").disabled = editorStep === 0;
	byId("flow-next").disabled = editorStep === editorFlow.length - 1;
	byId("flow-play").textContent = editorPlaying
		? "Tạm dừng"
		: "Xem các bước liên quan";
}

byId("inspector-close").onclick = () => {
	inspectorOpen = false;
	renderComponentInspector();
};
document.addEventListener("keydown", (e) => {
	if (e.key === "Escape" && inspectorOpen) {
		inspectorOpen = false;
		renderComponentInspector();
	}
});
initStack();
renderEditorPage(true);
