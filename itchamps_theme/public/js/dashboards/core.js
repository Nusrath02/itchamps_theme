// ITChamps module dashboards — shared helpers and renderer.
// READ-ONLY: only frappe.db.get_list / get_count (GET-style reads, respecting the user's permissions).
// Never inserts, saves, deletes or changes any record.
(() => {
	const ITC = (window.itcDash = window.itcDash || { modules: {} });

	const esc = (v) => frappe.utils.escape_html(v == null ? "" : String(v));
	const fmt = (n) => (Number(n) || 0).toLocaleString("en-IN");
	const pct = (part, whole) => (whole ? Math.round((part / whole) * 100) : 0);
	const icon = (name) => frappe.utils.icon(name, "sm");

	ITC.util = { esc, fmt, pct, icon };

	ITC.today = () => frappe.datetime.str_to_obj(frappe.datetime.get_today());
	ITC.monthStart = () => frappe.datetime.month_start();
	ITC.yearStart = () => frappe.datetime.year_start();

	ITC.list = (doctype, args) => frappe.db.get_list(doctype, { limit: 5000, ...args });
	ITC.count = (doctype, filters) => frappe.db.count(doctype, { filters });

	ITC.groupCount = (rows, key, emptyLabel = "Not set") => {
		const map = {};
		rows.forEach((r) => {
			const k = r[key] || emptyLabel;
			map[k] = (map[k] || 0) + 1;
		});
		return Object.entries(map)
			.map(([label, value]) => ({ label, value }))
			.sort((a, b) => b.value - a.value);
	};

	ITC.topN = (items, n = 7) => {
		if (items.length <= n + 1) return items;
		const head = items.slice(0, n);
		const rest = items.slice(n).reduce((s, i) => s + i.value, 0);
		return [...head, { label: __("Others"), value: rest }];
	};

	const PALETTE = ["#1b374c", "#008bb1", "#33b5d6", "#b45309", "#15803d", "#87888a", "#0b6a80", "#b91c1c"];
	ITC.palette = PALETTE;

	// ---------- HTML builders ----------
	ITC.hero = ({ title, subtitle, actions = [] }) => {
		const date = ITC.today().toLocaleDateString("en-IN", {
			weekday: "short", day: "numeric", month: "short", year: "numeric",
		});
		const btns = actions
			.map(
				(a, i) =>
					`<a class="itc-btn ${i === 0 ? "itc-btn-primary" : ""}" href="${esc(a.route)}">${icon(a.icon || "arrow-right")}<span>${esc(a.label)}</span></a>`
			)
			.join("");
		return `<div class="itc-hero">
			<div><div class="itc-hero-title">${esc(title)}</div>
			<div class="itc-hero-sub">${esc(subtitle)} • <b>${esc(date)}</b></div></div>
			<div class="itc-hero-actions">${btns}</div></div>`;
	};

	// tone: teal | navy | amber | green | red
	ITC.stat = ({ label, value, pill, pillTone = "teal", icon: ic = "bar-chart", tone = "teal", footLabel, footValue, route }) => `
		<a class="itc-stat" ${route ? `href="${esc(route)}"` : ""}>
			<div class="itc-stat-top"><span class="itc-stat-label">${esc(label)}</span>
			<span class="itc-stat-icon itc-tone-${tone}">${icon(ic)}</span></div>
			<div class="itc-stat-value">${fmt(value)}${pill ? `<span class="itc-pill itc-tone-${pillTone}">${esc(pill)}</span>` : ""}</div>
			${footLabel ? `<div class="itc-stat-foot"><span>${esc(footLabel)}</span><b>${footValue != null ? esc(footValue) : ""}</b></div>` : ""}
		</a>`;

	ITC.bars = ({ title, subtitle, items, total }) => {
		const max = Math.max(1, ...items.map((i) => i.value));
		const rows = items.length
			? items
					.map(
						(i, idx) => `<div class="itc-bar-row">
				<span class="itc-bar-label" title="${esc(i.label)}">${esc(i.label)}</span>
				<span class="itc-bar-track"><span class="itc-bar-fill ${idx % 2 ? "alt" : ""}" style="width:${(i.value / max) * 100}%"></span></span>
				<span class="itc-bar-val"><b>${fmt(i.value)}</b> ${pct(i.value, total)}%</span></div>`
					)
					.join("")
			: `<div class="itc-empty">${__("No records to show yet")}</div>`;
		return `<div class="itc-card"><div class="itc-card-title">${esc(title)}</div>
			<div class="itc-card-sub">${esc(subtitle)}</div><div class="itc-bars">${rows}</div></div>`;
	};

	ITC.donut = ({ title, subtitle, items, centerLabel = __("Total") }) => {
		const total = items.reduce((s, i) => s + i.value, 0);
		const r = 52, c = 2 * Math.PI * r;
		let offset = 0;
		const arcs = total
			? items
					.map((i, idx) => {
						const len = (i.value / total) * c;
						const seg = `<circle r="${r}" cx="70" cy="70" fill="none" stroke="${PALETTE[idx % PALETTE.length]}" stroke-width="20"
							stroke-dasharray="${len} ${c - len}" stroke-dashoffset="${-offset}"></circle>`;
						offset += len;
						return seg;
					})
					.join("")
			: `<circle r="${r}" cx="70" cy="70" fill="none" stroke="#e5e7eb" stroke-width="20"></circle>`;
		const legend = items
			.map(
				(i, idx) => `<div class="itc-legend-row"><span class="itc-dot" style="background:${PALETTE[idx % PALETTE.length]}"></span>
				<span class="itc-legend-label">${esc(i.label)}</span><b>${fmt(i.value)}</b><span class="itc-muted">${pct(i.value, total)}%</span></div>`
			)
			.join("");
		return `<div class="itc-card"><div class="itc-card-title">${esc(title)}</div><div class="itc-card-sub">${esc(subtitle)}</div>
			<div class="itc-donut-wrap"><div class="itc-donut"><svg viewBox="0 0 140 140" role="img" aria-label="${esc(title)}">
			<g transform="rotate(-90 70 70)">${arcs}</g></svg>
			<div class="itc-donut-center"><b>${fmt(total)}</b><span>${esc(centerLabel)}</span></div></div>
			<div class="itc-legend">${legend || `<div class="itc-empty">${__("No records to show yet")}</div>`}</div></div></div>`;
	};

	// ---------- Mounting ----------
	let renderToken = 0;

	const currentModule = () => {
		const route = frappe.get_route() || [];
		if (route[0] !== "Workspaces") return null;
		const name = route[route.length - 1];
		return ITC.modules[name] ? name : null;
	};

	const mount = async () => {
		document.querySelectorAll(".itc-dash").forEach((el) => {
			if (el.dataset.module !== currentModule()) el.remove();
		});
		const name = currentModule();
		if (!name) return;
		const host = document.querySelector(".layout-main-section .editor-js-container");
		if (!host || host.parentElement.querySelector(`.itc-dash[data-module="${CSS.escape(name)}"]`)) return;

		const panel = document.createElement("div");
		panel.className = "itc-dash";
		panel.dataset.module = name;
		panel.innerHTML = `<div class="itc-loading">${__("Loading dashboard…")}</div>`;
		host.parentElement.insertBefore(panel, host);

		const token = ++renderToken;
		try {
			const html = await ITC.modules[name]();
			if (token === renderToken && panel.isConnected) panel.innerHTML = html;
		} catch (e) {
			console.warn("[itchamps_theme] dashboard skipped:", e);
			panel.remove();
		}
	};

	let scheduled = false;
	const schedule = () => {
		if (scheduled) return;
		scheduled = true;
		setTimeout(() => {
			scheduled = false;
			mount();
		}, 150);
	};

	$(document).on("page-change", schedule);
	frappe.router && frappe.router.on && frappe.router.on("change", schedule);
	new MutationObserver(() => {
		if (currentModule() && !document.querySelector(".itc-dash")) schedule();
	}).observe(document.body, { childList: true, subtree: true });
})();
