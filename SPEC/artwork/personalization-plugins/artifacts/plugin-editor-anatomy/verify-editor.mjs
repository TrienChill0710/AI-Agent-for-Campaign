import assert from "node:assert/strict";
import {
	initialEditor,
	editorTransition,
	editorGraphic,
	resolveEditor,
	editorBuyerAssets,
} from "./editor-model.mjs";
let checks = 0;
const check = (value, label) => {
	assert.ok(value, label);
	checks++;
};
const go = (s, a) => editorTransition(s, a).state;
let s = initialEditor();
check(
	s.tab === "personalize" && s.panelOpen && s.sourceIds[0] === "short",
	"Ví dụ bắt đầu với Tóc từ thư viện",
);
for (const type of [
	"mount",
	"select-image",
	"tab-design",
	"tab-personalize",
	"close-panel",
	"deselect",
	"open-panel",
	"open-preset",
	"close-preset",
	"open-chooser",
	"close-chooser",
	"chooser-library",
	"chooser-root",
	"view-source",
	"close-preview",
	"save",
]) {
	const original = structuredClone(s),
		r = editorTransition(s, { type, id: "short" });
	assert.deepEqual(s, original);
	assert.deepEqual(r.state.applied, original.applied);
	assert.deepEqual(r.state.lastValidGraphic, original.lastValidGraphic);
	check(
		r.state.revision === original.revision &&
			r.state.undo.length === original.undo.length,
		`${type}: UI không sửa dữ liệu hoặc Undo`,
	);
}
s = go(s, { type: "source", id: "long" });
check(
	s.applied.sourceIds.length === 2 && s.revision === 2,
	"Nhận một bundle valid vào một revision",
);
check(
	resolveEditor(s, "design").assetKey === "hair",
	"Nguồn không thay ảnh thiết kế",
);
s = go(s, { type: "buyer-preview", value: true });
check(
	!editorGraphic(s).visible && editorGraphic(s).status === "empty",
	"Chưa chọn ảnh: không tự lấy đầu tiên",
);
s = go(s, { type: "buyer-source", id: "long" });
s = go(s, { type: "buyer-asset", id: "hairLong" });
check(
	editorGraphic(s).assetKey === "hairLong" && s.assetKey === "hair",
	"Preview và ảnh thiết kế độc lập",
);
s = go(s, { type: "source", id: "long" });
check(
	!s.buyerAsset && !editorGraphic(s).visible,
	"Bỏ nguồn chứa ảnh: xóa input, không fallback",
);
s = go(s, { type: "source", id: "long" });
check(
	!editorGraphic(s).visible,
	"Thêm lại nguồn không tự khôi phục ảnh đã bị xóa",
);
s = go(s, { type: "buyer-source", id: "short" });
s = go(s, { type: "buyer-asset", id: "hairShared" });
s = go(s, { type: "source", id: "short" });
check(
	editorGraphic(s).assetKey === "hairShared",
	"Giữ mã ảnh dùng chung còn hợp lệ",
);
s = go(s, { type: "toggle-personalize", value: false });
check(
	!s.enabled && !s.sourceIds.length && editorGraphic(s).assetKey === "hair",
	"Tắt xóa nguồn như FE và dùng thiết kế",
);
const lastValid = structuredClone(s.applied),
	lastGraphic = structuredClone(s.lastValidGraphic),
	lastAccepted = s.acceptedRevision;
