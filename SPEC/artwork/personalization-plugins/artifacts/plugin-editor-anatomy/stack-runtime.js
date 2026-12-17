// stack-runtime.js — binds the split-layer view.
//
// Visual only: this file never decides business state. It reads a context written by the page
// (initStack / updateStack) and moves the layers, the pads and the connector lines.
//
//   window.initStack(options?)   bind #stack-stage once (auto-binds on load)
//   window.updateStack(context)  merge the context below, redraw
//   window.__stack               { setSpread, select, refresh, measure, draw, render, routes, context }
//
// Context written by the page:
//   eventKey          which Seller action is being shown                     "" | "opacity" | "sources" …
//   activeNode        data-node key of the region to light up                "route" | "draft" | …
//   mode              "design" | "personalize"
//   enabled           the "cho phép chọn ảnh" switch
//   sourceNames       names of the sources the Seller selected               ["Tóc ngắn"]
//   appliedNames      source names that produced the effective image         ["Tóc ngắn"]
//   assetURL          the effective preview image, null when nothing resolves
//   designAssetURL    the Seller's original image; never dropped when assetURL is null
//   opacity           the artwork opacity, 0…1
//   valid             boolean
//   validationState   "valid" | "invalid" | ""                               (optional, wins over `valid`)
//   revision          the integer revision of the draft the host keeps        (optional)
//   issue             one short sentence about the current problem            (optional)
//   bypass            true when the action skips the Plugin plane             (opacity)
//   message           one sentence for the screen reader
//   traceStep         how many flow entries have already run
//   flow              the real operation, in order:
//                     [{ node, owner, title, input, output, detail, status }]
//                     Connectors are built from these `node` keys — not from a fixed route.
//
// The parent owns the Editor: it passes `stackMarkup('<div id="editor-mount">' + editorMarkup + '</div>')`,
// re-renders #editor-mount on actions, and calls updateStack. This file re-reads the ports in
// #editor-mount when the parent has replaced them.
//
// Selection the reader makes in the drawing is announced on window:
//   window.dispatchEvent(new CustomEvent("stack-select", { detail: { node } }))
//
// Connector verification: every .stack-connector carries data-from / data-to (node keys, or
// "port:<id>" for an Editor port) and window.__stack.routes exposes the same pairs with
// viewport-relative endpoints. See anatomy-plan.md.
//
// Plain script: no imports, so a build can inline it after the markup.

