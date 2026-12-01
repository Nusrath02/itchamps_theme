// ITChamps module dashboards — shared helpers, widgets and mounting.
// READ-ONLY: uses frappe.db.get_list only, so every number respects the logged-in user's permissions.
// Nothing here inserts, saves, submits or deletes any record.
(() => {
	const ITC = (window.itcDash = window.itcDash || { modules: {} });

	const esc = (v) => frappe.utils.escape_html(v == null ? "" : String(v));
	const fmt = (n) => (Number(n) || 0).toLocaleString("en-IN");
	const pct = (part, whole) => (whole ? Math.round((part / whole) * 100) : 0);
	const icon = (name) => frappe.utils.icon(name, "sm");
	const d = (s) => frappe.datetime.str_to_obj(s);
	const ymd = (dt) => frappe.datetime.obj_to_str(dt).slice(0, 10);
	ITC.util = { esc, fmt, pct, icon, d, ymd };

	ITC.COLORS = ["#008bb1", "#1b374c", "#33b5d6", "#b45309", "#15803d", "#87888a", "#0b6a80", "#b91c1c"];

	ITC.list = (doctype, args) => frappe.db.get_list(doctype, { limit: 5000, ...args });
	ITC.safeList = async (doctype, args) => {
		try {
			return await ITC.list(doctype, args);
		} catch (e) {
			return [];
		}
	};

	ITC.groupCount = (rows, key, emptyLabel = __("Not set")) => {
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
		const rest = items.slice(n).reduce((s, i) => s + i.value, 0);
		return [...items.slice(0, n), { label: __("Others"), value: rest }];
	};

	// Last `n` month buckets, oldest first: [{label:'Jan', start:'2026-01-01', end:'2026-01-31'}]
	ITC.months = (n = 12) => {
		const out = [];
		const now = d(frappe.datetime.get_today());
		for (let i = n - 1; i >= 0; i--) {
			const s = new Date(now.getFullYear(), now.getMonth() - i, 1);
			const e = new Date(now.getFullYear(), now.getMonth() - i + 1, 0);
			out.push({ label: s.toLocaleDateString("en-IN", { month: "short" }), start: ymd(s), end: ymd(e) });
		}
		return out;
	};

	// ---------- Widgets (HTML) ----------
	const greeting = () => {
		const h = new Date().getHours();
		return h < 12 ? __("Good morning") : h < 17 ? __("Good afternoon") : __("Good evening");
	};

	ITC.hero = ({ title, subtitle, actions = [] }) => {
		const first = (frappe.boot.user.first_name || frappe.session.user_fullname || "").split(" ")[0];
		const date = d(frappe.datetime.get_today()).toLocaleDateString("en-IN", {
			weekday: "long", day: "numeric", month: "long", year: "numeric",
		});
		const btns = actions
			.map((a, i) => `<a class="itc-btn ${i === 0 ? "itc-btn-primary" : ""}" href="${esc(a.route)}">${icon(a.icon || "arrow-right")}<span>${esc(a.label)}</span></a>`)
			.join("");
		return `<section class="itc-hero">
			<div class="itc-hero-text">
				<div class="itc-hero-eyebrow">${esc(greeting())}${first ? `, ${esc(first)}` : ""} · ${esc(date)}</div>
				<h2 class="itc-hero-title">${esc(title)}</h2>
				<p class="itc-hero-sub">${esc(subtitle)}</p>
			</div>
			<div class="itc-hero-actions">${btns}</div>
		</section>`;
	};

	const spark = (values = [], color = "#008bb1") => {
		if (values.length < 2) return "";
		const w = 96, h = 32, max = Math.max(...values, 1), min = Math.min(...values, 0);
		const span = max - min || 1;
		const pts = values.map((v, i) => `${((i / (values.length - 1)) * w).toFixed(1)},${(h - 2 - ((v - min) / span) * (h - 4)).toFixed(1)}`).join(" ");
		return `<svg class="itc-spark" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">
			<polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></polyline></svg>`;
	};

	// tone: teal | navy | amber | green | red
	ITC.kpi = ({ label, value, suffix = "", hint, hintTone = "muted", icon: ic = "bar-chart", tone = "teal", trend, route }) => `
		<a class="itc-kpi" ${route ? `href="${esc(route)}"` : ""}>
			<div class="itc-kpi-head"><span class="itc-kpi-icon itc-tone-${tone}">${icon(ic)}</span><span class="itc-kpi-label">${esc(label)}</span></div>
			<div class="itc-kpi-body">
				<div><div class="itc-kpi-value">${typeof value === "number" ? fmt(value) : esc(value)}<small>${esc(suffix)}</small></div>
				${hint ? `<div class="itc-kpi-hint itc-text-${hintTone}">${esc(hint)}</div>` : ""}</div>
				${spark(trend, tone === "amber" ? "#b45309" : tone === "navy" ? "#1b374c" : tone === "green" ? "#15803d" : "#008bb1")}
			</div>
		</a>`;

	ITC.card = ({ title, subtitle, body, link, cls = "" }) => `
		<section class="itc-card ${cls}">
			<header class="itc-card-head"><div><h3>${esc(title)}</h3>${subtitle ? `<p>${esc(subtitle)}</p>` : ""}</div>
			${link ? `<a class="itc-card-link" href="${esc(link.route)}">${esc(link.label)} ${icon("chevron-right")}</a>` : ""}</header>
			<div class="itc-card-body">${body}</div>
		</section>`;

	ITC.chartSlot = (id, height = 240) => `<div class="itc-chart" data-chart="${esc(id)}" style="height:${height}px"></div>`;

	ITC.bars = (items, total) => {
		if (!items.length) return ITC.empty(__("No records to show yet"));
		const max = Math.max(1, ...items.map((i) => i.value));
		return `<div class="itc-bars">${items
			.map((i, idx) => `<div class="itc-bar-row">
				<span class="itc-bar-label" title="${esc(i.label)}">${esc(i.label)}</span>
				<span class="itc-bar-track"><span class="itc-bar-fill" style="width:${(i.value / max) * 100}%;background:${ITC.COLORS[idx % 2]}"></span></span>
				<span class="itc-bar-val"><b>${fmt(i.value)}</b><small>${pct(i.value, total)}%</small></span></div>`)
			.join("")}</div>`;
	};

	ITC.split = (items) => {
		const total = items.reduce((s, i) => s + i.value, 0);
		if (!total) return "";
		return `<div class="itc-split">${items.map((i, idx) => `<span style="width:${(i.value / total) * 100}%;background:${ITC.COLORS[idx % ITC.COLORS.length]}" title="${esc(i.label)}: ${fmt(i.value)}"></span>`).join("")}</div>
			<div class="itc-split-legend">${items.map((i, idx) => `<span><i style="background:${ITC.COLORS[idx % ITC.COLORS.length]}"></i>${esc(i.label)} <b>${fmt(i.value)}</b></span>`).join("")}</div>`;
	};

	const initials = (name) => (name || "?").split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase();
	ITC.person = ({ name, image, meta, badge, badgeTone = "teal", route }) => `
		<a class="itc-person" ${route ? `href="${esc(route)}"` : ""}>
			${image ? `<img class="itc-avatar" src="${esc(image)}" alt="" width="34" height="34">` : `<span class="itc-avatar">${esc(initials(name))}</span>`}
			<span class="itc-person-text"><b>${esc(name)}</b><small>${esc(meta || "")}</small></span>
			${badge ? `<span class="itc-badge itc-tone-${badgeTone}">${esc(badge)}</span>` : ""}
		</a>`;

	ITC.empty = (text) => `<div class="itc-empty">${icon("inbox")}<span>${esc(text)}</span></div>`;

	ITC.mountChart = (panel, id, options) => {
		const el = panel.querySelector(`[data-chart="${CSS.escape(id)}"]`);
		if (!el) return;
		try {
			new frappe.Chart(el, { height: parseInt(el.style.height, 10) || 240, colors: ITC.COLORS, animate: false, ...options });
		} catch (e) {
			el.innerHTML = ITC.empty(__("Chart unavailable"));
		}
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
		const name = currentModule();
		document.querySelectorAll(".itc-dash").forEach((el) => el.dataset.module !== name && el.remove());
		document.body.classList.toggle("itc-has-dash", !!name);
		if (!name) return;
		const host = document.querySelector(".layout-main-section .editor-js-container");
		if (!host || host.parentElement.querySelector(".itc-dash")) return;

		const panel = document.createElement("div");
		panel.className = "itc-dash";
		panel.dataset.module = name;
		panel.innerHTML = `<div class="itc-skeleton"></div>`;
		host.parentElement.insertBefore(panel, host);

		const token = ++renderToken;
		try {
			const out = await ITC.modules[name]();
			if (token !== renderToken || !panel.isConnected) return;
			panel.innerHTML = out.html;
			(out.charts || []).forEach((c) => ITC.mountChart(panel, c.id, c.options));
		} catch (e) {
			console.warn("[itchamps_theme] dashboard skipped:", e);
			panel.remove();
		}
	};

	let timer = null;
	const schedule = () => {
		clearTimeout(timer);
		timer = setTimeout(mount, 150);
	};
	$(document).on("page-change", schedule);
	if (frappe.router && frappe.router.on) frappe.router.on("change", schedule);
	new MutationObserver(() => {
		if (currentModule() && !document.querySelector(".itc-dash")) schedule();
	}).observe(document.body, { childList: true, subtree: true });
})();
