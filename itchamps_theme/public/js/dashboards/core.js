// =====================================================================
// ITChamps module dashboards — shared engine (READ-ONLY)
//   itcDash.register({ workspace, method, title, layout, charts })  — one call per module file
// Shows the module's dashboard in place of its workspace body (/desk/<module>).
// Frappe's own workspace content comes back in workspace Edit mode.
// Nothing here writes data: it only calls read-only whitelisted methods
// and opens lists / forms when you click.
// =====================================================================

const ICONS = {
	plus: '<path d="M12 5v14M5 12h14"/>',
	file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
	check: '<path d="M20 6L9 17l-5-5"/>',
	clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
	wallet: '<path d="M20 7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4z"/>',
	inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
	grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
	arrow: '<path d="M5 12h14M12 5l7 7-7 7"/>',
	report: '<path d="M3 3v18h18"/><path d="M18 17V9M13 17V5M8 17v-3"/>',
	settings: '<circle cx="12" cy="12" r="3"/><path d="M12 1v3M12 20v3M4.22 4.22l2.12 2.12M17.66 17.66l2.12 2.12M1 12h3M20 12h3M4.22 19.78l2.12-2.12M17.66 6.34l2.12-2.12"/>',
	users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
	calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
	logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/>',
	sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
	cake: '<path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8"/><path d="M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1"/><path d="M2 21h20M7 8v3M12 8v3M17 8v3"/>',
	award: '<circle cx="12" cy="8" r="6"/><path d="M15.48 12.89 17 22l-5-3-5 3 1.52-9.11"/>',
	bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
	search: '<circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>',
	chevron: '<path d="M6 9l6 6 6-6"/>',
	help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
	plane: '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
};

const svg = (name, size = 16) =>
	`<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.grid}</svg>`;

// Every value from the server goes through esc() before it reaches the page
const esc = (v) => frappe.utils.escape_html(v === null || v === undefined ? "" : String(v));
const num = (v) => (v === null || v === undefined ? "—" : esc(v));
const isNil = (v) => v === null || v === undefined;

// ITChamps chart palette: teal, navy, light teal, amber, slate …
const PALETTE = ["#008bb1", "#1b374c", "#33b5d6", "#d97706", "#5b7f95", "#7fd0e3", "#b45309", "#9aa9b5"];

const initials = (name) =>
	(name || "?")
		.split(/\s+/)
		.filter(Boolean)
		.map((p) => p[0])
		.join("")
		.slice(0, 2)
		.toUpperCase();