let r = editorTransition(s, { type: "toggle-personalize", value: true });
s = r.state;
check(
	s.enabled && !s.sourceIds.length && s.validationState === "invalid",
	"Bật cho lưu nháp thiếu nguồn",
);
assert.deepEqual(s.applied, lastValid);
assert.deepEqual(s.lastValidGraphic, lastGraphic);
check(
	s.acceptedRevision === lastAccepted && s.publishedRevision === null,
	"Draft invalid không thay bản hợp lệ hoặc xuất bản",
);
check(
	resolveEditor(s, "plugin").status === "blocked" && !editorGraphic(s).visible,
	"Invalid không có graphic Plugin mới",
);
check(
	resolveEditor(s, "design").visible &&
		resolveEditor(s, "design").assetKey === "hair",
	"Design giữ ảnh host dù draft invalid",
);
check(
	s.validationIssues[0]?.field_path === "/personalize/sources" &&
		s.validationIssues[0]?.severity === "error",
	"ValidationIssue thiếu nguồn có cấu trúc",
);
const changedHost = editorTransition(s, {
	type: "choose-image",
	id: "hairAlt",
}).state;
assert.deepEqual(changedHost.applied, s.applied);
assert.deepEqual(changedHost.lastValidGraphic, s.lastValidGraphic);
check(
	changedHost.acceptedRevision === s.acceptedRevision &&
		resolveEditor(changedHost, "design").assetKey === "hairAlt",
	"Thay ảnh host không sửa kết quả Plugin last-valid khi draft invalid",
);
check(
	r.flow.find((f) => f.node === "output").status === "blocked" &&
		r.flow.find((f) => f.node === "document").status === "draft",
	"Lời giải thích khớp trạng thái output và lưu nháp",
);
s = go(s, { type: "source", id: "short" });
check(
	s.validationState === "valid" && s.applied.sourceIds[0] === "short",
	"Bổ sung nguồn nhận cấu hình+graphic mới",
);
s = go(s, { type: "tab-design" });
const config = structuredClone(s.applied);
s = go(s, { type: "opacity", value: 45 });
check(
	s.opacity === 45 && !("opacity" in s.applied),
	"Opacity chỉ thuộc host document",
);
assert.deepEqual(s.applied, config);
check(
	!("opacity" in s.undo.at(-1).config),
	"Private candidate không chứa opacity",
);
s = go(s, { type: "source", id: "long" });
check(
	!("opacity" in s.applied) && s.opacity === 45,
	"Đổi nguồn sau opacity không gửi lại opacity",
);
const tab = s.tab;
s = go(s, { type: "undo" });
check(
	s.tab === tab && s.opacity === 45 && s.applied.sourceIds.length === 1,
	"Undo dữ liệu không hoàn tác UI/tab",
);
s = go(s, { type: "undo" });
check(s.opacity === 100, "Undo thuộc tính host khôi phục đồng bộ");
r = editorTransition(s, { type: "opacity", value: 101 });
check(
	r.state.opacity === s.opacity && !!r.state.issue,
	"Chặn opacity ngoài range",
);
const original = structuredClone(s);
r = editorTransition(s, { type: "simulate-error" });
assert.deepEqual(r.state.sourceIds, s.sourceIds);
assert.deepEqual(r.state.applied, s.applied);
assert.deepEqual(r.state.lastValidGraphic, s.lastValidGraphic);
check(
	r.state.validationState === "invalid" &&
		r.state.revision === s.revision &&
		r.state.issue,
	"Deny candidate hiện tại, không thêm nguồn hay graphic",
);
check(
	r.flow.find((f) => f.node === "output").status === "blocked",
	"Không thể báo GraphicDocument mới khi bị từ chối",
);
s = go(r.state, { type: "retry" });
check(
	!s.issue &&
		s.validationState === "valid" &&
		JSON.stringify(s.applied) === JSON.stringify(original.applied),
	"Retry đúng candidate cũ, không thay nguồn",
);
const rolled = go(s, { type: "undo" });
check(
	rolled.scenario === "denied" &&
		rolled.validationState === "invalid" &&
		rolled.validationIssues.length === 1,
	"Undo retry khôi phục trọn trạng thái validation/scenario",
);
s = go(s, { type: "buyer-preview", value: true });
s = go(s, { type: "buyer-asset", id: "hairAlt" });
r = editorTransition(s, { type: "buyer-asset", id: "hairAlt" });
check(
	r.flow.find((f) => f.node === "resolve").output === "Tóc đen" &&
		r.flow.find((f) => f.node === "output").status ===
			resolveEditor(r.state, "buyer").status,
	"Flow và ảnh dùng chung resolver trong cùng ngữ cảnh",
);
s = go(s, { type: "deselect" });
check(
	s.tab === null && !s.panelOpen && !s.buyerPreview,
	"Deselect xóa UI selection/tab, giữ công cụ",
);
s = go(s, { type: "select-image" });
check(
	s.tab === "design" && s.panelOpen && !s.buyerPreview,
	"Chọn lại mở Design, không giữ Buyer preview trái mode",
);
s = go(s, { type: "source", id: "long" });
check(editorBuyerAssets(s).length === 5, "Hợp nguồn khử ảnh trùng");
s = go(s, { type: "save" });
s = go(s, { type: "tab-personalize" });
check(s.saved, "Xem tab không tạo dirty state giả");
for (const action of [
	{ type: "source", id: "short" },
	{ type: "toggle-personalize", value: false },
	{ type: "opacity", value: 30 },
	{ type: "buyer-preview", value: true },
]) {
	const before = initialEditor(),
		copy = structuredClone(before),
		result = editorTransition(before, action);
	assert.deepEqual(before, copy);
	check(
		result.flow.every(
			(f) =>
				f.node &&
				f.owner &&
				f.title &&
				f.input !== undefined &&
				f.output !== undefined &&
				f.detail,
		),
		"Mỗi bước có trách nhiệm và dữ liệu nối đúng thao tác",
	);
}
console.log(`passed · ${checks} kiểm tra mô hình Editor và hợp đồng Plugin`);
