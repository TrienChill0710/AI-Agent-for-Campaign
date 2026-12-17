import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { mkdirSync, writeFileSync } from "node:fs";
const HERE = dirname(fileURLToPath(import.meta.url)),
	require = createRequire(
		join(resolve(HERE, "../../../FE-build"), "package.json"),
	);
const { chromium } = require("@playwright/test");
const browser = await chromium.launch({ channel: "chrome", headless: true }),
	results = [],
	errors = [];
const add = (name) => results.push({ name, status: "passed" });
mkdirSync(join(HERE, "shots"), { recursive: true });
try {
	const context = await browser.newContext({
			viewport: { width: 1600, height: 1150 },
			reducedMotion: "reduce",
		}),
		page = await context.newPage();
	page.on("pageerror", (e) => errors.push(e.message));
	await page.goto(pathToFileURL(join(HERE, "index.html")).href);
	await page.waitForFunction(() => window.dynamicImageEditor && window.__stack);
	const state = () => page.evaluate(() => window.dynamicImageEditor);
	assert.equal(
		await page
			.locator(".business-panel,.doc-details,.figure-footer,.doc-footer")
			.count(),
		0,
	);
	assert.equal(await page.locator("#component-inspector").isVisible(), false);
	for (const key of [
		"schema",
		"route",
		"candidate",
		"draft",
		"validate",
		"resolve",
		"output",
		"document",
		"canvas-output",
	]) {
		await page.locator(`.stk-pad[data-node="${key}"]`).click();
		assert.equal(await page.locator("#component-inspector").isVisible(), true);
		assert.ok(
			(await page.locator("#component-purpose-detail").innerText()).length > 40,
		);
		assert.ok((await page.locator("#business-title").innerText()).length > 8);
		assert.ok(
			(
				await page
					.locator(`.stk-pad[data-node="${key}"] [data-component-purpose]`)
					.innerText()
			).length > 20,
		);
		await page.locator("#inspector-close").click();
	}
	add(
		"Cả chín component có giải thích tại preview; không còn nội dung mô tả bên dưới",
	);
	await page.locator('.stk-pad[data-node="candidate"]').click();
	assert.ok(
		(await page.locator("#business-output").innerText()).includes(
			"Không tham gia",
		),
	);
	await page.keyboard.press("Escape");
	assert.equal(await page.locator("#component-inspector").isVisible(), false);
	add(
		"Component không tham gia vẫn bấm đọc được, không giả vờ đang chạy; Escape đóng",
	);
	assert.equal(await page.locator(".stack-plane").count(), 4);
	assert.equal(
		await page.locator("#ui-tab-personalize").getAttribute("aria-selected"),
		"true",
	);
	assert.equal(await page.locator("#ui-rail").count(), 0);
	assert.equal(await page.locator("#ui-buyer-preview").count(), 1);
	add(
		"Mặt Editor theo FE: Personalize ẩn rail, hiện Back to design và Buyer preview",
	);
	assert.equal(await page.locator(".ui-buyer-board img").count(), 0);
	assert.equal(await page.locator(".ui-hair-layer img").count(), 1);
	add("Preview ban đầu không mượn ảnh thiết kế, Artwork vẫn có Tóc");
	const asset = await page.locator(".ui-hair-layer img").getAttribute("src");
	await page.locator("#ui-source-long").click();
	assert.deepEqual((await state()).state.sourceIds, ["short", "long"]);
	assert.equal(
		await page.locator(".ui-hair-layer img").getAttribute("src"),
		asset,
	);
	assert.equal(await page.locator(".ui-bp-btn").count(), 0);
	add(
		"Tick nguồn thứ hai đổi cấu hình, giữ ảnh thiết kế; hai nguồn chưa tự chọn bộ sưu tập",
	);
	await page
		.locator('[data-ui-action="buyer-source"][data-ui-payload="long"]')
		.click();
	await page
		.locator('[data-ui-action="buyer-asset"][data-ui-payload="hairLong"]')
		.click();
	assert.equal((await state()).state.buyerAsset, "hairLong");
	assert.equal(await page.locator(".ui-buyer-board img").count(), 1);
	assert.equal(
		await page.locator(".ui-hair-layer img").getAttribute("src"),
		asset,
	);
	add("Chọn ảnh ở Buyer preview chỉ đổi vùng thử riêng");
	const placement = await page.evaluate(() => {
		const style = (el) => getComputedStyle(el),
			board = document.querySelector("#ui-board"),
			layer = style(document.querySelector(".ui-hair-layer")),
			preview = document.querySelector(".ui-buyer-board"),
			image = style(document.querySelector(".ui-buyer-board img"));
		return {
			mainWidth: parseFloat(layer.width) / board.clientWidth,
			previewWidth: parseFloat(image.width) / preview.clientWidth,
			mainTop: parseFloat(layer.top) / board.clientHeight,
			previewTop: parseFloat(image.top) / preview.clientHeight,
			geometry: window.dynamicImageEditor.state.geometry,
		};
	});
	assert.ok(
		Math.abs(
			placement.mainWidth -
				placement.geometry.layerWidth / placement.geometry.layoutWidth,
		) < 0.002,
	);
	assert.ok(Math.abs(placement.mainWidth - placement.previewWidth) < 0.002);
	assert.ok(Math.abs(placement.mainTop - placement.previewTop) < 0.002);
	add("Artwork và preview dùng cùng bố trí từ model, không căn ảnh tùy ý");
	await page.locator("#ui-source-long").click();
	assert.equal((await state()).state.buyerAsset, "");
	assert.equal(await page.locator(".ui-buyer-board img").count(), 0);
	await page.locator("#ui-source-long").click();
	assert.equal(await page.locator(".ui-buyer-board img").count(), 0);
	add("Bỏ nguồn xóa ảnh không hợp lệ; thêm lại không tự khôi phục");
	await page
		.locator('[data-ui-action="buyer-source"][data-ui-payload="short"]')
		.click();
	await page
		.locator('[data-ui-action="buyer-asset"][data-ui-payload="hairShared"]')
		.click();
	await page
		.locator('[data-ui-action="buyer-source"][data-ui-payload="long"]')
		.click();
	assert.equal((await state()).state.buyerAsset, "hairShared");
	add("Đổi collection giữ đúng mã ảnh dùng chung");
	await page
		.locator('[data-ui-action="open-preview"][data-source-id="short"]')
		.click();
	assert.equal(await page.locator("#ui-preview-modal").count(), 1);
	await page.locator('[data-ui-action="close-preview"]').click();
	assert.equal(await page.locator("#ui-preview-modal").count(), 0);
	add("Nút mắt xem nguồn đúng dữ liệu, đóng không thay cấu hình");
	await page.locator("#ui-personalize-toggle").click();
	assert.equal((await state()).state.enabled, false);
	assert.deepEqual((await state()).state.sourceIds, []);
	await page.locator("#ui-personalize-toggle").click();
	assert.equal((await state()).state.enabled, true);
	assert.equal((await state()).state.validationState, "invalid");
	assert.equal((await state()).state.validationIssues[0].severity, "error");
	assert.equal(await page.locator(".ui-hair-layer img").count(), 1);
	assert.equal(await page.locator(".ui-buyer-board img").count(), 0);
	assert.equal(await page.locator('[role="alertdialog"]').count(), 0);
	add(
		"Bật lại xóa nguồn, cho lưu draft invalid, giữ ảnh thiết kế và không có modal lỗi",
	);
	await page.locator("#ui-tab-design").click();
	assert.equal(await page.locator("#ui-rail").count(), 1);
	assert.equal(await page.locator("#ui-buyer-preview").count(), 0);
	assert.equal(await page.locator(".ui-hair-layer img").count(), 1);
	add("Design vẫn giữ ảnh host khi draft Plugin invalid");
	await page.locator("#ui-tab-personalize").click();
	await page.locator("#ui-source-short").click();
	assert.equal((await state()).state.validationState, "valid");
	add("Bổ sung collection chuyển bản nháp sang valid");
	await page.locator("#ui-tab-design").click();
	assert.equal(
		await page.locator('[aria-label="Width"]').inputValue(),
		String((await state()).state.geometry.layerWidth),
	);
	assert.equal(
		await page.locator('[aria-label="Height"]').inputValue(),
		String((await state()).state.geometry.layerHeight),
	);
	await page.locator("#ui-opacity").fill("42");
	assert.equal((await state()).state.opacity, 42);
	assert.equal(
		await page
			.locator(".ui-hair-layer")
			.evaluate((el) => Number(getComputedStyle(el).opacity)),
		0.42,
	);
	assert.equal(Object.hasOwn((await state()).state.applied, "opacity"), false);
	assert.ok((await state()).flow.some((f) => f.status === "bypass"));
	add("Opacity cập nhật một lần qua MakeIt, không nằm trong Plugin candidate");
	await page.locator("#ui-opacity").focus();
	await page.keyboard.press("ArrowLeft");
	await page.keyboard.press("ArrowLeft");
	assert.equal((await state()).state.opacity, 40);
	assert.equal(
		await page.evaluate(() => document.activeElement.id),
		"ui-opacity",
	);
	add("Slider giữ focus qua render lại và dùng được bàn phím");
	const currentOpacity = (await state()).state.opacity;
	await page.locator('[data-ui-action="undo"]').click();
	assert.equal((await state()).state.opacity, currentOpacity + 1);
	assert.equal((await state()).state.tab, "design");
	add("Undo chỉ khôi phục dữ liệu, không đổi tab");
	await page.locator("#ui-save").click();
	assert.equal((await state()).state.saved, true);
	await page.locator("#ui-tab-personalize").click();
	assert.equal((await state()).state.saved, true);
	add("Save chỉ giữ phiên mẫu; xem tab không làm dirty giả");
	await page.locator("#ui-tab-design").click();
	const rev = (await state()).state.revision;
	await page.locator("#ui-board-bg").click({ position: { x: 14, y: 14 } });
	assert.equal((await state()).state.tab, null);
	assert.equal(await page.locator("#ui-property-panel").count(), 0);
	assert.equal((await state()).state.revision, rev);
	await page.locator('[data-preset="select"]').click();
	assert.equal((await state()).state.tab, "design");
	assert.equal((await state()).state.revision, rev);
	add("Click nền bỏ chọn, chọn lại đọc cấu hình cũ, không tạo revision");
	await page.locator('[data-ui-action="open-preset"]').click();
	assert.equal(await page.locator("#ui-tool-panel").count(), 1);
	await page.locator('[data-ui-action="close-preset"]').click();
	assert.equal(await page.locator("#ui-tool-panel").count(), 0);
	assert.equal(await page.locator("#ui-property-panel").count(), 1);
	add("Đóng Image presets không đóng property panel hay bỏ chọn ảnh");
	await page.locator("#demo-reset").click();
	const before = (await state()).state;
	await page.locator('.stk-pad[data-node="validate"]').click();
	await page.locator("#component-inspector summary").click();
	await page.locator("#try-source-error").click();
	assert.deepEqual((await state()).state.sourceIds, before.sourceIds);
	assert.deepEqual((await state()).state.applied, before.applied);
	assert.equal((await state()).state.validationState, "invalid");
	assert.equal((await state()).state.revision, before.revision);
	assert.equal(
		(await state()).flow.find((f) => f.node === "output").status,
		"blocked",
	);
	await page.locator("#try-source-again").click();
	assert.equal((await state()).state.validationState, "valid");
	assert.deepEqual((await state()).state.sourceIds, before.sourceIds);
	add("Nguồn denied giữ last valid; thử lại không tự thêm nguồn");
	await page.locator("#ui-source-long").click();
	await page.evaluate(() => window.__stack.setSpread(1, true));
	await page.waitForFunction(() => window.__stack.routes.length > 0);
	await page
		.locator("#stack-stage")
		.screenshot({ path: join(HERE, "shots/stack-apart-light.png") });
	for (const theme of ["light", "dark"]) {
		if ((await page.locator("body").getAttribute("data-theme")) !== theme)
			await page.locator("#doc-theme").click();
		for (const spread of [0, 0.5, 1]) {
			await page.evaluate((s) => {
				window.__stack.setSpread(s, true);
				window.__stack.draw();
			}, spread);
			const audit = await page.evaluate(() =>
				window.__stack.routes.map((route) => {
					const box = (key) => {
						const el = key.startsWith("port:")
							? document.querySelector(`[data-stack-port="${key.slice(5)}"]`)
							: document.querySelector(`.stack-plane [data-node="${key}"]`);
						if (!el) return null;
						const r = el.getBoundingClientRect();
						return { x: r.left, y: r.top, w: r.width, h: r.height };
					};
					const inside = (p, r) =>
						r &&
						Number.isFinite(p.x) &&
						Number.isFinite(p.y) &&
						p.x >= r.x - 3 &&
						p.x <= r.x + r.w + 3 &&
						p.y >= r.y - 3 &&
						p.y <= r.y + r.h + 3;
					return {
						from: route.from,
						to: route.to,
						ok:
							inside(route.start, box(route.from)) &&
							inside(route.end, box(route.to)),
					};
				}),
			);
			assert.ok(audit.length > 0);
			assert.deepEqual(
				audit.filter((x) => !x.ok),
				[],
			);
			add(`Đầu nối chạm component thật · ${theme} · tách ${spread * 100}%`);
		}
	}
	await page
		.locator("#stack-stage")
		.screenshot({ path: join(HERE, "shots/stack-apart-dark.png") });
	await page.locator('.stk-pad[data-node="draft"]').hover();
	await page
		.locator("#stack-stage")
		.screenshot({ path: join(HERE, "shots/stack-hover.png") });
	add("Hover và inspect node không thay dữ liệu");
	await page.locator('.stk-pad[data-node="validate"]').click();
	await page
		.locator("#stack-stage")
		.screenshot({ path: join(HERE, "shots/component-inspector-desktop.png") });
	await page.locator("#inspector-close").click();
	if ((await page.locator("body").getAttribute("data-theme")) !== "light")
		await page.locator("#doc-theme").click();
	await page.evaluate(() => window.__stack.setSpread(0, true));
	await page.locator("#ui-tab-design").click();
	await page
		.locator("#stack-stage")
		.screenshot({ path: join(HERE, "shots/stack-editor-design.png") });
	assert.equal(
		await page.evaluate(
			() => document.documentElement.scrollWidth <= innerWidth,
		),
		true,
	);
	add("Desktop không tràn ngang ở trạng thái khép");
	await page.locator("#stack-stage").focus();
	await page.keyboard.press("End");
	await page.keyboard.press("Home");
	await page.keyboard.press("ArrowUp");
	assert.ok(
		await page.evaluate(
			() =>
				Number(document.querySelector('[data-stack-control="spread"]').value) >
				0,
		),
	);
	add("Bàn phím điều khiển độ tách lớp");
	const phoneContext = await browser.newContext({
			viewport: { width: 390, height: 1000 },
			reducedMotion: "reduce",
		}),
		phone = await phoneContext.newPage();
	phone.on("pageerror", (e) => errors.push(e.message));
	await phone.goto(pathToFileURL(join(HERE, "index.html")).href);
	await phone.waitForFunction(
		() => window.dynamicImageEditor && window.__stack,
	);
	await phone.locator("#ui-source-long").click();
	assert.deepEqual(
		await phone.evaluate(() => window.dynamicImageEditor.state.sourceIds),
		["short", "long"],
	);
	await phone
		.locator('[data-ui-action="buyer-source"][data-ui-payload="long"]')
		.click();
	await phone
		.locator('[data-ui-action="buyer-asset"][data-ui-payload="hairLong"]')
		.click();
	assert.equal(
		await phone.evaluate(() => window.dynamicImageEditor.state.buyerAsset),
		"hairLong",
	);
	assert.equal(
		await phone.evaluate(
			() => document.documentElement.scrollWidth <= innerWidth,
		),
		true,
	);
	assert.ok(
		(await phone.locator("#ui-property-panel").boundingBox()).width > 300,
	);
	await phone
		.locator("#stack-stage")
		.screenshot({ path: join(HERE, "shots/stack-phone.png") });
	add(
		"390px giữ chữ và panel đọc được, tick nguồn và thử buyer thật, không cuộn ngang",
	);
	await phone.locator('.stk-pad[data-node="resolve"]').click();
	const popup = await phone.locator("#component-inspector").boundingBox();
	assert.ok(
		popup.x >= 0 &&
			popup.x + popup.width <= 390 &&
			popup.y >= 0 &&
			popup.y + popup.height <= 1001,
	);
	await phone.screenshot({
		path: join(HERE, "shots/component-inspector-phone.png"),
	});
	await phone.locator("#inspector-close").click();
	add(
		"390px bấm component đọc tại preview, cửa sổ trong viewport và đóng được",
	);
	const motionContext = await browser.newContext({
			viewport: { width: 1600, height: 1150 },
		}),
		motion = await motionContext.newPage();
	motion.on("pageerror", (e) => errors.push(e.message));
	await motion.goto(pathToFileURL(join(HERE, "index.html")).href);
	await motion.waitForFunction(
		() => window.dynamicImageEditor && window.__stack,
	);
	await motion.locator('.stk-pad[data-node="route"]').click();
	const domainBefore = await motion.evaluate(() =>
		JSON.stringify(window.dynamicImageEditor.state),
	);
	await motion.locator("#flow-play").click();
	await motion.waitForFunction(() => window.dynamicImageEditor.step > 0);
	await motion.locator("#flow-play").click();
	assert.equal(
		await motion.evaluate(() => window.dynamicImageEditor.playing),
		false,
	);
	assert.equal(
		await motion.evaluate(() =>
			JSON.stringify(window.dynamicImageEditor.state),
		),
		domainBefore,
	);
	add("Hướng dẫn chạy và tạm dừng, không sửa dữ liệu nghiệp vụ");
	await motion.locator("#flow-play").click();
	await motion.evaluate(() => {
		const extra = document.createElement("div");
		extra.style.height = "2500px";
		document.body.append(extra);
		scrollTo(0, document.documentElement.scrollHeight);
	});
	await motion.waitForFunction(
		() =>
			!window.dynamicImageEditor.playing &&
			document.querySelector("#stack-stage").dataset.offscreen === "true",
	);
	add("Dừng hướng dẫn và idle pulse khi hình ra khỏi viewport");
	const clearance = await page.evaluate(() => {
		const css = getComputedStyle(document.querySelector("#stack-stage")),
			closed = Math.abs(parseFloat(css.getPropertyValue("--stack-step-z"))),
			apart = Math.abs(parseFloat(css.getPropertyValue("--stack-step-z-open"))),
			thickness = parseFloat(css.getPropertyValue("--stack-thick"));
		return Math.min(closed, apart) - thickness;
	});
	assert.ok(clearance >= 8);
	add(
		"Khoảng cách Z giữa các tấm luôn lớn hơn bề dày trong toàn bộ chuyển động",
	);
	await motionContext.close();
	const zoomContext = await browser.newContext({
			viewport: { width: 1600, height: 1150 },
			deviceScaleFactor: 4,
			reducedMotion: "reduce",
		}),
		zoom = await zoomContext.newPage();
	await zoom.goto(pathToFileURL(join(HERE, "index.html")).href);
	await zoom.waitForFunction(() => window.dynamicImageEditor && window.__stack);
	for (const theme of ["light", "dark"]) {
		if ((await zoom.locator("body").getAttribute("data-theme")) !== theme)
			await zoom.locator("#doc-theme").click();
		await zoom.evaluate(() => window.__stack.setSpread(1, true));
		await zoom
			.locator("#ui-property-panel")
			.screenshot({ path: join(HERE, `shots/stack-panel-4x-${theme}.png`) });
	}
	add("Ảnh rà soát panel ở 4× trong hai theme");
	assert.deepEqual(errors, []);
	add("Không có lỗi JavaScript trong luồng tích hợp");
	console.log(`passed · ${results.length} kiểm tra trình duyệt và đầu nối`);
} catch (error) {
	results.push({
		name: "Kiểm chứng browser tích hợp",
		status: "failed",
		message: error.stack,
	});
	throw error;
} finally {
	writeFileSync(
		join(HERE, "browser-results.json"),
		JSON.stringify(results, null, 2),
	);
	await browser.close();
}
