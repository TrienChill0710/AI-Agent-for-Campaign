import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { editorMarkup } from "./editor-ui.mjs";
import { stackMarkup } from "./stack-view.mjs";
import { initialEditor } from "./editor-model.mjs";
const HERE = dirname(fileURLToPath(import.meta.url));
const assetFiles = {
	hair: 65,
	hairAlt: 66,
	hairShared: 68,
	hairLong: 123,
	hairDark: 124,
};
const assets = Object.fromEntries(
	Object.entries(assetFiles).map(([key, n]) => [
		key,
		"data:image/png;base64," +
			readFileSync(join(HERE, "fixtures", `hair-${n}.png`)).toString("base64"),
	]),
);
const css = ["page.css", "editor-ui.css", "stack.css"]
	.map((f) => readFileSync(join(HERE, f), "utf8"))
	.join("\n");
const plain = (f) =>
	readFileSync(join(HERE, f), "utf8").replace(
		/\bexport\s+(?=(?:const|let|function|class)\b)/g,
		"",
	);
const modelNames =
	"EDITOR_SOURCES,EDITOR_ASSET_NAMES,copyEditor,initialEditor,editorBuyerAssets,editorGraphic,resolveEditor,editorTransition";
const script = `const DEMO_ASSETS=${JSON.stringify(assets)};\nconst {${modelNames}}=(()=>{${plain("editor-model.mjs")}\nreturn {${modelNames}};})();\nconst editorMarkup=(()=>{${plain("editor-ui.mjs")}\nreturn editorMarkup;})();\n${plain("stack-runtime.js")}\n${plain("editor-live.js")}`;
const state = initialEditor();
const editorHTML = `<div id="editor-mount">${editorMarkup(assets, { ...state, selected: "hair", previewSource: null, save: "idle" })}</div>`;
for (const theme of ["light", "dark"]) {
	const html = `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MakeIt · Bóc tách Dynamic Image trong Artwork Editor</title><style>${css}</style></head><body data-theme="${theme}"><main class="page-wrap">
<header class="doc-head"><div class="doc-brand">MakeIt <span>/ ARTWORK ANATOMY</span></div><button id="doc-theme" class="doc-button">${theme === "light" ? "Giao diện tối" : "Giao diện sáng"}</button></header>
<section class="doc-intro"><div><p class="doc-eyebrow">FIGURE 01 · DYNAMIC IMAGE · UI → MAKEIT → PLUGIN → ARTWORK</p><h1>Dynamic Image: từ thao tác đến kết quả</h1></div><p>Thao tác với ảnh Tóc ngay trên Editor. Tách các lớp để xem component nào nhận thay đổi, MakeIt chuyển gì cho Plugin và kết quả nào được đưa trở lại Artwork.</p></section>
<p class="doc-truth"><b>Mặt trên bám UI FE-build.</b> Các lớp MakeIt / Plugin bên dưới mô phỏng <b>spec quy hoạch Plugin</b>, chưa phải runtime đã có trong FE. Dữ liệu và ảnh lấy từ bộ mẫu local; trang không gọi dịch vụ ngoài.</p>
<nav class="action-presets" aria-label="Thử thao tác trên Editor"><button data-preset="select">Chọn ảnh Tóc</button><button data-preset="personalize">Mở Personalize</button><button data-preset="source">Tick / bỏ Tóc rẽ ngôi</button><button data-preset="design">Mở Design</button><button data-preset="preview">Thử Buyer preview</button><button id="demo-reset">Bắt đầu lại</button></nav>
${stackMarkup(editorHTML)}
</main><script type="module">${script.replaceAll("</script", "<\\/script")}</script></body></html>`;
	writeFileSync(
		join(HERE, theme === "light" ? "index.html" : "index-dark.html"),
		html.replace(/[\t ]+$/gm, ""),
	);
	console.log(`wrote ${theme} · ${Buffer.byteLength(html)} bytes`);
}