const itcDash = {
	registry: {},
	months: 6,

	register(cfg) {
		this.registry[cfg.workspace] = cfg;
	},

	// ---------- helpers for module files ----------
	h: {
		svg,
		esc,
		num,
		initials,
		PALETTE,
		money(v, currency) {
			if (isNil(v)) return "—";
			return esc(format_currency(v, currency || frappe.boot.sysdefaults.currency, 0));
		},
		date(v) {
			return v ? esc(frappe.datetime.str_to_user(String(v).slice(0, 10))) : "";
		},
		// KPI card. `list` + `filters` make it open the filtered list on click.
		kpi({ label, icon = "grid", tone = "teal", value, chip, chipTone = "teal", foot, list, filters }) {
			const link = list
				? ` data-list="${esc(list)}" data-filters="${esc(JSON.stringify(filters || {}))}" role="button" tabindex="0"`
				: "";
			return `
				<div class="itc-card itc-kpi"${link}>
					<div class="itc-kpi-top">
						<span class="itc-kpi-label">${esc(label)}</span>
						<span class="itc-kpi-icon itc-tone-${tone}">${svg(icon)}</span>
					</div>
					<div class="itc-kpi-value">${value}${chip ? `<span class="itc-chip itc-tone-${chipTone}">${esc(chip)}</span>` : ""}</div>
					${foot ? `<div class="itc-kpi-foot">${foot}</div>` : ""}
				</div>`;
		},
		// Card with title, subtitle, optional right-side meta and a body
		card(title, sub, body, meta = "") {
			return `
				<div class="itc-card itc-pad">
					<div class="itc-card-head">
						<div><h3 class="itc-card-title">${esc(title)}</h3>${sub ? `<p class="itc-card-sub">${esc(sub)}</p>` : ""}</div>
						${meta}
					</div>
					${body}
				</div>`;
		},
		chartSlot(key) {
			return `<div class="itc-chart" data-chart="${esc(key)}"></div>`;
		},
		empty(text) {
			return `<div class="itc-empty">${svg("grid", 20)}<span>${esc(text)}</span></div>`;
		},
		// Compact list of records: [{doctype, name, title, sub, chip, tone}]. Click opens the form.
		rows(items, emptyText) {
			if (!items || !items.length) return itcDash.h.empty(emptyText || __("Nothing to show yet."));
			return `<div class="itc-rows">${items
				.map(
					(r) => `
				<div class="itc-row-item" data-open="${esc(r.doctype)}" data-name="${esc(r.name)}" role="button" tabindex="0">
					<span class="itc-avatar">${esc(initials(r.title))}</span>
					<span class="itc-row-text"><b>${esc(r.title)}</b><small>${esc(r.sub || "")}</small></span>
					${r.chip ? `<span class="itc-chip itc-tone-${esc(r.tone || "teal")}">${esc(r.chip)}</span>` : ""}
				</div>`
				)
				.join("")}</div>`;
		},
	},

	// Short Indian-style numbers: 1.2K, 4.9 L, 2.3 Cr
	shortNum(v) {
		const n = Number(v) || 0;
		const a = Math.abs(n);
		const fix = (x) => x.toFixed(1).replace(/\.0$/, "");
		if (a >= 1e7) return `${fix(n / 1e7)} Cr`;
		if (a >= 1e5) return `${fix(n / 1e5)} L`;
		if (a >= 1e3) return `${fix(n / 1e3)}K`;
		return String(Math.round(n * 10) / 10);
	},

	symbol(currency) {
		const cur = currency || frappe.boot.sysdefaults.currency;
		return (window.get_currency_symbol && get_currency_symbol(cur)) || "";
	},

	// ---------- charts ----------
	hasData(data) {
		if (!data) return false;
		const sets = data.datasets || (data.values ? [{ values: data.values }] : []);
		return sets.some((ds) => (ds.values || []).some((v) => Number(v) > 0));
	},

	// Donut drawn as SVG + legend, so the total always fits in the middle
	donut(data, opts = {}) {
		const values = (data.values || []).map((v) => Math.max(Number(v) || 0, 0));
		const labels = data.labels || [];
		const colors = opts.colors || PALETTE;
		const total = values.reduce((a, b) => a + b, 0) || 1;
		const sym = opts.money ? this.symbol(data.currency) : "";
		const show = (v) => `${sym}${this.shortNum(v)}`;
		const r = 54;
		const circ = 2 * Math.PI * r;
		let offset = 0;
		const segs = values
			.map((v, i) => {
				const len = (v / total) * circ;
				const seg = `<circle r="${r}" cx="70" cy="70" fill="none" stroke="${colors[i % colors.length]}" stroke-width="20"
					stroke-dasharray="${len} ${circ - len}" stroke-dashoffset="${-offset}" transform="rotate(-90 70 70)">
					<title>${esc(labels[i])}: ${esc(opts.money ? format_currency(v, data.currency, 0) : v)}</title></circle>`;
				offset += len;
				return seg;
			})
			.join("");
		const legend = labels
			.map(
				(l, i) => `
				<div class="itc-donut-item" title="${esc(l)}">
					<i style="background:${colors[i % colors.length]}"></i>
					<span class="itc-donut-label">${esc(l)}</span>
					<b>${esc(show(values[i]))}</b>
					<small>${Math.round((values[i] / total) * 100)}%</small>
				</div>`
			)
			.join("");
		return `
			<div class="itc-donut">
				<div class="itc-donut-ring">
					<svg viewBox="0 0 140 140" width="150" height="150" aria-hidden="true">
						<circle r="${r}" cx="70" cy="70" fill="none" class="itc-donut-track" stroke-width="20"></circle>${segs}
					</svg>
					<div class="itc-donut-center"><b>${esc(show(total))}</b><span>${esc(opts.centerLabel || __("Total"))}</span></div>
				</div>
				<div class="itc-donut-legend">${legend}</div>
			</div>`;
	},

	// Horizontal bars in HTML, so long labels (departments) stay readable
	hbars(data, money) {
		const values = (data.values || []).map((v) => Number(v) || 0);
		const max = Math.max(...values, 1);
		const total = values.reduce((a, b) => a + b, 0) || 1;
		return `<div class="itc-hbars">${(data.labels || [])
			.map((label, i) => {
				const v = values[i] || 0;
				const shown = money ? this.h.money(v, data.currency) : esc(v);
				return `
				<div class="itc-hbar" title="${esc(label)}">
					<span class="itc-hbar-label">${esc(label)}</span>
					<span class="itc-hbar-track"><span style="width:${Math.max(2, (v / max) * 100)}%"></span></span>
					<span class="itc-hbar-value"><b>${shown}</b> <small>${Math.round((v / total) * 100)}%</small></span>
				</div>`;
			})
			.join("")}</div>`;
	},

	draw(root, key, data, opts = {}) {
		const el = root.querySelector(`[data-chart="${key}"]`);
		if (!el) return;
		if (!this.hasData(data)) {
			el.innerHTML = this.h.empty(opts.empty || __("No data yet."));
			return;
		}
		if (opts.type === "hbar") {
			el.innerHTML = this.hbars(data, opts.money);
			return;
		}
		if (opts.type === "donut") {
			el.innerHTML = this.donut(data, opts);
			return;
		}
		// bar / line → frappe-charts
		el.innerHTML = "";
		const cfg = {
			data: { labels: data.labels, datasets: data.datasets || [{ name: opts.name || __("Count"), values: data.values }] },
			type: opts.type || "bar",
			height: opts.height || 260,
			colors: opts.colors || PALETTE,
			axisOptions: { xIsSeries: opts.type === "line", xAxisMode: "tick", yAxisMode: "span", shortenYAxisNumbers: 1 },
		};
		if (opts.type === "line") cfg.lineOptions = { regionFill: 1, dotSize: 5, spline: 1 };
		if (cfg.type === "bar") cfg.barOptions = { stacked: opts.stacked ? 1 : 0, spaceRatio: 0.45 };
		if (opts.money) cfg.tooltipOptions = { formatTooltipY: (v) => format_currency(v, data.currency) };
		try {
			// v16: frappe.ui.chart (returns a handle with destroy); older: frappe.Chart
			const chart = frappe.ui && frappe.ui.chart ? frappe.ui.chart(el, cfg) : new frappe.Chart(el, cfg);
			(root._itcCharts = root._itcCharts || []).push(chart);
		} catch (e) {
			el.innerHTML = this.h.empty(__("Could not draw this chart."));
		}
	},

	// Stop charts listening for resizes before their elements are removed
	// (otherwise frappe-charts throws "removeChild … not a child" later).
	destroyCharts(root) {
		(root && root._itcCharts ? root._itcCharts : []).forEach((c) => {
			try {
				if (c && typeof c.destroy === "function") c.destroy();
			} catch (e) {
				/* already gone */
			}
		});
		if (root) root._itcCharts = [];
	},

	// ---------- shared blocks ----------
	// Read-only list of items awaiting approval. Clicking a row opens the form,
	// where Frappe's own workflow / approver rules apply.
	pendingTable(items, total, list, filters) {
		if (!items || !items.length) {
			return `<div class="itc-empty itc-pad">${svg("check", 20)}<span>${__("All caught up — nothing is waiting for approval.")}</span></div>`;
		}
		const body = items
			.map(
				(it) => `
				<tr data-open="${esc(it.doctype)}" data-name="${esc(it.name)}" role="button" tabindex="0">
					<td><div class="itc-person"><span class="itc-avatar">${esc(initials(it.title))}</span>
						<span><b>${esc(it.title)}</b><small>${esc(it.sub || "")}</small></span></div></td>
					<td class="itc-td-details">${esc(it.details || "")}</td>
					<td class="itc-muted">${this.h.date(it.date)}</td>
					<td class="itc-td-open">${__("Open")} ${svg("arrow", 14)}</td>
				</tr>`
			)
			.join("");
		return `
			<div class="itc-table-wrap"><table class="itc-table">
				<thead><tr><th>${__("Employee")}</th><th>${__("Details")}</th><th>${__("Date")}</th><th></th></tr></thead>
				<tbody>${body}</tbody>
			</table></div>
			<button class="itc-table-foot" data-list="${esc(list)}" data-filters="${esc(JSON.stringify(filters || {}))}">
				${__("View all {0} pending", [esc(total || items.length)])} ${svg("arrow", 14)}
			</button>`;
	},

	// Quick links built from the module's own v16 sidebar (sections → links)
	linksCard(workspace) {
		const sb = (frappe.boot.module_sidebars || {})[workspace];
		const groups = [];
		let current = { label: __("Documents"), items: [] };
		((sb && sb.items) || []).forEach((i) => {
			if (i.type === "Section Break") {
				if (current.items.length) groups.push(current);
				current = { label: i.label, items: [] };
			} else if (i.type === "Link" && i.link_type !== "Workspace" && i.link_to) {
				current.items.push(i);
			}
		});
		if (current.items.length) groups.push(current);
		if (!groups.length) return "";
		const body = groups
			.map(
				(g) => `
				<div class="itc-links-group">
					<span class="itc-links-label">${esc(__(g.label))}</span>
					<div class="itc-links">${g.items
						.map(
							(i) => `<button class="itc-link-chip" data-link-type="${esc(i.link_type)}" data-link-to="${esc(i.link_to)}">
								${svg(i.link_type === "Report" ? "report" : /Settings/.test(i.link_to) ? "settings" : "file", 14)}
								${esc(__(i.label || i.link_to))}</button>`
						)
						.join("")}</div>
				</div>`
			)
			.join("");
		return this.h.card(__("Quick Links"), __("Everything in this module, one click away"), `<div class="itc-links-wrap">${body}</div>`);
	},

	// ---------- mount ----------
	// Returns the workspace page we should draw on, or null.
	currentTarget() {
		const page = frappe.container && frappe.container.page;
		if (!page || !page.offsetParent || page.id !== "page-Workspaces") return null;
		const route = frappe.get_route() || [];
		if (route[0] !== "Workspaces" || !route[1]) return null;
		const cfg = this.registry[route[1]];
		if (!cfg || this.isEditing()) return null;
		const container = page.querySelector(".layout-main-section");
		return container ? { cfg, key: route[1], container } : null;
	},

	isEditing() {
		return !!(frappe.workspace && frappe.workspace.is_read_only === false);
	},

	// Module dashboards only — the /desk home (.itc-home) lives on its own page
	unmountAll() {
		document.querySelectorAll(".itc-mod:not(.itc-home)").forEach((e) => {
			this.destroyCharts(e);
			e.remove();
		});
		document.body.classList.remove("itc-has-dash");
	},

	render() {
		const t = this.currentTarget();
		if (!t) {
			if (document.querySelector(".itc-mod:not(.itc-home)")) this.unmountAll();
			return;
		}
		const { cfg, key, container } = t;
		const existing = container.querySelector(":scope > .itc-mod");
		if (existing && existing.dataset.key === key) return; // already showing
		this.unmountAll();
		document.body.classList.add("itc-has-dash");

		// "New …" buttons only for doctypes the user may create
		const actions = (cfg.actions || [])
			.filter((a) => frappe.model.can_create(a.doctype))
			.map(
				(a) => `<button class="itc-btn ${a.primary ? "itc-btn-primary" : ""}" data-new="${esc(a.doctype)}">
					${svg(a.icon || "plus", 15)}${esc(a.label)}</button>`
			)
			.join("");

		container.insertAdjacentHTML(
			"afterbegin",
			`<div class="itc-mod" data-key="${esc(key)}">
				<section class="itc-card itc-hero">
					<div class="itc-hero-text">
						<h2 class="itc-hero-title">${esc(cfg.title || __(key))}</h2>
						<p class="itc-hero-sub">${esc(cfg.subtitle || "")} · <b>${esc(moment().format("ddd, D MMM YYYY"))}</b></p>
					</div>
					<div class="itc-hero-actions">
						${actions}
						<div class="itc-seg" role="group" aria-label="${__("Period")}">
							<button data-months="6" class="${this.months === 6 ? "active" : ""}">${__("6 months")}</button>
							<button data-months="12" class="${this.months === 12 ? "active" : ""}">${__("12 months")}</button>
						</div>
					</div>
				</section>
				<div class="itc-mod-body"><div class="itc-skeleton"></div></div>
			</div>`
		);
		const root = container.querySelector(":scope > .itc-mod");
		this.bind(root, cfg);
		this.load(root, cfg);
	},

	load(root, cfg) {
		Promise.resolve(frappe.call({ method: cfg.method, args: { months: this.months } }))
			.then((r) => {
				const d = r && r.message;
				if (!d || !document.body.contains(root)) return;
				this.destroyCharts(root); // 6 ↔ 12 months reload
				root.querySelector(".itc-mod-body").innerHTML = cfg.layout(d, this.h, this);
				if (cfg.charts) cfg.charts(root, d, this);
			})
			.catch((e) => {
				console.error("[itchamps_theme] dashboard failed", e);
				const b = root.querySelector(".itc-mod-body");
				if (b) b.innerHTML = this.h.empty(__("Could not load this dashboard."));
			});
	},

	// All clicks only navigate — open a list, a form, a report or a new form.
	bind(root, cfg) {
		const go = (ev) => {
			const q = (sel) => ev.target.closest(sel);
			const m = q("[data-months]");
			if (m) {
				this.months = Number(m.dataset.months) === 12 ? 12 : 6;
				root.querySelectorAll("[data-months]").forEach((b) => b.classList.toggle("active", b === m));
				return this.load(root, cfg);
			}
			if (q("[data-new]")) return frappe.new_doc(q("[data-new]").dataset.new);
			if (q("[data-open]")) {
				const o = q("[data-open]");
				if (o.dataset.name) return frappe.set_route("Form", o.dataset.open, o.dataset.name);
				return;
			}
			if (q("[data-list]")) {
				const l = q("[data-list]");
				let filters = {};
				try {
					filters = JSON.parse(l.dataset.filters || "{}");
				} catch (e) {
					filters = {};
				}
				return frappe.set_route("List", l.dataset.list, filters);
			}
			if (q("[data-link-to]")) {
				const l = q("[data-link-to]");
				const t = l.dataset.linkType,
					to = l.dataset.linkTo;
				if (t === "DocType") return frappe.set_route("List", to);
				if (t === "Report") return frappe.set_route("query-report", to);
				if (t === "Page") return frappe.set_route(to);
				if (t === "Dashboard") return frappe.set_route("dashboard-view", to);
			}
		};
		root.addEventListener("click", go);
		// keyboard: Enter on a focused card / row works like a click
		root.addEventListener("keydown", (ev) => {
			if (ev.key === "Enter" && ev.target.matches("[role=button]")) go(ev);
		});
	},

	safeRender() {
		try {
			this.render();
		} catch (e) {
			console.error("[itchamps_theme] dashboard render failed", e);
		}
		// the /desk HR home (home.js) uses the same watcher
		if (window.itcHome) window.itcHome.safeRender();
	},

	// One debounced check after route changes and DOM changes. No timers
	// running in the background, no patching of browser history.
	init() {
		let timer = null;
		const schedule = () => {
			if (timer) return;
			timer = setTimeout(() => {
				timer = null;
				this.safeRender();
			}, 60);
		};
		if (frappe.router && frappe.router.on) frappe.router.on("change", schedule);
		const main = document.querySelector("#body") || document.body;
		new MutationObserver(schedule).observe(main, { childList: true, subtree: true });
		this.safeRender();
	},
};

window.itcDash = itcDash;

$(document).ready(() => setTimeout(() => itcDash.init(), 200));