(function () {
	"use strict";

	if (typeof window === "undefined" || typeof document === "undefined") return;

	var FALLBACK_NODES = {
		schema: {
			order: 0,
			init: true,
			plane: "host",
			label: "Khai báo",
			title: "Khai báo thiết lập",
			role: "",
			inLabel: "Vào",
			outLabel: "Ra",
			api: "",
		},
		route: {
			order: 1,
			plane: "host",
			label: "Điều phối",
			title: "MakeIt điều phối thao tác",
			role: "",
			inLabel: "Vào",
			outLabel: "Ra",
			api: "",
		},
		candidate: {
			order: 0,
			plane: "host",
			label: "Giữ bản đang chỉnh",
			title: "Giữ bản đang chỉnh",
			role: "",
			inLabel: "Vào",
			outLabel: "Ra",
			api: "",
		},
		draft: {
			order: 2,
			plane: "plugin",
			label: "Tính cấu hình mới",
			title: "Tính cấu hình mới",
			role: "",
			inLabel: "Vào",
			outLabel: "Ra",
			api: "changeConfiguration",
		},
		validate: {
			order: 3,
			plane: "plugin",
			label: "Kiểm tra hai phía",
			title: "Kiểm tra hai phía",
			role: "",
			inLabel: "Vào",
			outLabel: "Ra",
			api: "",
		},
		resolve: {
			order: 4,
			plane: "plugin",
			label: "Chọn ảnh",
			title: "Ảnh có hiệu lực",
			role: "",
			inLabel: "Vào",
			outLabel: "Ra",
			api: "",
		},
		output: {
			order: 5,
			plane: "plugin",
			label: "Tạo Tóc",
			title: "Plugin tạo phần Tóc",
			role: "",
			inLabel: "Vào",
			outLabel: "Ra",
			api: "",
		},
		document: {
			order: 6,
			plane: "document",
			label: "Artwork",
			title: "Artwork gốc",
			role: "",
			inLabel: "Vào",
			outLabel: "Ra",
			api: "",
		},
		"canvas-output": {
			order: 7,
			plane: "document",
			label: "Ghép hình",
			title: "Hình xem trước",
			role: "",
			inLabel: "Vào",
			outLabel: "Ra",
			api: "",
		},
	};

	var FALLBACK_PLANES = {
		interface: {
			name: "UI Editor",
			role: "Seller thao tác trên Artwork Editor",
		},
		host: { name: "MakeIt · điều phối", role: "" },
		plugin: { name: "Plugin Dynamic Image", role: "" },
		document: { name: "MakeIt · Artwork", role: "" },
	};

	var FALLBACK_CHAIN = [
		"route",
		"draft",
		"validate",
		"resolve",
		"output",
		"document",
		"canvas-output",
	];
	var FALLBACK_INIT = ["schema"];

	// Which UI endpoint hands the Seller's action to which region. `anchor` is the fallback the
	// parent can supply: data-node="ui-panel" or data-node="ui-canvas".
	// Every Editor control hands its event to MakeIt routing, except the Design opacity control,
	// which updates the document directly and never configures the Plugin.
	var LINK_DEFS = [
		{ port: "tab-design", node: "route", anchor: "ui-panel" },
		{ port: "tab-personalize", node: "route", anchor: "ui-panel" },
		{ port: "sources", node: "route", anchor: "ui-panel" },
		{ port: "enable", node: "route", anchor: "ui-panel" },
		{ port: "opacity", node: "document", anchor: "ui-canvas", direct: true },
		{ port: "position", node: "document", anchor: "ui-canvas" },
		{ port: "save", node: "document", anchor: "ui-canvas" },
	];

	var PRIMARY = { host: "route", plugin: "draft", document: "document" };

	var CONTEXT_ALIAS = { "ui-panel": "route", "ui-canvas": "canvas-output" };

	// Which Editor control the action came from. Only that control is connected; the rest of the
	// UI stays quiet, so one action reads as one path.
	var EVENT_PORT = {
		opacity: "opacity",
		save: "save",
		"buyer-preview": "preview",
		"open-preview": "preview",
		"close-preview": "preview",
		"toggle-personalize": "enable",
		"choose-image": "sources",
		"add-source": "sources",
		"choose-source": "sources",
		"select-source": "sources",
		"select-image": "sources",
		source: "sources",
		"source-change": "sources",
		undo: "position",
		"tab-design": "tab-design",
		"tab-personalize": "tab-personalize",
		mount: "tab-personalize",
		"open-panel": "tab-personalize",
		"close-panel": "tab-personalize",
	};

	var DEFAULT_CONTEXT = {
		eventKey: "",
		activeNode: "route",
		mode: "personalize",
		enabled: false,
		sourceNames: [],
		appliedNames: [],
		assetURL: "",
		designAssetURL: "",
		opacity: 1,
		valid: true,
		validationState: "",
		revision: 0,
		issue: "",
		bypass: false,
		message: "",
		traceStep: 0,
		flow: [],
	};

	var FOLLOW_TAU = 0.16;
	var instances = new WeakMap();
	var pending = null;

	function clamp(value, lo, hi) {
		return value < lo ? lo : value > hi ? hi : value;
	}

	function ease(a, b, t) {
		return a + (b - a) * t;
	}

	function readData(root) {
		var el = root.querySelector("[data-stack-data]");
		if (!el) return null;
		try {
			var parsed = JSON.parse(el.textContent || "{}");
			if (parsed && parsed.nodes) return parsed;
		} catch (error) {
			/* malformed data: use the built-in table */
		}
		return null;
	}

	/* ---------------------------------------------------------------- setup */

	function mount(root, options) {
		var existing = instances.get(root);
		if (existing) {
			existing.refresh();
			existing.render();
			return existing;
		}

		var data = readData(root) || {};
		var nodes = data.nodes || FALLBACK_NODES;
		var planes = data.planes || FALLBACK_PLANES;
		var chain = data.chain || FALLBACK_CHAIN;
		var initNodes = data.init || FALLBACK_INIT;

		var camera = root.querySelector("[data-camera]");
		var deck = root.querySelector("[data-deck]");
		if (!camera || !deck) return null;

		var planeEls = Array.prototype.slice.call(
			root.querySelectorAll(".stack-plane"),
		);
		var padEls = {};
		Array.prototype.forEach.call(
			root.querySelectorAll("[data-node]"),
			function (el) {
				var key = el.getAttribute("data-node");
				if (nodes[key]) padEls[key] = el;
			},
		);

		var context = Object.assign(
			{},
			DEFAULT_CONTEXT,
			options && options.context,
		);
		// the stack opens a little on first paint so both the boards and their pads read at once
		var DEFAULT_SPREAD = 0.55;
		var spread = { value: DEFAULT_SPREAD, target: DEFAULT_SPREAD };
		var fit = { at0: 1, at1: 1, y0: 0, y1: 0 };
		var still = window.matchMedia
			? window.matchMedia("(prefers-reduced-motion: reduce)")
			: { matches: false };
		var visible = true;
		var frame = 0;
		var last = 0;
		var announced = "";
		var routes = [];
		var linkSignature = "";

		var svg = root.querySelector("[data-links]");
		var slider = root.querySelector('[data-stack-control="spread"]');
		var spreadLabel = root.querySelector("[data-spread-label]");
		var readout = root.querySelector("[data-readout]");
		var say = root.querySelector("#stk-say");
		var jumpButtons = Array.prototype.slice.call(
			root.querySelectorAll("[data-stack-jump]"),
		);

		var col = {
			title: root.querySelector("[data-col-title]"),
			role: root.querySelector("[data-col-role]"),
			api: root.querySelector("[data-col-api]"),
		};

		/* ---- the real operation, in order ---- */

		function flowEntries() {
			var flow = context.flow;
			if (!flow || !flow.length) return [];
			var out = [];
			for (var i = 0; i < flow.length; i++) {
				var entry = typeof flow[i] === "string" ? { node: flow[i] } : flow[i];
				if (!entry || !entry.node) continue;
				// the page speaks "ui-canvas" for the Seller seeing the result; the board calls
				// that end of the line canvas-output. "ui-control" is the Seller's own click and
				// has no board of its own.
				var key = entry.node === "ui-canvas" ? "canvas-output" : entry.node;
				if (key === "ui-control" || !nodes[key]) continue;
				// "bypass": the page runs the step without configuring the Plugin, so it must not
				// add a hop to the drawn path.
				if (entry.status === "bypass") continue;
				if (out.length && out[out.length - 1].node === key) continue;
				out.push(
					entry.node === key ? entry : Object.assign({}, entry, { node: key }),
				);
			}
			return out;
		}

		/** Node keys of the active operation; the fixed chain is only the fallback. */
		function flowKeys() {
			var entries = flowEntries();
			if (entries.length) {
				var opening = !context.eventKey || context.eventKey === "mount";
				return (
					entries
						.map(function (entry) {
							return entry.node;
						})
						// on open, "schema" is the declaration MakeIt reads before routing, not a hop of
						// the action: it is drawn as the init line into the first region instead.
						.filter(function (key) {
							return !(opening && key === "schema" && entries.length > 1);
						})
				);
			}
			return chain.filter(function (key) {
				return nodes[key];
			});
		}

		function flowEntry(id) {
			var entries = flowEntries();
			for (var i = 0; i < entries.length; i++)
				if (entries[i].node === id) return entries[i];
			return null;
		}

		function flowIndex(id) {
			return flowKeys().indexOf(id);
		}

		function hasFlow() {
			return flowEntries().length > 0;
		}

		/* ---- ports ---- */

		function portEl(id) {
			var direct = root.querySelector('[data-stack-port="' + id + '"]');
			if (direct) return direct;
			var def = null;
			for (var i = 0; i < LINK_DEFS.length; i++)
				if (LINK_DEFS[i].port === id) def = LINK_DEFS[i];
			var anchor = def ? def.anchor : "ui-panel";
			return root.querySelector('[data-node="' + anchor + '"]');
		}

		/* ---- the parent's Editor, scaled into the board ---- */

		function fitEditor() {
			var mount = root.querySelector("#editor-mount");
			var phone =
				window.matchMedia && window.matchMedia("(max-width: 720px)").matches;
			if (phone) {
				var flat = mount && mount.firstElementChild;
				if (flat) flat.style.transform = "";
				return;
			}
			if (!mount) return;
			var child = mount.firstElementChild;
			if (!child) return;
			var cw = mount.clientWidth;
			var ch = mount.clientHeight;
			var iw = child.offsetWidth;
			var ih = child.offsetHeight;
			if (!cw || !ch || !iw || !ih) return;
			// never upscale the source UI: at 1440 the Editor is shown 1:1
			var scale = Math.min(1, cw / iw, ch / ih);
			child.style.transform =
				"translate(" +
				Math.round((cw - iw * scale) / 2) +
				"px," +
				Math.round((ch - ih * scale) / 2) +
				"px) scale(" +
				scale.toFixed(4) +
				")";
		}

		/* ---- connector elements, rebuilt when the operation or the Editor changes ---- */

		var NS = "http://www.w3.org/2000/svg";
		var links = [];

		function keyOf(el) {
			if (!el) return "";
			return (
				el.getAttribute("data-node") || el.getAttribute("data-stack-port") || ""
			);
		}

		function buildLinks() {
			if (!svg) return;
			svg.innerHTML = "";
			links = [];

			var keys = flowKeys();
			var wanted = {};
			keys.forEach(function (key) {
				wanted[key] = true;
			});

			function add(fromEl, toEl, config) {
				if (!fromEl || !toEl) return;
				var fromKey = config.fromKey || keyOf(fromEl);
				var toKey = config.toKey || keyOf(toEl);
				if (!fromKey || !toKey) return;
				var path = document.createElementNS(NS, "path");
				path.setAttribute("class", "stack-connector");
				path.setAttribute("data-role", config.role || "port");
				path.setAttribute("data-from", fromKey);
				path.setAttribute("data-to", toKey);
				var flow = document.createElementNS(NS, "path");
				flow.setAttribute("class", "stack-flow");
				flow.setAttribute("data-from", fromKey);
				flow.setAttribute("data-to", toKey);
				var arrow = document.createElementNS(NS, "path");
				arrow.setAttribute("class", "stack-arrow");
				arrow.setAttribute("d", "M-3 -2.2 L3.4 0 L-3 2.2 Z");
				var a = document.createElementNS(NS, "circle");
				a.setAttribute("class", "stack-terminal");
				a.setAttribute("r", "2.6");
				var b = document.createElementNS(NS, "circle");
				b.setAttribute("class", "stack-terminal");
				b.setAttribute("r", "2.2");
				svg.appendChild(path);
				svg.appendChild(flow);
				svg.appendChild(arrow);
				svg.appendChild(a);
				svg.appendChild(b);
				config.fromEl = fromEl;
				config.toEl = toEl;
				links.push({
					config: config,
					from: fromKey,
					to: toKey,
					path: path,
					flow: flow,
					arrow: arrow,
					a: a,
					b: b,
				});
			}

			// Exactly one Editor control connects to the board: the one the Seller touched.
			// An action that skips the Plugin (opacity) therefore shows one short line.
			var entry = EVENT_PORT[context.eventKey] || "";
			var defs = LINK_DEFS.filter(function (def) {
				if (!wanted[def.node]) return false;
				if (entry) return def.port === entry;
				return def.node === keys[0];
			});
			if (!defs.length && keys[0]) {
				defs = LINK_DEFS.filter(function (def) {
					return def.node === keys[0];
				}).slice(0, 1);
			} else if (!entry) {
				defs = defs.slice(0, 1);
			}
			defs.forEach(function (def) {
				var fromEl = portEl(def.port);
				var toEl = padEls[def.node];
				if (!fromEl || !toEl) return;
				add(fromEl, toEl, {
					fromKey: "port:" + def.port,
					toKey: def.node,
					port: def.port,
					back: !!def.back,
					direct: !!def.direct,
					role: def.back ? "back" : def.direct ? "direct" : "port",
				});
			});

			var takenTo = {};
			links.forEach(function (link) {
				// a leader without a head does not claim the pad: the init arrow may still land there
				if (link.config.role !== "port") takenTo[link.to] = true;
			});
			for (var i = 0; i < keys.length - 1; i++) {
				// the direct port line already reaches this region: do not stack a second arrowhead
				if (takenTo[keys[i + 1]]) continue;
				add(padEls[keys[i]], padEls[keys[i + 1]], {
					fromKey: keys[i],
					toKey: keys[i + 1],
					role: "chain",
				});
			}

			// read once, when the panel opens, and only while the schema is not already a hop
			var opening = !context.eventKey || context.eventKey === "mount";
			if (opening) {
				// one arrow per pad: a port or chain line already reaching the first region wins
				var taken = {};
				links.forEach(function (link) {
					if (link.config.role !== "port") taken[link.to] = true;
				});
				initNodes.forEach(function (id) {
					if (!padEls[id] || !padEls[keys[0]] || keys.indexOf(id) >= 0) return;
					if (taken[keys[0]]) return;
					add(padEls[id], padEls[keys[0]], {
						fromKey: id,
						toKey: keys[0],
						role: "init",
					});
				});
			}

			linkSignature = keys.join(">");
		}

		/* ---- geometry ---- */

		function rectIn(el, camRect) {
			var r = el.getBoundingClientRect();
			if (!r.width && !r.height) return null;
			return {
				x: r.left - camRect.left,
				y: r.top - camRect.top,
				w: r.width,
				h: r.height,
			};
		}

		function anchor(rect, toward) {
			var cx = rect.x + rect.w / 2;
			var cy = rect.y + rect.h / 2;
			var dx = toward.x - cx;
			var dy = toward.y - cy;
			if (!dx && !dy) return { x: cx, y: cy };
			var hw = rect.w / 2 + 0.4;
			var hh = rect.h / 2 + 0.4;
			var tx = dx ? hw / Math.abs(dx) : Infinity;
			var ty = dy ? hh / Math.abs(dy) : Infinity;
			var t = Math.min(tx, ty, 1);
			return { x: cx + dx * t, y: cy + dy * t };
		}

		function ribbon(p0, p1) {
			var dx = p1.x - p0.x;
			var dy = p1.y - p0.y;
			if (Math.abs(dx) > Math.abs(dy) * 1.7) {
				var bendX = clamp(Math.abs(dx) * 0.42, 16, 120);
				return {
					d:
						"M" +
						p0.x.toFixed(1) +
						" " +
						p0.y.toFixed(1) +
						"C" +
						(p0.x + bendX).toFixed(1) +
						" " +
						p0.y.toFixed(1) +
						" " +
						(p1.x - bendX).toFixed(1) +
						" " +
						p1.y.toFixed(1) +
						" " +
						p1.x.toFixed(1) +
						" " +
						p1.y.toFixed(1),
					angle: dx >= 0 ? 0 : 180,
				};
			}
			// diagonal hop between two boards: bend along both axes so the line flows to the pad
			// instead of looping out sideways
			var bendY = clamp(Math.abs(dy) * 0.32, 14, 90);
			var bendX = dx * 0.18;
			var dir = dy >= 0 ? 1 : -1;
			return {
				d:
					"M" +
					p0.x.toFixed(1) +
					" " +
					p0.y.toFixed(1) +
					"C" +
					(p0.x + bendX).toFixed(1) +
					" " +
					(p0.y + bendY * dir).toFixed(1) +
					" " +
					(p1.x - bendX).toFixed(1) +
					" " +
					(p1.y - bendY * dir).toFixed(1) +
					" " +
					p1.x.toFixed(1) +
					" " +
					p1.y.toFixed(1),
				angle: dir > 0 ? 90 : -90,
			};
		}

		/** Rounded polyline: straight runs joined by small quarter turns. */
		function polyline(points, radius) {
			var r = radius || 10;
			var d = "M" + points[0].x.toFixed(1) + " " + points[0].y.toFixed(1);
			for (var i = 1; i < points.length - 1; i++) {
				var prev = points[i - 1];
				var cur = points[i];
				var next = points[i + 1];
				var inLen = Math.hypot(cur.x - prev.x, cur.y - prev.y);
				var outLen = Math.hypot(next.x - cur.x, next.y - cur.y);
				var rr = Math.min(r, inLen / 2, outLen / 2);
				if (rr < 0.6) {
					d += " L" + cur.x.toFixed(1) + " " + cur.y.toFixed(1);
					continue;
				}
				var a = {
					x: cur.x - ((cur.x - prev.x) / (inLen || 1)) * rr,
					y: cur.y - ((cur.y - prev.y) / (inLen || 1)) * rr,
				};
				var b = {
					x: cur.x + ((next.x - cur.x) / (outLen || 1)) * rr,
					y: cur.y + ((next.y - cur.y) / (outLen || 1)) * rr,
				};
				d +=
					" L" +
					a.x.toFixed(1) +
					" " +
					a.y.toFixed(1) +
					" Q" +
					cur.x.toFixed(1) +
					" " +
					cur.y.toFixed(1) +
					" " +
					b.x.toFixed(1) +
					" " +
					b.y.toFixed(1);
			}
			var last = points[points.length - 1];
			d += " L" + last.x.toFixed(1) + " " + last.y.toFixed(1);
			return d;
		}

		/**
		 * Pick the run for one connector.
		 * - a control inside the Editor UI leaves from its right edge, drops through a lane outside the
		 *   property panel and turns into the board from above, so no wire crosses the panel text;
		 * - two pads on the same board ride the groove above the cards instead of cutting through them;
		 * - anything else keeps the diagonal hop between boards.
		 */
		function routeShape(link, p0, p1, fromRect, camRect) {
			var fromInfo = nodes[link.from];
			var toInfo = nodes[link.to];

			if (!fromInfo) {
				var el = link.config.fromEl || null;
				var panel = null;
				try {
					panel =
						el && el.closest ? el.closest('[data-node="ui-panel"]') : null;
				} catch (err) {
					panel = null;
				}
				var start = {
					x: fromRect.x + fromRect.w - 1,
					y: fromRect.y + fromRect.h / 2,
				};
				var panelRect = panel ? rectIn(panel, camRect) : null;
				var laneX = (panelRect ? panelRect.x + panelRect.w : start.x) + 10;
				laneX = clamp(laneX, start.x + 18, camRect.width - 12);
				var plate = document.querySelector(
					'[data-plane="interface"] .stack-cut',
				);
				var plateRect = plate ? rectIn(plate, camRect) : null;
				var gapY = plateRect ? plateRect.y + plateRect.h + 14 : start.y + 40;
				gapY = clamp(gapY, start.y + 18, p1.y - 26);
				return {
					start: start,
					d: polyline(
						[
							start,
							{ x: laneX, y: start.y },
							{ x: laneX, y: gapY },
							{ x: p1.x, y: gapY },
							p1,
						],
						12,
					),
					angle: 90,
				};
			}

			if (toInfo && fromInfo.plane === toInfo.plane) {
				var a = padEls[link.from] ? rectIn(padEls[link.from], camRect) : null;
				var b = padEls[link.to] ? rectIn(padEls[link.to], camRect) : null;
				// only worth a detour when the run would otherwise cross a card: adjacent pads keep
				// the short hop between their dots
				var far = Math.abs(p1.x - p0.x) > 60 || Math.abs(p1.y - p0.y) > 24;
				if (a && b && far && Math.abs(p1.y - p0.y) < 140) {
					var gy = Math.min(a.y, b.y) - 12;
					return {
						start: p0,
						d: polyline([p0, { x: p0.x, y: gy }, { x: p1.x, y: gy }, p1], 7),
						angle: 90,
					};
				}
			}

			var shape = ribbon(p0, p1);
			shape.start = p0;
			return shape;
		}

		function plugInFlow(keys) {
			for (var i = 0; i < keys.length; i++) {
				var info = nodes[keys[i]];
				if (!info || info.plane !== "plugin") continue;
				var entry = flowEntry(keys[i]);
				// a step the page marks "bypass" runs through the Plugin without configuring it
				if (entry && entry.status === "bypass") continue;
				return true;
			}
			return false;
		}

		function draw() {
			if (!svg) return;
			var camRect = camera.getBoundingClientRect();
			if (camRect.width < 10 || camRect.height < 10) return;
			svg.setAttribute(
				"viewBox",
				"0 0 " + camRect.width.toFixed(0) + " " + camRect.height.toFixed(0),
			);

			var active = activeNodeKey();
			var keys = flowKeys();
			var activeIdx = keys.indexOf(active);
			var step = Number(context.traceStep) || 0;
			var skipPlugin = !!context.bypass || (hasFlow() && !plugInFlow(keys));

			routes = [];

			links.forEach(function (link) {
				var fromEl = link.config.fromEl || null;
				var source = fromEl || link.path;
				var fromRect = rectIn(source, camRect);
				// the lower pads carry a port dot: end exactly there, so the line does not stop on
				// the rotated border of a 3D plane.
				var toEl = link.config.toEl || null;
				var dot = toEl ? toEl.querySelector(".stk-pad-dot") : null;
				var toRect = rectIn(dot || toEl || link.path, camRect);
				if (!fromRect || !toRect) {
					link.path.setAttribute("d", "");
					link.flow.setAttribute("d", "");
					link.arrow.setAttribute("opacity", "0");
					link.a.setAttribute("r", "0");
					link.b.setAttribute("r", "0");
					return;
				}
				var toPoint = {
					x: toRect.x + toRect.w / 2,
					y: toRect.y + toRect.h / 2,
				};
				var fromPoint = {
					x: fromRect.x + fromRect.w / 2,
					y: fromRect.y + fromRect.h / 2,
				};
				var p0 = anchor(fromRect, toPoint);
				var p1 = anchor(toRect, fromPoint);
				var shape = routeShape(link, p0, p1, fromRect, camRect, toEl);
				p0 = shape.start;
				link.path.setAttribute("d", shape.d);
				link.flow.setAttribute("d", shape.d);
				// one mark per line: the arrowhead at the destination. A dot at the source would sit
				// on the previous line's arrowhead and read as a blob.
				link.a.setAttribute("r", "0");
				link.b.setAttribute("cx", p1.x.toFixed(1));
				link.b.setAttribute("cy", p1.y.toFixed(1));
				link.b.setAttribute("r", "1.8");
				link.arrow.setAttribute(
					"transform",
					"translate(" +
						p1.x.toFixed(1) +
						" " +
						p1.y.toFixed(1) +
						") rotate(" +
						shape.angle +
						")",
				);

				// a blocked node hands nothing on: its outgoing line stays as a muted dependency and
				// never pulses, so the drawing does not claim a new GraphicDocument reached Artwork.
				var fromEntry = flowEntry(link.from);
				var blocked = !!fromEntry && fromEntry.status === "blocked";

				// the active region lights its incoming line, and the line leaving it is lit too so
				// the path still reads when the reader sits on its first node.
				var nextKey =
					link.from === active ? keys[keys.indexOf(active) + 1] : null;
				var isActive =
					!blocked &&
					(link.to === active || (!!nextKey && link.to === nextKey));
				var idx = keys.indexOf(link.to);
				var isDone =
					!blocked &&
					!isActive &&
					(activeIdx >= 0
						? idx >= 0 && idx < activeIdx
						: step > 0 && (nodes[link.to] ? nodes[link.to].order : 0) <= step);
				var dim = blocked || (!isActive && !isDone);

				link.path.setAttribute("data-on", isActive ? "true" : "false");
				link.path.setAttribute("data-blocked", blocked ? "true" : "false");
				link.path.setAttribute("data-done", isDone ? "true" : "false");
				link.path.setAttribute("data-dim", dim ? "true" : "false");
				link.flow.setAttribute("data-on", isActive ? "true" : "false");
				link.flow.setAttribute("data-blocked", blocked ? "true" : "false");
				link.arrow.setAttribute("data-on", isActive ? "true" : "false");
				// a port line is a leader from the control to the board: the arrow belongs to the
				// chain that leaves the board, so the two never stack on the same edge.
				var leader = link.config.role === "port" || link.config.role === "init";
				link.arrow.setAttribute("data-dim", dim ? "true" : "false");
				link.arrow.setAttribute("opacity", dim || leader ? "0" : "1");
				link.b.setAttribute("data-on", isActive ? "true" : "false");
				link.b.setAttribute("opacity", dim ? "0" : "1");

				routes.push({
					from: link.from,
					to: link.to,
					role: link.config.role || "port",
					active: isActive,
					done: isDone,
					blocked: blocked,
					start: {
						x: shape.start.x + camRect.left,
						y: shape.start.y + camRect.top,
					},
					end: { x: p1.x + camRect.left, y: p1.y + camRect.top },
					unit: "viewport",
				});
			});

			// the Plugin plane is dimmed when the active operation does not pass through it
			planeEls.forEach(function (el) {
				var id = el.getAttribute("data-plane");
				el.setAttribute(
					"data-bypass",
					skipPlugin && id === "plugin" ? "true" : "false",
				);
			});
		}

		/* ---- spread, fit and centring ---- */

		function setSpreadVar(value) {
			root.style.setProperty("--stack-spread", value.toFixed(4));
		}

		function unionRect() {
			var cam = camera.getBoundingClientRect();
			var left = Infinity;
			var top = Infinity;
			var right = -Infinity;
			var bottom = -Infinity;
			planeEls.forEach(function (el) {
				var r = el.getBoundingClientRect();
				if (r.width < 2 && r.height < 2) return;
				left = Math.min(left, r.left - cam.left);
				top = Math.min(top, r.top - cam.top);
				right = Math.max(right, r.right - cam.left);
				bottom = Math.max(bottom, r.bottom - cam.top);
			});
			if (!isFinite(left)) return null;
			return {
				l: left,
				t: top,
				r: right,
				b: bottom,
				w: right - left,
				h: bottom - top,
				cam: cam,
			};
		}

		function measure() {
			if (!root.isConnected || !camera.getBoundingClientRect().width) return;
			var previous = spread.value;
			root.style.setProperty("--stack-fit", "1");
			root.style.setProperty("--stack-oy", "0px");

			var samples = [0, 1].map(function (value) {
				setSpreadVar(value);
				var union = unionRect();
				if (!union) return { fit: 1, oy: 0 };
				var camH = union.cam.height;
				var camW = union.cam.width;
				var originY = camH * 0.42;
				var fitValue = Math.min(
					1,
					(camW - 100) / union.w,
					(camH - 34) / union.h,
				);
				var centerY = union.t + union.h / 2;
				var oy = camH / 2 - (originY + (centerY - originY) * fitValue);
				return { fit: fitValue, oy: oy };
			});

			fit.at0 = samples[0].fit;
			fit.at1 = samples[1].fit;
			fit.y0 = samples[0].oy;
			fit.y1 = samples[1].oy;
			setSpreadVar(previous);
			applySpread(true);
		}

		function applySpread(force) {
			var value = spread.value;
			setSpreadVar(value);
			root.style.setProperty(
				"--stack-fit",
				ease(fit.at0, fit.at1, value).toFixed(4),
			);
			root.style.setProperty(
				"--stack-oy",
				ease(fit.y0, fit.y1, value).toFixed(1) + "px",
			);

			if (
				slider &&
				(force || Number(slider.value) !== Math.round(value * 100))
			) {
				slider.value = String(Math.round(value * 100));
			}
			if (spreadLabel)
				spreadLabel.textContent = String(Math.round(value * 100));
			jumpButtons.forEach(function (button) {
				var target = Number(button.getAttribute("data-stack-jump")) / 100;
				button.setAttribute(
					"aria-pressed",
					Math.abs(target - value) < 0.02 ? "true" : "false",
				);
			});
			root.setAttribute("data-spread-now", value.toFixed(2));
			writeReadout();
		}

		function setSpread(next, instant) {
			var value = clamp(Number(next) || 0, 0, 1);
			spread.target = value;
			root.setAttribute("data-spread", String(Math.round(value * 100)));
			if (instant || still.matches || !visible) {
				spread.value = value;
				applySpread();
				draw();
				return;
			}
			run();
		}

		/* ---- loop ---- */

		function tick(now) {
			var dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
			last = now;
			var delta = spread.target - spread.value;
			if (Math.abs(delta) < 0.0012) spread.value = spread.target;
			else spread.value += delta * (1 - Math.exp(-dt / FOLLOW_TAU));
			applySpread();
			draw();
			if (spread.value !== spread.target) {
				frame = window.requestAnimationFrame(tick);
			} else {
				frame = 0;
				last = 0;
			}
		}

		function run() {
			if (frame || !visible) return;
			last = 0;
			frame = window.requestAnimationFrame(tick);
		}

		/* ---- reading ---- */

		function nodeInfo(id) {
			return nodes[id] || null;
		}

		function activeNodeKey() {
			var key = context.activeNode;
			if (nodes[key]) return key;
			if (CONTEXT_ALIAS[key] && nodes[CONTEXT_ALIAS[key]])
				return CONTEXT_ALIAS[key];
			// "ui-control": the click belongs to the Seller, the first region below is what runs
			return flowKeys()[0] || "route";
		}

		function activePlane() {
			var info = nodeInfo(activeNodeKey());
			return info ? info.plane : "interface";
		}

		function isValid() {
			if (context.validationState) return context.validationState === "valid";
			return !!context.valid;
		}

		function imageSrc(role) {
			if (role === "preview") return context.assetURL || "";
			return context.designAssetURL || "";
		}

		/** What the pad says. A node in the operation reads out what it actually returned. */
		function padState(id) {
			var entry = flowEntry(id);
			if (entry) {
				if (entry.status === "blocked") return entry.output || "bị chặn";
				if (entry.output) return entry.output;
				if (entry.status === "idle") return "chưa chạy";
			}
			// this node is not part of the action: it keeps what it already had
			switch (id) {
				case "schema":
					return "đọc khi mở bảng";
				case "route":
					return hasFlow()
						? "không tham gia"
						: context.eventKey
							? "đã chuyển"
							: "chờ";
				case "candidate":
					return context.revision
						? "giữ bản rev " + context.revision
						: "giữ riêng";
				case "draft":
					return "giữ cấu hình hiện tại";
				case "validate":
					return "giữ kết quả trước";
				case "resolve":
					return "giữ ảnh hiện tại";
				case "output":
					return "giữ kết quả trước";
				case "document":
					return "giữ bản đang dùng";
				case "canvas-output":
					return "giữ hình hiện tại";
				default:
					return "";
			}
		}

		/** One line of a flow entry, prefixed, or a "kept as is" line when the node is not used. */
		function flowLine(id, prefix, fallback) {
			var entry = flowEntry(id);
			if (entry && entry.output) return prefix + " · " + entry.output;
			return (prefix ? prefix + " · " : "") + fallback;
		}

		function writeReadout() {
			if (!readout) return;
			var percent = Math.round(spread.value * 100);
			var info = nodeInfo(activeNodeKey());
			var word =
				percent === 0 ? "khép" : percent === 100 ? "mở hết" : "tách " + percent;
			var line = word + " · " + (info ? info.label : "4 lớp");
			if (readout.textContent !== line) readout.textContent = line;
		}

		function announce(text) {
			if (!say || !text || text === announced) return;
			announced = text;
			say.textContent = text;
		}

		function applyEditorState() {
			// tabs
			var tabDesign = portEl("tab-design");
			var tabPersonalize = portEl("tab-personalize");
			[tabDesign, tabPersonalize].forEach(function (el) {
				if (!el) return;
				var own = el === tabDesign ? "design" : "personalize";
				var on = (context.mode || "personalize") === own;
				el.setAttribute("data-on", on ? "true" : "false");
				if (el.getAttribute("role") === "tab")
					el.setAttribute("aria-selected", on ? "true" : "false");
			});

			// source cards
			var names = context.sourceNames || [];
			Array.prototype.forEach.call(
				root.querySelectorAll("[data-source-card]"),
				function (card, index) {
					card.setAttribute("data-on", index < names.length ? "true" : "false");
					var label = card.querySelector("b");
					if (label && names[index]) label.textContent = names[index];
				},
			);
			var count = root.querySelector("[data-stk-count]");
			if (count)
				count.textContent = names.length
					? names.length + " nguồn"
					: "Cần ít nhất 1";

			// enable + opacity controls
			var toggle = portEl("enable");
			if (toggle)
				toggle.setAttribute("data-on", context.enabled ? "true" : "false");
			var draftFlag = root.querySelector("[data-stk-draft]");
			if (draftFlag)
				draftFlag.setAttribute(
					"data-sold",
					isValid() && context.enabled ? "true" : "false",
				);
			var opacityValue = root.querySelector("[data-stk-opacity-value]");
			var opacityFill = root.querySelector("[data-stk-opacity-fill]");
			var rawOpacity = Number(context.opacity);
			if (!isFinite(rawOpacity)) rawOpacity = 1;
			if (rawOpacity > 1) rawOpacity = rawOpacity / 100; // tolerate a page that still sends percent
			var opacity = clamp(rawOpacity, 0, 1);
			if (opacityValue)
				opacityValue.textContent = Math.round(opacity * 100) + "%";
			if (opacityFill)
				opacityFill.style.width = (opacity * 100).toFixed(1) + "%";

			// the artboard shows the effective preview when there is one, and the Seller's own
			// artwork otherwise — the original is never dropped because a preview is missing.
			// the hair layer is a real transparent PNG supplied by the page. There is no drawn
			// stand-in: no asset means the layer is simply hidden, and the Seller's own artwork
			// is what stays in the document.
			var portraitImage = root.querySelector("[data-hair-img]");
			var asset = context.assetURL || context.designAssetURL || "";
			if (portraitImage) {
				var isImg = portraitImage.tagName === "IMG";
				if (asset) {
					if (isImg) {
						if (portraitImage.getAttribute("src") !== asset)
							portraitImage.setAttribute("src", asset);
						portraitImage.style.opacity = opacity.toFixed(3);
					} else {
						if (portraitImage.getAttribute("href") !== asset) {
							portraitImage.setAttribute("href", asset);
							portraitImage.setAttributeNS(
								"http://www.w3.org/1999/xlink",
								"xlink:href",
								asset,
							);
						}
						portraitImage.setAttribute("opacity", opacity.toFixed(3));
					}
					portraitImage.setAttribute("data-empty", "false");
				} else {
					if (isImg) {
						portraitImage.removeAttribute("src");
						portraitImage.style.opacity = "0";
					} else {
						portraitImage.removeAttribute("href");
						portraitImage.removeAttributeNS(
							"http://www.w3.org/1999/xlink",
							"xlink:href",
						);
						portraitImage.setAttribute("opacity", "0");
					}
					portraitImage.setAttribute("data-empty", "true");
				}
			}

			// node thumbnails: Artwork keeps the original, Ghép hình shows the effective preview
			Array.prototype.forEach.call(
				root.querySelectorAll("[data-stack-thumb]"),
				function (img) {
					var role = img.getAttribute("data-stack-thumb");
					var src = imageSrc(role);
					var box = img.parentElement;
					if (src) {
						if (img.getAttribute("src") !== src) img.setAttribute("src", src);
						img.setAttribute("data-empty", "false");
						if (box) box.setAttribute("data-has", "true");
					} else {
						img.removeAttribute("src");
						img.setAttribute("data-empty", "true");
						if (box) box.setAttribute("data-has", "false");
					}
				},
			);
		}

		function render() {
			var key = activeNodeKey();
			var plane = activePlane();

			// the operation changed: rebuild the connectors before drawing them
			var signature = flowKeys().join(">");
			if (signature !== linkSignature) buildLinks();

			root.setAttribute("data-mode", context.mode || "personalize");
			root.setAttribute("data-active-node", key);
			root.setAttribute("data-valid", isValid() ? "true" : "false");
			root.setAttribute("data-enabled", context.enabled ? "true" : "false");
			if (context.eventKey) root.setAttribute("data-event", context.eventKey);
			else root.removeAttribute("data-event");

			var keys = flowKeys();
			var activeIdx = keys.indexOf(key);
			var skipPlugin = !!context.bypass || (hasFlow() && !plugInFlow(keys));
			root.setAttribute("data-bypass", skipPlugin ? "true" : "false");
			// a plane is quiet only when the operation does not touch it at all
			var inFlow = {};
			keys.forEach(function (id) {
				var entry = nodes[id];
				if (entry) inFlow[entry.plane] = true;
			});
			planeEls.forEach(function (el) {
				var id = el.getAttribute("data-plane");
				el.setAttribute("data-active", id === plane ? "true" : "false");
				el.setAttribute("data-dim", !inFlow[id] ? "true" : "false");
				el.setAttribute(
					"data-bypass",
					skipPlugin && id === "plugin" ? "true" : "false",
				);
			});

			applyEditorState();

			// pads
			Object.keys(padEls).forEach(function (id) {
				var el = padEls[id];
				var info = nodeInfo(id);
				var on = id === key;
				var idx = keys.indexOf(id);
				var step = Number(context.traceStep) || 0;
				var done =
					activeIdx >= 0
						? idx >= 0 && idx < activeIdx
						: step > 0 &&
							(info ? info.order : 0) > 0 &&
							(info ? info.order : 0) <= step;
				el.setAttribute("data-on", on ? "true" : "false");
				el.setAttribute("data-done", !on && done ? "true" : "false");
				el.setAttribute("aria-pressed", on ? "true" : "false");
				if (idx >= 0) el.setAttribute("data-flow", String(idx));
				else el.removeAttribute("data-flow");
				var entry = flowEntry(id);
				if (entry && entry.status) el.setAttribute("data-status", entry.status);
				else el.removeAttribute("data-status");
				if (skipPlugin && info && info.plane === "plugin")
					el.setAttribute("data-bypass", "true");
				else el.removeAttribute("data-bypass");
				if (id === "validate")
					el.setAttribute("data-fail", isValid() ? "false" : "true");
				var state = el.querySelector("[data-pad-state]");
				if (state) state.textContent = padState(id);
			});

			// state slots on the lower plates
			var names = context.sourceNames || [];
			var applied = context.appliedNames || [];
			// every line reads what the flow actually returned for that node. A node outside the
			// action says it kept its previous value; nothing is inferred from playback position.
			var slots = {
				enabled: context.enabled ? "Cho chọn ảnh · bật" : "Cho chọn ảnh · tắt",
				sources: names.length
					? "Nguồn · " + names.join(" + ")
					: "Nguồn · chưa chọn",
				draft: names.length
					? "Bản đang chỉnh · " + names.join(" + ")
					: "Bản đang chỉnh · chưa có nguồn",
				config: flowLine("draft", "Bản đang chỉnh", "giữ cấu hình hiện tại"),
				valid: flowLine("validate", "Kiểm tra", isValid() ? "đạt" : "invalid"),
				effective: flowLine("resolve", "Hiệu lực", "giữ ảnh hiện tại"),
				layout: "Bố trí · giữ theo thiết kế",
				applied: applied.length
					? "Đang dùng · " + applied.join(" + ")
					: "Đang dùng · thiết kế gốc",
				out: flowLine("canvas-output", "Hình xem trước", "giữ lần ghép trước"),
			};
			Object.keys(slots).forEach(function (slot) {
				var el = root.querySelector('[data-slot="' + slot + '"]');
				if (!el) return;
				if (el.textContent !== slots[slot]) el.textContent = slots[slot];
				var tone = "";
				if (slot === "valid") tone = isValid() ? "on" : "off";
				if (slot === "enabled") tone = context.enabled ? "on" : "off";
				if (slot === "config") tone = flowEntry("draft") ? "accent" : "";
				if (slot === "out") tone = flowEntry("canvas-output") ? "accent" : "";
				if (skipPlugin && slot === "config") tone = "";
				if (tone) el.setAttribute("data-tone", tone);
				else el.removeAttribute("data-tone");
			});

			Array.prototype.forEach.call(
				root.querySelectorAll("[data-led]"),
				function (led, index) {
					var on = index === 0 ? context.enabled : isValid();
					led.setAttribute("data-on", on ? "true" : "false");
					led.setAttribute(
						"data-warn",
						!isValid() && index === 0 ? "true" : "false",
					);
				},
			);

			// side column: layer/module facts only; input/output and the live message stay with the page
			var info = nodeInfo(key);
			var planeInfo = planes[plane] || FALLBACK_PLANES[plane];
			if (col.title) col.title.textContent = info ? info.title : planeInfo.name;
			if (col.role) col.role.textContent = info ? info.role : planeInfo.role;
			if (col.api) {
				var api = info ? info.api : "";
				if (col.api.textContent !== api) col.api.textContent = api;
			}
			Array.prototype.forEach.call(
				root.querySelectorAll("[data-layer-row]"),
				function (row) {
					row.setAttribute(
						"data-active",
						row.getAttribute("data-layer-row") === plane ? "true" : "false",
					);
				},
			);
			Array.prototype.forEach.call(
				root.querySelectorAll("[data-step]"),
				function (el) {
					var id = el.getAttribute("data-step");
					var on = id === key;
					var idx = keys.indexOf(id);
					var step = Number(context.traceStep) || 0;
					var order = nodeInfo(id) ? nodeInfo(id).order : 0;
					var done =
						activeIdx >= 0
							? idx >= 0 && idx < activeIdx
							: order > 0 && order <= step;
					el.setAttribute("data-on", on ? "true" : "false");
					el.setAttribute("data-done", !on && done ? "true" : "false");
					el.setAttribute("aria-pressed", on ? "true" : "false");
				},
			);

			var chips = {
				sources: names.length ? "Nguồn · " + names.join(" + ") : "Nguồn · —",
				applied: applied.length
					? "Đang dùng · " + applied.join(" + ")
					: "Đang dùng · —",
				valid: isValid() ? "Kiểm tra · đạt" : "Kiểm tra · invalid",
			};
			Object.keys(chips).forEach(function (id) {
				var el = root.querySelector('[data-chip="' + id + '"]');
				if (!el) return;
				if (el.textContent !== chips[id]) el.textContent = chips[id];
				el.setAttribute(
					"data-on",
					id === "valid" && isValid() ? "true" : "false",
				);
			});

			writeReadout();
			draw();
			announce(context.message || (info ? info.title : ""));
		}

		/* ---- selection ---- */

		function emitSelect(id) {
			try {
				window.dispatchEvent(
					new CustomEvent("stack-select", { detail: { node: id } }),
				);
			} catch (error) {
				/* CustomEvent unavailable: the drawing still works on its own */
			}
		}

		function select(id, opts) {
			if (!id) return;
			var info = nodeInfo(id);
			if (!info) return;
			context.activeNode = id;
			var idx = flowIndex(id);
			context.traceStep = idx >= 0 ? idx : info.order;
			render();
			announce(info.title);
			if (!opts || opts.silent !== true) emitSelect(id);
		}

		root.addEventListener("click", function (event) {
			var pad = event.target.closest("[data-node]");
			if (pad && nodes[pad.getAttribute("data-node")]) {
				select(pad.getAttribute("data-node"));
				return;
			}
			var stepEl = event.target.closest("[data-step]");
			if (stepEl) {
				select(stepEl.getAttribute("data-step"));
				return;
			}
			var layer = event.target.closest("[data-layer-row]");
			if (layer) {
				var id = layer.getAttribute("data-layer-row");
				var first = PRIMARY[id];
				if (first) select(first);
				return;
			}
			var edge = event.target.closest("[data-stack-edge]");
			if (edge) {
				var plate = edge.closest("[data-plane]");
				var plateKey = plate ? PRIMARY[plate.getAttribute("data-plane")] : null;
				if (plateKey) select(plateKey);
			}
		});

		root.addEventListener("pointerover", function (event) {
			var pad = event.target.closest("[data-node]");
			var key = pad ? pad.getAttribute("data-node") : "";
			if (nodes[key]) root.setAttribute("data-hover-node", key);
			else root.removeAttribute("data-hover-node");
		});
		root.addEventListener("pointerleave", function () {
			root.removeAttribute("data-hover-node");
		});

		root.addEventListener("keydown", function (event) {
			if (event.metaKey || event.ctrlKey || event.altKey) return;
			if (event.target && event.target.tagName === "INPUT") return;
			var key = event.key;
			if (key === "ArrowUp" || key === "ArrowDown") {
				event.preventDefault();
				var step =
					((key === "ArrowUp" ? 6 : -6) * (event.shiftKey ? 3 : 1)) / 100;
				setSpread(clamp(spread.target + step, 0, 1));
				return;
			}
			if (key === "Home" || key === "End") {
				event.preventDefault();
				setSpread(key === "Home" ? 0 : 1);
				return;
			}
			if ((key === " " || key === "Enter") && event.target === root) {
				event.preventDefault();
				setSpread(spread.target > 0.5 ? 0 : 1);
				return;
			}
			if (key === "ArrowLeft" || key === "ArrowRight") {
				event.preventDefault();
				var keys = flowKeys();
				var index = keys.indexOf(activeNodeKey());
				if (index < 0) index = 0;
				var next = key === "ArrowRight" ? index + 1 : index - 1;
				if (next < 0) next = keys.length - 1;
				if (next >= keys.length) next = 0;
				select(keys[next]);
				return;
			}
			if (key === "Escape") setSpread(0);
		});

		if (slider) {
			slider.addEventListener("input", function () {
				setSpread(Number(slider.value) / 100, true);
			});
		}
		jumpButtons.forEach(function (button) {
			button.addEventListener("click", function () {
				setSpread(Number(button.getAttribute("data-stack-jump")) / 100);
			});
		});

		/* ---- watch the parent's Editor re-render ---- */

		var editorHost = root.querySelector("[data-stack-editor]");
		var rebuildFrame = 0;
		function scheduleRebuild() {
			if (rebuildFrame) return;
			rebuildFrame = window.requestAnimationFrame(function () {
				rebuildFrame = 0;
				padEls = {};
				Array.prototype.forEach.call(
					root.querySelectorAll(".stack-plane [data-node]"),
					function (el) {
						var key = el.getAttribute("data-node");
						if (nodes[key] && !padEls[key]) padEls[key] = el;
					},
				);
				fitEditor();
				buildLinks();
				draw();
			});
		}
		if (editorHost && typeof MutationObserver === "function") {
			new MutationObserver(scheduleRebuild).observe(editorHost, {
				childList: true,
				subtree: true,
			});
		}

		/* ---- visibility, resize, fonts ---- */

		if (typeof IntersectionObserver === "function") {
			new IntersectionObserver(
				function (entries) {
					visible = entries[entries.length - 1].isIntersecting;
					if (visible) {
						applySpread(true);
						draw();
						if (spread.value !== spread.target) run();
					}
				},
				{ rootMargin: "140px 0px" },
			).observe(root);
		}

		var resizeFrame = 0;
		function onResize() {
			if (resizeFrame) return;
			resizeFrame = window.requestAnimationFrame(function () {
				resizeFrame = 0;
				fitEditor();
				measure();
				draw();
			});
		}
		if (typeof ResizeObserver === "function")
			new ResizeObserver(onResize).observe(root);
		else window.addEventListener("resize", onResize);
		if (document.fonts && document.fonts.ready)
			document.fonts.ready.then(onResize);

		/* ---- boot ---- */

		fitEditor();
		buildLinks();
		measure();
		applySpread(true);
		render();
		window.requestAnimationFrame(draw);

		var api = {
			root: root,
			nodes: nodes,
			chain: chain,
			flowKeys: flowKeys,
			get context() {
				return context;
			},
			setSpread: function (value, instant) {
				setSpread(
					Number(value) > 1 ? Number(value) / 100 : Number(value),
					instant,
				);
			},
			select: function (id) {
				select(id);
			},
			refresh: function () {
				scheduleRebuild();
				measure();
			},
			measure: measure,
			draw: draw,
			render: render,
			open: function () {
				setSpread(1);
			},
			close: function () {
				setSpread(0);
			},
		};
		Object.defineProperty(api, "routes", {
			get: function () {
				return routes;
			},
		});
		instances.set(root, api);
		window.__stack = api;
		return api;
	}

	/* --------------------------------------------------------------- public */

	function initStack(options) {
		var root =
			(options && options.root) || document.querySelector("#stack-stage");
		if (!root) return null;
		var api = mount(root, options || {});
		if (pending) {
			var queued = pending;
			pending = null;
			updateStack(queued);
		}
		return api;
	}

	function updateStack(context) {
		var root = document.querySelector("#stack-stage");
		if (!root) return null;
		var api = instances.get(root);
		if (!api) {
			pending = Object.assign({}, pending || {}, context || {});
			initStack();
			return instances.get(root) || null;
		}
		var next = context || {};
		Object.keys(next).forEach(function (key) {
			if (next[key] !== undefined) api.context[key] = next[key];
		});
		api.render();
		return api;
	}

	window.initStack = initStack;
	window.updateStack = updateStack;

	function boot() {
		var root = document.querySelector("#stack-stage");
		if (!root || root.getAttribute("data-stack-boot") === "off") return;
		var params = new URLSearchParams(window.location.search || "");
		var hash = window.location.hash || "";
		var api = initStack({ root: root });
		if (!api) return;
		var forced = params.get("stack");
		var node = params.get("node");
		if (hash.indexOf("stack=apart") >= 0 || forced === "apart")
			api.setSpread(1, true);
		else if (forced && /^\d+$/.test(forced))
			api.setSpread(Number(forced), true);
		if (node) api.select(node);
	}

	if (document.readyState === "loading")
		document.addEventListener("DOMContentLoaded", boot);
	else boot();
})();
