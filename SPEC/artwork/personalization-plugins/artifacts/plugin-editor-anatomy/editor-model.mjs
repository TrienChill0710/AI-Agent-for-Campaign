export const EDITOR_SOURCES = {
	short: { name: "Tóc ngắn", assets: ["hair", "hairAlt", "hairShared"] },
	long: { name: "Tóc rẽ ngôi", assets: ["hairLong", "hairDark", "hairShared"] },
};
export const EDITOR_ASSET_NAMES = {
	hair: "Tóc vàng",
	hairAlt: "Tóc đen",
	hairShared: "Tóc xám",
	hairLong: "Tóc vàng rẽ ngôi",
	hairDark: "Tóc đen rẽ ngôi",
};
export const copyEditor = (value) => structuredClone(value);
const toolConfig = (s) => ({ enabled: s.enabled, sourceIds: [...s.sourceIds] });
const names = (ids) =>
	ids.map((id) => EDITOR_SOURCES[id]?.name || id).join(" + ") ||
	"Chưa chọn bộ sưu tập";
const snap = (s) => ({
	config: toolConfig(s),
	assetKey: s.assetKey,
	applied: copyEditor(s.applied),
	lastValidGraphic: copyEditor(s.lastValidGraphic),
	opacity: s.opacity,
	validationState: s.validationState,
	validationIssues: copyEditor(s.validationIssues),
	acceptedRevision: s.acceptedRevision,
	issue: s.issue,
	scenario: s.scenario,
});
const step = (node, owner, title, input, output, detail, status = "ok") => ({
	node,
	owner,
	title,
	input,
	output,
	detail,
	status,
});
export function initialEditor() {
	return {
		tab: "personalize",
		selected: true,
		panelOpen: true,
		presetOpen: false,
		enabled: true,
		sourceIds: ["short"],
		assetKey: "hair",
		opacity: 100,
		geometry: {
			layoutWidth: 1200,
			layoutHeight: 1200,
			layerX: 300,
			layerY: 200,
			layerWidth: 600,
			layerHeight: 450,
			rotation: 0,
		},
		buyerPreview: true,
		buyerAsset: "",
		activeSource: "",
		modalOpen: false,
		modalLevel: "root",
		libraryId: "hair-library",
		previewSource: "",
		applied: { enabled: true, sourceIds: ["short"] },
		lastValidGraphic: { assetKey: "hair" },
		revision: 1,
		acceptedRevision: 1,
		publishedRevision: null,
		validationState: "valid",
		validationIssues: [],
		undo: [],
		saved: false,
		issue: "",
		scenario: "ok",
		eventKey: "mount",
		eventCount: 0,
	};
}
export function editorBuyerAssets(s) {
	if (s.validationState !== "valid") return [];
	return [
		...new Set(s.sourceIds.flatMap((id) => EDITOR_SOURCES[id]?.assets || [])),
	];
}
export function resolveEditor(s, context = "design") {
	if (context === "design")
		return {
			status: "ok",
			assetKey: s.assetKey,
			visible: true,
			owner: "host",
			reason: "Ảnh thiết kế do MakeIt giữ, độc lập với bản nháp Plugin.",
		};
	if (s.validationState !== "valid")
		return {
			status: "blocked",
			assetKey: "",
			visible: false,
			reason: s.issue || "Bản nháp thiếu nguồn: chưa tạo đồ họa hợp lệ mới.",
		};
	if (context === "buyer" && s.enabled) {
		const source =
			s.activeSource || (s.sourceIds.length === 1 ? s.sourceIds[0] : "");
		const valid =
			editorBuyerAssets(s).includes(s.buyerAsset) &&
			!!EDITOR_SOURCES[source]?.assets.includes(s.buyerAsset);
		return {
			status: valid ? "ok" : "empty",
			assetKey: valid ? s.buyerAsset : "",
			visible: valid,
			reason: valid
				? "Ảnh đang thử thuộc nguồn Seller đã cho phép"
				: "Chưa có ảnh được chọn: preview tạm ẩn Tóc, không tự lấy ảnh đầu tiên.",
		};
	}
	return {
		status: "ok",
		assetKey: s.assetKey,
		visible: true,
		reason: "Ảnh thiết kế của Seller",
	};
}
export function editorGraphic(s) {
	return resolveEditor(s, s.buyerPreview ? "buyer" : "design");
}
export function editorTransition(current, action) {
	const s = copyEditor(current),
		before = snap(current);
	s.eventKey = action.type;
	s.eventCount++;
	let flow = [],
		changed = false,
		accepted = false;
	const uiOnly = [
		"mount",
		"select-image",
		"open-panel",
		"close-panel",
		"deselect",
		"close-preset",
		"open-preset",
		"tab-design",
		"tab-personalize",
		"open-chooser",
		"close-chooser",
		"chooser-library",
		"chooser-root",
		"view-source",
		"close-preview",
		"save",
	];
	if (uiOnly.includes(action.type)) {
		if (action.type === "select-image") {
			s.selected = true;
			s.panelOpen = true;
			s.tab = "design";
			s.buyerPreview = false;
			s.previewSource = "";
		}
		if (action.type === "open-panel") {
			s.selected = true;
			s.panelOpen = true;
			s.tab = s.tab || "design";
		}
		if (["close-panel", "deselect"].includes(action.type)) {
			s.panelOpen = false;
			s.selected = false;
			s.tab = null;
			s.buyerPreview = false;
			s.previewSource = "";
		}
		if (action.type === "close-preset") s.presetOpen = false;
		if (action.type === "open-preset") {
			s.presetOpen = true;
			s.preset = action.id || "image";
		}
		if (action.type === "tab-design") {
			s.tab = "design";
			s.buyerPreview = false;
			s.previewSource = "";
		}
		if (action.type === "tab-personalize") {
			s.tab = "personalize";
			s.panelOpen = true;
			s.selected = true;
			s.previewSource = "";
			s.buyerPreview = true;
		}
		if (action.type === "open-chooser") s.modalOpen = true;
		if (action.type === "close-chooser") s.modalOpen = false;
		if (action.type === "chooser-library")
			s.modalLevel = action.id || "library";
		if (action.type === "chooser-root") s.modalLevel = "root";
		if (action.type === "view-source") s.previewSource = action.id;
		if (action.type === "close-preview") s.previewSource = "";
		if (action.type === "save") s.saved = true;
		const close = ["close-panel", "deselect"].includes(action.type);
		flow = [
			step(
				"ui-control",
				"Seller",
				close
					? "Bỏ chọn ảnh, đóng vùng thiết lập"
					: action.type === "save"
						? "Bấm Save"
						: s.tab === "design"
							? "Xem tab Design"
							: "Xem tab Personalize",
				"Công cụ Tóc trong Artwork",
				close
					? "Không còn panel của ảnh"
					: action.type === "save"
						? "Giữ bản mẫu trong phiên"
						: "UI của công cụ đang chọn",
				"Mở/đóng panel và xem tab không sửa dữ liệu. Save trong artifact chỉ giữ trạng thái trong phiên trang.",
			),
			step(
				"route",
				"MakeIt · chọn công cụ",
				"Nối panel với đúng đối tượng",
				"Layout #1 · Tóc",
				close ? "Bỏ vùng UI, giữ công cụ" : "Tóc · " + s.tab,
				"Khi mở lại, MakeIt đọc cấu hình đã lưu, không tạo công cụ mới.",
			),
			step(
				"schema",
				"MakeIt · dựng panel",
				"Dựng component từ khai báo Plugin",
				"Schema + khai báo UI",
				"Switch và danh sách collection",
				"Theo quy hoạch, Plugin chọn trường/component; MakeIt dựng panel. Tên UI trong hình bám các component của FE hiện tại.",
			),
			step(
				"draft",
				"Plugin · định nghĩa",
				"Giữ cấu hình công cụ đang có",
				names(s.sourceIds),
				s.enabled ? "Khả năng chọn ảnh bật" : "Khả năng chọn ảnh tắt",
				"config_schema/config_defaults có trong khai báo. initialize chỉ dùng khi cần tạo công cụ mới; chọn lại không khởi tạo/reset.",
			),
			step(
				"document",
				"MakeIt · Artwork",
				"Giữ nguyên bản tài liệu",
				"Bản " + s.revision,
				"Không tăng revision hoặc thêm Undo",
				"Đóng panel không xóa tool hoặc nguồn. Khả năng xuất bản vẫn phụ thuộc validation_state của bản nháp.",
			),
			step(
				"ui-canvas",
				"Seller",
				"Artwork vẫn còn ảnh thiết kế",
				"Ảnh được giữ bởi tài liệu",
				EDITOR_ASSET_NAMES[s.assetKey],
				"Thử tick một nguồn ở Personalize để theo dõi một thay đổi dữ liệu.",
			),
		];
	} else if (action.type === "opacity") {
		const value = Number(action.value),
			valid = Number.isFinite(value) && value >= 0 && value <= 100;
		if (valid) {
			s.opacity = value;
			changed = value !== current.opacity;
			if (s.validationState === "valid") s.issue = "";
		} else s.issue = "Opacity phải từ 0 đến 100%.";
		flow = [
			step(
				"ui-control",
				"Seller",
				"Chỉnh Opacity trong Design",
				"Opacity hiện tại",
				value + "%",
				"Control thuộc ImageDesignTab / Appearances.",
			),
			step(
				"route",
				"MakeIt · tài liệu",
				"Cập nhật thuộc tính ghép ảnh",
				"Giá trị control",
				valid ? value + "%" : "Giữ giá trị trước",
				"FE hiện tại gọi updateLayerBounds({opacity}). Trong ví dụ này opacity thuộc tài liệu MakeIt, không gửi trong cấu hình riêng của Plugin.",
			),
			step(
				"resolve",
				"Plugin · không nhận thay đổi",
				"Nội dung và nguồn ảnh giữ nguyên",
				EDITOR_ASSET_NAMES[s.assetKey],
				"Không gọi changeConfiguration",
				"Đường này bỏ qua xử lý cấu hình Plugin. MakeIt áp opacity một lần khi ghép, không áp lại hiệu ứng của Plugin.",
				"bypass",
			),
			step(
				"document",
				"MakeIt · ghép ảnh",
				"Đặt độ đậm lên ảnh một lần",
				"Ảnh thiết kế + Opacity",
				s.opacity + "%",
				"Nguồn cá nhân hóa và nội dung ảnh không đổi.",
				valid ? "ok" : "blocked",
			),
			step(
				"ui-canvas",
				"Seller",
				"Thấy ảnh đổi độ đậm",
				"Kết quả ghép",
				s.opacity + "%",
				"Canvas và lớp kết quả dùng chung giá trị document opacity.",
			),
		];
	} else if (
		["buyer-preview", "buyer-source", "buyer-asset"].includes(action.type)
	) {
		if (action.type === "buyer-preview") {
			s.buyerPreview = action.value === undefined ? true : !!action.value;
			if (s.buyerPreview) {
				s.tab = "personalize";
				s.selected = true;
				s.panelOpen = true;
			}
		}
		if (action.type === "buyer-source") {
			s.activeSource = s.sourceIds.includes(action.id) ? action.id : "";
			if (!EDITOR_SOURCES[s.activeSource]?.assets.includes(s.buyerAsset))
				s.buyerAsset = "";
		}
		if (action.type === "buyer-asset") {
			const source =
				s.activeSource || (s.sourceIds.length === 1 ? s.sourceIds[0] : "");
			s.buyerAsset =
				editorBuyerAssets(s).includes(action.id) &&
				EDITOR_SOURCES[source]?.assets.includes(action.id)
					? action.id
					: "";
			if (s.buyerAsset) s.activeSource = source;
		}
		const g = editorGraphic(s),
			status =
				g.status === "ok" ? "ok" : g.status === "blocked" ? "blocked" : "empty";
		flow = [
			step(
				"ui-control",
				"Seller · thử Buyer preview",
				s.buyerPreview
					? "Thử một ảnh trong nguồn được phép"
					: "Trở về ảnh thiết kế",
				"Nguồn đã tick",
				g.reason,
				"Đây là vùng thử cho Seller trong Editor, không phải Option Set hay cửa hàng thật.",
			),
			step(
				"route",
				"MakeIt · ngữ cảnh preview",
				"Tách dữ liệu thử khỏi ảnh thiết kế",
				"Lựa chọn đang thử",
				g.visible ? EDITOR_ASSET_NAMES[g.assetKey] : "Không có ảnh hiệu lực",
				"Không ghi ảnh buyer chọn đè lên ảnh thiết kế.",
			),
			step(
				"resolve",
				"Plugin · ảnh hiệu lực",
				"Xác định phần Tóc cần tạo",
				g.reason,
				g.visible
					? EDITOR_ASSET_NAMES[g.assetKey]
					: "Chưa có phần Tóc hiệu lực",
				"Một hàm xác định kết quả dùng chung cho ảnh, lời giải thích và lớp output; không tự chọn ảnh đầu tiên.",
				status,
			),
			step(
				"output",
				"Plugin · đồ họa",
				"Trả kết quả của ngữ cảnh thử",
				g.visible ? "Ảnh đã cấp" : "Không có ảnh hiệu lực",
				g.visible ? "GraphicDocument có ảnh" : "Không có đồ họa Tóc mới",
				"Chưa có ảnh hợp lệ thì preview ẩn Tóc. Ảnh thiết kế vẫn do MakeIt giữ ở Artwork.",
				status,
			),
			step(
				"canvas-output",
				"MakeIt · preview",
				"Hiển thị kết quả thử",
				g.visible ? EDITOR_ASSET_NAMES[g.assetKey] : "Ẩn Tóc",
				g.reason,
				"Preview riêng dùng ảnh hiệu lực. Artwork gốc vẫn dùng tài nguyên Seller đã đặt.",
				status,
			),
			step(
				"ui-canvas",
				"Seller",
				"So sánh với Artwork gốc",
				"Kết quả thử",
				g.reason,
				"Đổi lựa chọn thử không tạo revision hoặc Undo cho Artwork.",
			),
		];
	} else if (action.type === "undo") {
		const prev = s.undo.pop();
		if (prev) {
			Object.assign(s, prev.config);
			s.applied = prev.applied;
			s.lastValidGraphic = prev.lastValidGraphic;
			s.opacity = prev.opacity;
			s.assetKey = prev.assetKey;
			s.validationState = prev.validationState;
			s.validationIssues = prev.validationIssues;
			s.issue = prev.issue;
			s.acceptedRevision = prev.acceptedRevision;
			s.revision++;
			s.saved = false;
			s.scenario = prev.scenario;
		}
		if (!s.sourceIds.includes(s.activeSource)) s.activeSource = "";
		if (!editorBuyerAssets(s).includes(s.buyerAsset)) s.buyerAsset = "";
		flow = [
			step(
				"ui-control",
				"Seller",
				"Undo thay đổi dữ liệu",
				"Một thao tác Artwork",
				prev ? "Khôi phục cấu hình và kết quả" : "Chưa có thay đổi để Undo",
				"Không hoàn tác việc mở tab, xem preview hoặc lưu; không đổi tab đang xem.",
			),
			step(
				"document",
				"MakeIt · lịch sử",
				"Khôi phục một bản nhất quán",
				"Cấu hình + graphic cuối hợp lệ",
				"Bản " + s.revision,
				"Lịch sử lưu dữ liệu và đồ họa đồng bộ, độc lập với UI state.",
			),
			step(
				"ui-canvas",
				"Seller",
				"Panel và ảnh phản ánh bản khôi phục",
				names(s.sourceIds),
				EDITOR_ASSET_NAMES[s.assetKey],
				"Bản nháp và bản graphic hợp lệ cuối vẫn được phân biệt.",
			),
		];
	} else if (action.type === "choose-image") {
		if (!EDITOR_ASSET_NAMES[action.id])
			throw new Error("Ảnh mẫu không tồn tại");
		s.assetKey = action.id;
		s.libraryId = "hair-library";
		s.modalOpen = false;
		s.selected = true;
		s.panelOpen = true;
		changed = action.id !== current.assetKey;
		flow = [
			step(
				"ui-control",
				"Seller",
				"Chọn ảnh từ thư viện",
				"Tài nguyên đã chọn",
				EDITOR_ASSET_NAMES[action.id],
				"Đây là thao tác gắn tài nguyên ảnh có sẵn như FE hiện tại.",
			),
			step(
				"route",
				"MakeIt · tài nguyên",
				"Gắn tài nguyên vào layer Image",
				"Ảnh từ chooser",
				action.id,
				"Không giả định đây là setting_key riêng của Plugin chưa được khai báo.",
			),
			step(
				"document",
				"MakeIt · Artwork",
				"Lưu tham chiếu ảnh thiết kế",
				"Tài nguyên được cấp",
				"Một thao tác tài liệu",
				"Tài nguyên và nguồn cá nhân hóa là hai dữ liệu khác nhau.",
			),
			step(
				"ui-canvas",
				"Seller",
				"Thấy ảnh thiết kế vừa chọn",
				action.id,
				EDITOR_ASSET_NAMES[action.id],
				"Không tự thay ảnh khi chỉ tick collection.",
			),
		];
	} else {
		if (
			!["toggle-personalize", "source", "simulate-error", "retry"].includes(
				action.type,
			)
		)
			throw new Error("Thao tác mẫu chưa được hỗ trợ: " + action.type);
		if (action.type === "toggle-personalize") {
			s.enabled = action.value === undefined ? !s.enabled : !!action.value;
			s.sourceIds = [];
		}
		if (action.type === "source") {
			s.scenario = "ok";
			if (!EDITOR_SOURCES[action.id])
				throw new Error("Nguồn mẫu không tồn tại");
			s.sourceIds = s.sourceIds.includes(action.id)
				? s.sourceIds.filter((x) => x !== action.id)
				: [...s.sourceIds, action.id];
		}
		if (action.type === "simulate-error") s.scenario = "denied";
		if (action.type === "retry") s.scenario = "ok";
		const candidate = toolConfig(s),
			denied = s.scenario === "denied",
			incomplete = s.enabled && !s.sourceIds.length;
		s.issue = denied
			? "Nguồn đang chọn không được cấp cho lần chạy mẫu này. Giữ kết quả hợp lệ trước."
			: incomplete
				? "Bản nháp còn thiếu nguồn; cần bổ sung trước khi tạo Option Set hoặc xuất bản."
				: "";
		s.validationIssues =
			denied || incomplete
				? [
						{
							code: denied ? "source_denied" : "source_required",
							field_path: "/personalize/sources",
							severity: "error",
							message: s.issue,
						},
					]
				: [];
		s.validationState = denied || incomplete ? "invalid" : "valid";
		changed = JSON.stringify(toolConfig(current)) !== JSON.stringify(candidate);
		if (s.validationState === "valid") {
			s.applied = copyEditor(candidate);
			s.lastValidGraphic = { assetKey: s.assetKey };
			accepted = true;
		}
		if (!s.sourceIds.includes(s.activeSource)) s.activeSource = "";
		if (!editorBuyerAssets(s).includes(s.buyerAsset)) s.buyerAsset = "";
		const g = resolveEditor(s, "plugin"),
			blocked = g.status !== "ok";
		flow = [
			step(
				"ui-control",
				"Seller",
				action.type === "toggle-personalize"
					? s.enabled
						? "Bật Personalize image"
						: "Tắt Personalize image"
					: action.type === "retry"
						? "Thử lại đúng thiết lập đang chỉnh"
						: action.type === "simulate-error"
							? "Thử khi nguồn không được cấp"
							: "Tick / bỏ một collection",
				"Công cụ Tóc",
				s.enabled ? names(s.sourceIds) : "Không mở chọn ảnh cho buyer",
				"Bật/tắt xóa danh sách đã tick như FE. Theo spec, quy tắc cập nhật phụ thuộc do Plugin trả trong cấu hình ứng viên.",
			),
			step(
				"route",
				"MakeIt · chuyển sự kiện",
				"Chuyển đúng thao tác tới Plugin",
				"Component đã đăng ký + giá trị",
				"Event của công cụ Tóc",
				"setting_key/event_key/value xác định thao tác; host không ghi thẳng vào bind rồi bỏ qua logic Plugin.",
			),
			step(
				"draft",
				"Plugin · changeConfiguration",
				"Tính cấu hình ứng viên",
				"Cấu hình hiện hành + event",
				s.enabled ? names(s.sourceIds) : "Khả năng chọn ảnh tắt",
				"Trả toàn bộ cấu hình và validation_issues. Opacity tài liệu không nằm trong cấu hình Plugin này.",
			),
			step(
				"validate",
				"MakeIt + Plugin · kiểm tra",
				"Kiểm tra cấu trúc, nguồn và nghiệp vụ",
				"Cấu hình ứng viên",
				denied
					? "Nguồn chưa được cấp"
					: incomplete
						? "Draft invalid · thiếu nguồn"
						: "Cấu hình valid",
				denied
					? s.issue
					: incomplete
						? "Cho lưu bản nháp thiếu dữ liệu, nhưng chặn sinh Option Set và xuất bản. Không tự chọn nguồn."
						: "Host kiểm tra cấu trúc/phạm vi/quyền; Plugin kiểm tra quy tắc công cụ.",
				blocked ? "blocked" : "ok",
			),
			step(
				"resolve",
				"Plugin · ngữ cảnh thiết kế",
				"Xác định kết quả của bản nháp",
				"Ảnh thiết kế + cấu hình",
				g.visible ? EDITOR_ASSET_NAMES[g.assetKey] : "Không tạo đồ họa mới",
				g.visible
					? "Ảnh thiết kế không đổi khi chỉ đổi nguồn. Chưa có lựa chọn buyer trong ngữ cảnh này."
					: g.reason,
				blocked ? "blocked" : "ok",
			),
			step(
				"output",
				"Plugin · GraphicDocument",
				"Trả đồ họa nếu có kết quả hợp lệ",
				g.visible ? EDITOR_ASSET_NAMES[g.assetKey] : "Không có kết quả mới",
				g.visible
					? "GraphicDocument của công cụ Tóc"
					: "Không có GraphicDocument mới",
				g.visible
					? "Kết quả chỉ thuộc công cụ và ngữ cảnh đang xử lý."
					: "Ảnh Seller còn thấy là ảnh tài liệu giữ trước đó, không phải đồ họa vừa được Plugin nhận.",
				blocked ? "blocked" : "ok",
			),
			step(
				"document",
				"MakeIt · Artwork",
				blocked
					? "Giữ graphic hợp lệ cuối, lưu tình trạng nháp"
					: "Nhận cấu hình và đồ họa đồng thời",
				blocked
					? "Draft invalid + graphic cũ"
					: "Cấu hình valid + đồ họa cùng lần xử lý",
				blocked
					? "Chưa đủ điều kiện xuất bản"
					: "Một revision / một thao tác Undo",
				blocked
					? "Thiếu nguồn có thể lưu nháp; lỗi quyền giữ kết quả hợp lệ trước. Không nhận đồ họa mới rồi gắn nhãn đã xuất bản."
					: "Kiểm tra đích, phiên bản, chuẩn đồ họa và tài nguyên trước khi nhận cùng nhau.",
				blocked ? "draft" : "ok",
			),
			step(
				"ui-canvas",
				"Seller",
				"Thấy ảnh thiết kế và thiết lập riêng",
				"Ảnh tài liệu được giữ",
				EDITOR_ASSET_NAMES[s.assetKey],
				blocked
					? "Panel cho sửa bản nháp; ảnh thiết kế vẫn còn. Buyer preview không nhận ảnh từ bản invalid."
					: "Nguồn thay đổi cho cá nhân hóa, ảnh thiết kế giữ nguyên.",
			),
		];
		if (action.type === "simulate-error") changed = false;
		if (
			action.type === "retry" &&
			current.validationState !== "valid" &&
			accepted
		)
			changed = true;
	}
	if (changed) {
		s.undo.push(before);
		s.revision++;
		s.saved = false;
		if (s.validationState === "valid") s.acceptedRevision = s.revision;
	}
	return { state: s, flow, accepted, changed };
}
