// =====================================================================
// HR home on /desk  (server: itchamps_theme/dashboards/home.py)
// Replaces Frappe's app icons with a full HR desk: sidebar built from the
// same icons v16 shows on /desk (frappe.boot.desktop_icons + user layout), Frappe's own
// /desk bar on top (search, notifications, avatar menu — unchanged), greeting, KPI cards, charts, approval overview, pending queue,
// holidays, celebrations and the latest notice.
// Frappe's icon grid comes back in its own icon Edit mode.
// Read-only: every click only opens a list, form, module or new form.
// =====================================================================

const ITC_LOGO = "/files/ITChamps_logo.png";

// sidebar badge = pending requests of these doctypes
const ITC_BADGES = {
	Leaves: ["Leave Application"],
	Expenses: ["Expense Claim"],
	"Shift & Attendance": ["Attendance Request", "Shift Request"],
};

const itcHome = {
	method: "itchamps_theme.dashboards.home.get_dashboard",
	mix: "workforce",
	data: null,

	// /desk only. Uses the URL: the route can lag behind the DOM on this page.
	wrapper() {
		if (!/^\/(desk|app)\/?$/.test(location.pathname)) return null;
		return document.querySelector("#page-desktop .desktop-wrapper");
	},

	greeting() {
		const hr = new Date().getHours();
		return hr < 12 ? __("Good Morning") : hr < 17 ? __("Good Afternoon") : __("Good Evening");
	},

	role() {
		const r = frappe.user_roles || [];
		if (r.includes("HR Manager")) return __("HR Manager");
		if (r.includes("HR User")) return __("HR User");
		if (r.includes("System Manager")) return __("System Manager");
		return __("Employee");
	},

	// ---------------- sidebar ----------------
	// Built from the same icons v16 draws on /desk (frappe.boot.desktop_icons,
	// arranged with the user's saved layout): hidden and not-permitted icons
	// are left out, folders and apps keep their children, order is v16's
	// (idx, then label). Nothing is hard-coded.
	desktopTree() {
		const byOrder = (a, b) => (a.idx === b.idx ? String(a.label).localeCompare(String(b.label)) : (a.idx || 0) - (b.idx || 0));
		const dp = frappe.pages && frappe.pages.desktop && frappe.pages.desktop.desktop_page;
		let top = dp && Array.isArray(dp.apps_icons) ? dp.apps_icons.map((i) => ({ ...i, child_icons: [...(i.child_icons || [])] })) : null;
		if (!top) {
			// same steps as v16's DesktopPage.prepare(), on copies
			const src = (frappe.desktop_icons || frappe.boot.desktop_icons || []).filter((i) => !i.not_permitted && i.hidden != 1);
			const map = {};
			const icons = src.map((i) => (map[i.label] = { ...i, child_icons: [] }));
			top = [];
			icons.forEach((i) => (i.parent_icon && map[i.parent_icon] ? map[i.parent_icon].child_icons.push(i) : top.push(i)));
		}
		return top
			.map((i) => ({ ...i, child_icons: (i.child_icons || []).filter((c) => c.hidden != 1 && !c.not_permitted).sort(byOrder) }))
			.filter((i) => !(i.icon_type === "Folder" && !i.child_icons.length)) // v16 skips empty folders
			.sort(byOrder);
	},

	// Where an icon opens — same rules as v16's desktop get_route()
	iconRoute(icon) {
		if (!icon) return null;
		if (icon.link_type === "External" && icon.link) {
			return /^https?:/.test(icon.link) ? icon.link : window.location.origin + icon.link;
		}
		if (icon.link_type === "Workspace Sidebar") {
			const sidebar = frappe.utils.sidebar_for_module && frappe.utils.sidebar_for_module(icon.module || icon.label);
			if (!sidebar) return null;
			let route = null;
			if (icon.link_to && frappe.workspaces && frappe.workspaces[frappe.router.slug(icon.link_to)]) {
				route = frappe.ui.sidebar_item.get_route({ type: "Link", link_type: "Workspace", link_to: icon.link_to }, false, sidebar.name);
			}
			return route || (frappe.app.sidebar && frappe.app.sidebar.module_landing_route(sidebar.name)) || null;
		}
		return null;
	},

	iconHtml(icon) {
		const h = itcDash.h;
		if (icon.icon) return frappe.utils.icon(icon.icon, "md");
		const img = icon.logo_url || icon.icon_image;
		if (img) return `<img src="${h.esc(img)}" alt="" class="itc-side-img">`;
		return frappe.utils.icon(icon.icon_type === "Folder" ? "folder-normal" : "app", "md");
	},

	sideItem(icon) {
		const h = itcDash.h;
		const route = this.iconRoute(icon);
		const external = route && /^https?:/.test(route) && !route.startsWith(window.location.origin);
		const inner = `
			<span class="itc-side-icon">${this.iconHtml(icon)}</span>
			<span class="itc-side-label">${h.esc(__(icon.label))}</span>
			<span class="itc-side-badge" data-badge="${h.esc(icon.label)}"></span>`;
		return route
			? `<a class="itc-side-item" href="${h.esc(route)}"${external ? ' target="_blank" rel="noopener"' : ""}>${inner}</a>`
			: `<button class="itc-side-item" data-no-route="${h.esc(icon.label)}">${inner}</button>`;
	},

	sidebar() {
		const h = itcDash.h;
		const ver = ((frappe.boot.versions && frappe.boot.versions.frappe) || "").split(".")[0];
		// v16 desktop order: apps/folders with children become groups, other icons are links
		const groups = this.desktopTree()
			.map((icon) => {
				if (!icon.child_icons.length) return this.sideItem(icon);
				const open = icon.app === "hrms";
				return `
					<div class="itc-side-group ${open ? "open" : ""}">
						<button class="itc-side-group-head" data-toggle-group>
							<span class="itc-side-group-title"><span class="itc-side-icon">${this.iconHtml(icon)}</span>${h.esc(__(icon.label))}</span>
							<span class="itc-side-chevron">${h.svg("chevron", 14)}</span>
						</button>
						<div class="itc-side-items">${icon.child_icons.map((c) => this.sideItem(c)).join("")}</div>
					</div>`;
			})
			.join("");
		const fullName = frappe.session.user_fullname || frappe.session.user;
		return `
			<aside class="itc-side">
				<div class="itc-side-brand">
					<span class="itc-side-logo"><img src="${ITC_LOGO}" alt="ITChamps"></span>
					<span class="itc-side-brand-sub">${__("HR & ERP Desk")} ${ver ? `<span class="itc-side-ver">v${h.esc(ver)}</span>` : ""}</span>
				</div>
				<div class="itc-side-scroll">
					<div class="itc-side-section">${__("My Work")}</div>
					<button class="itc-side-item active" data-home>
						<span class="itc-side-icon">${h.svg("grid", 16)}</span>
						<span class="itc-side-label">${__("Dashboard")}</span>
					</button>
					${groups}
				</div>
				<div class="itc-side-user">
					<button class="itc-side-user-main" data-my-settings title="${__("My Settings")}">
						<span class="itc-side-avatar">${h.esc(h.initials(fullName))}<i></i></span>
						<span class="itc-side-user-text">
							<span class="itc-side-user-name">${h.esc(fullName)}</span>
							<span class="itc-side-user-role">${h.esc(this.role())}</span>
						</span>
					</button>
					<button class="itc-side-logout" data-logout title="${__("Logout")}">${h.svg("logout", 16)}</button>
				</div>
			</aside>`;
	},

	// ---------------- main ----------------
	hero() {
		const h = itcDash.h;
		const name = (frappe.boot.user && frappe.boot.user.first_name) || frappe.session.user_fullname || "";
		const actions = [
			{ doctype: "Employee", label: __("Add Employee"), icon: "plus", primary: true },
			{ doctype: "Leave Application", label: __("Leave Application"), icon: "calendar" },
			{ doctype: "Attendance", label: __("Mark Attendance"), icon: "check" },
			{ doctype: "Expense Claim", label: __("Expense Claim"), icon: "file" },
		]
			.filter((a) => frappe.model.can_create(a.doctype))
			.map((a) => `<button class="itc-btn ${a.primary ? "itc-btn-dark" : ""}" data-new="${h.esc(a.doctype)}">${h.svg(a.icon, 15)}${h.esc(a.label)}</button>`)
			.join("");
		return `
			<section class="itc-card itc-hero itc-hero-home">
				<div class="itc-hero-text">
					<h2 class="itc-hero-title">${h.esc(this.greeting())}, ${h.esc(name)}! <span class="itc-pill">${h.esc(this.role())}</span></h2>
					<p class="itc-hero-sub">${__("Here is what's happening across ITChamps today")} • <b>${h.esc(moment().format("ddd, MMM D, YYYY"))}</b></p>
				</div>
				<div class="itc-hero-actions">
					${actions}
					<div class="itc-seg" role="group" aria-label="${__("Period")}">
						<button data-months="6" class="${itcDash.months === 6 ? "active" : ""}">${__("6 months")}</button>
						<button data-months="12" class="${itcDash.months === 12 ? "active" : ""}">${__("12 months")}</button>
					</div>
				</div>
			</section>`;
	},

	// KPI card with three sub-figures (iisc layout)
	kpi({ label, icon, tone, value, chip, chipTone, subs, foot, list, filters }) {
		const h = itcDash.h;
		const link = list ? ` data-list="${h.esc(list)}" data-filters="${h.esc(JSON.stringify(filters || {}))}" role="button" tabindex="0"` : "";
		const subsHtml = subs
			? `<div class="itc-kpi-subs">${subs.map((s) => `<div><b class="${s.tone ? `itc-x-${s.tone}` : ""}">${h.num(s.value)}</b><span>${h.esc(s.label)}</span></div>`).join("")}</div>`
			: "";
		return `
			<div class="itc-card itc-kpi itc-kpi-home"${link}>
				<div class="itc-kpi-top">
					<span class="itc-kpi-label">${h.esc(label)}</span>
					<span class="itc-kpi-icon itc-tone-${tone}">${h.svg(icon, 16)}</span>
				</div>
				<div class="itc-kpi-value">${h.num(value)}${chip ? `<span class="itc-chip itc-tone-${chipTone}">${h.esc(chip)}</span>` : ""}</div>
				${subsHtml}${foot || ""}
			</div>`;
	},

	body(d) {
		const h = itcDash.h;
		const m = itcDash;
		const k = d.kpis || {};
		const hol = d.holidays || {};
		const next = (hol.next || [])[0];
		const by = d.pending_by || {};
		const topPending = Object.keys(by).sort((a, b) => by[b] - by[a])[0] || "Leave Application";
		const period = `<span class="itc-card-meta">${h.esc(__("Last {0} months", [m.months]))}</span>`;

		const kpis = [
			this.kpi({ label: __("Employees"), icon: "users", tone: "teal", value: k.employees, list: "Employee", filters: { status: "Active" },
				chip: k.joined_month ? __("+{0} this month", [k.joined_month]) : null, chipTone: "teal",
				subs: [{ value: k.joined_month, label: __("Joined") }, { value: k.relieving, label: __("Relieving") }, { value: k.left_month, label: __("Left") }] }),
			this.kpi({ label: __("Leave Apps"), icon: "calendar", tone: "amber", value: k.leaves, list: "Leave Application", chip: __("This Year"), chipTone: "amber",
				subs: [{ value: k.leaves_open, label: __("Pending"), tone: "amber" }, { value: k.leaves_approved, label: __("Approved"), tone: "teal" }, { value: k.leaves_rejected, label: __("Rejected"), tone: "red" }] }),
			this.kpi({ label: __("Attendance"), icon: "check", tone: "teal", value: k.present, list: "Attendance", filters: { attendance_date: d.today },
				chip: k.present_pct === null || k.present_pct === undefined ? __("Today") : __("{0}% Today", [k.present_pct]), chipTone: "teal",
				subs: [{ value: k.present, label: __("Present"), tone: "teal" }, { value: k.att_on_leave, label: __("On Leave"), tone: "navy" }, { value: k.absent, label: __("Absent"), tone: "red" }] }),
			this.kpi({ label: __("Salary Slips"), icon: "file", tone: "navy", value: k.slips, list: "Salary Slip", chip: d.month_label, chipTone: "navy",
				subs: [{ value: k.slips_draft, label: __("Draft") }, { value: k.slips_submitted, label: __("Submitted"), tone: "teal" }, { value: k.slips_cancelled, label: __("Cancelled") }] }),
			this.kpi({ label: __("Holidays"), icon: "sun", tone: "amber", value: k.holidays_upcoming, list: "Holiday List",
				chip: k.holidays_month ? __("This month {0}", [k.holidays_month]) : null, chipTone: "amber",
				foot: next
					? `<div class="itc-kpi-foot"><span>${h.esc(next.name)}</span><span class="itc-chip itc-tone-navy">${h.esc(moment(next.date).format("MMM D"))}</span></div>`
					: `<div class="itc-kpi-foot"><span>${hol.holiday_list ? __("No upcoming holidays") : __("No default holiday list")}</span></div>` }),
		].join("");

		const tones = ["navy", "teal", "amber", "slate"];
		const overview = (d.overview || []).length
			? d.overview
					.map((r, i) => {
						const pct = r.total ? Math.round((r.approved / r.total) * 100) : 0;
						return `
						<div class="itc-ov-row" data-list="${h.esc(r.doctype)}" role="button" tabindex="0">
							<div class="itc-ov-top"><b>${h.esc(r.label)}</b><span><b>${h.esc(r.total)}</b> ${__("Total")}</span></div>
							<div class="itc-ov-bar"><span class="itc-bg-${tones[i % 4]}" style="width:${pct}%"></span></div>
							<div class="itc-ov-foot"><span>${h.esc(r.approved)} ${__("Approved")}</span><b class="itc-x-${tones[i % 4]}">${pct}% ${__("Approval Rate")}</b></div>
						</div>`;
					})
					.join("")
			: h.empty(__("No requests yet."));

		const holidays = (hol.next || []).length
			? hol.next
					.map((x) => {
						const mo = moment(x.date);
						const chip = x.days_left <= 7
							? `<span class="itc-chip itc-tone-teal">${x.days_left === 0 ? __("Today") : __("{0} Days Left", [x.days_left])}</span>`
							: `<span class="itc-chip itc-tone-gray">${__("Upcoming")}</span>`;
						return `
						<div class="itc-hol">
							<span class="itc-hol-date"><small>${h.esc(mo.format("MMM").toUpperCase())}</small><b>${h.esc(mo.format("DD"))}</b></span>
							<span class="itc-row-text"><b>${h.esc(x.name)}</b><small>${h.esc(mo.format("dddd"))}</small></span>
							${chip}
						</div>`;
					})
					.join("")
			: h.empty(hol.holiday_list ? __("No upcoming holidays.") : __("Set a Default Holiday List on the company to see holidays here."));

		const n = d.notice;
		return `
			<section class="itc-kpis itc-kpis-5">${kpis}</section>

			<section class="itc-grid itc-grid-2-1">
				${h.card(__("Requests Over Time"), __("Leave, expense and attendance requests raised each month"), h.chartSlot("requests"), period)}
				${h.card(__("Approval Overview"), __("Approved vs total, by request type"), `<div class="itc-overview">${overview}</div>`)}
			</section>

			<section class="itc-grid itc-grid-2-1">
				${h.card(__("Headcount by Department"), __("Active employees in each department"), h.chartSlot("departments"))}
				${h.card(__("Workforce Mix"), __("Active employees by employment type or gender"), h.chartSlot("workforce"),
					`<div class="itc-seg itc-seg-sm" data-mix-wrap>
						<button class="${this.mix === "workforce" ? "active" : ""}" data-mix="workforce">${__("Type")}</button>
						<button class="${this.mix === "gender" ? "active" : ""}" data-mix="gender">${__("Gender")}</button>
					</div>`)}
			</section>

			<section class="itc-grid itc-grid-2-1">
				${h.card(__("Attendance — Last 14 Days"), __("Daily present, on-leave and absent records"), h.chartSlot("attendance"))}
				${h.card(__("Leave Days by Type"), __("Approved leave days this year"), h.chartSlot("leave_types"))}
			</section>

			<section class="itc-grid itc-grid-2-1">
				${h.card(__("Payroll Cost"), __("Gross and net pay from submitted salary slips"), h.chartSlot("payroll"),
					d.charts && d.charts.payroll && d.charts.payroll.total_gross ? `<span class="itc-card-meta">${__("Total")} ${h.money(d.charts.payroll.total_gross, d.currency)}</span>` : "")}
				${h.card(__("Joiners vs Relieved"), __("Staff movement each month"), h.chartSlot("movement"), period)}
			</section>

			<section class="itc-grid itc-grid-2-1">
				<div class="itc-card">
					<div class="itc-card-head itc-pad-x">
						<div><h3 class="itc-card-title">${__("Pending Approval Queue")}</h3>
						<p class="itc-card-sub">${__("Open a request to approve or reject it in its form")}</p></div>
						<span class="itc-pill">${h.esc(__("{0} Requests Awaiting", [d.pending_total || 0]))}</span>
					</div>
					${m.pendingTable(d.pending, d.pending_total, topPending, {})}
				</div>
				<div class="itc-stack">
					${h.card(__("Upcoming Holidays"), hol.holiday_list || "", `<div class="itc-hols">${holidays}</div>`,
						hol.holiday_list ? `<button class="itc-link" data-open="Holiday List" data-name="${h.esc(hol.holiday_list)}">${__("View Calendar")}</button>` : "")}
					${h.card(__("Celebrations"), __("Birthdays and work anniversaries"), h.rows(d.celebrations, __("Nothing in the next 30 days.")), `<span class="itc-card-meta">${__("Next 30 days")}</span>`)}
					<div class="itc-card itc-pad itc-notice">
						<span class="itc-notice-label">${__("HR Notice")}</span>
						<h4>${n ? h.esc(n.title) : __("No notices yet")}</h4>
						<p>${n ? h.esc(n.text) : __("Public Notes appear here for everyone.")}</p>
						${n ? `<button class="itc-notice-btn" data-open="Note" data-name="${h.esc(n.name)}">${__("Read Notice")}</button>` : ""}
					</div>
				</div>
			</section>`;
	},

	charts(root, d) {
		const m = itcDash;
		const c = d.charts || {};
		const NAVY_TEAL = ["#1b374c", "#008bb1", "#d97706", "#33b5d6", "#5b7f95", "#7fd0e3", "#b45309", "#9aa9b5"];
		m.draw(root, "requests", c.requests, { type: "line", colors: ["#1b374c", "#d97706", "#008bb1"], empty: __("No requests raised in this period yet.") });
		m.draw(root, "departments", c.departments, { type: "hbar", empty: __("Add employees with a department to see headcount here.") });
		this.drawMix(root);
		m.draw(root, "attendance", c.attendance, { type: "bar", stacked: true, colors: ["#008bb1", "#1b374c", "#d97706"], empty: __("No attendance marked in the last 14 days.") });
		m.draw(root, "leave_types", c.leave_types, { type: "donut", colors: NAVY_TEAL, centerLabel: __("Total"), empty: __("No approved leave this year yet.") });
		m.draw(root, "payroll", c.payroll, { type: "bar", colors: ["#1b374c", "#008bb1"], money: true, empty: __("No submitted salary slips in this period yet.") });
		m.draw(root, "movement", c.movement, { type: "bar", colors: ["#008bb1", "#d97706"], empty: __("No joiners or relieved staff in this period.") });
	},

	drawMix(root) {
		const c = (this.data && this.data.charts) || {};
		itcDash.draw(root, "workforce", c[this.mix], {
			type: "donut",
			colors: ["#1b374c", "#008bb1", "#d97706", "#33b5d6", "#5b7f95", "#9aa9b5"],
			centerLabel: __("Total"),
			empty: __("Add active employees to see the mix."),
		});
	},

	badges(root, d) {
		const by = d.pending_by || {};
		root.querySelectorAll("[data-badge]").forEach((b) => {
			const dts = ITC_BADGES[b.dataset.badge];
			const n = dts ? dts.reduce((s, dt) => s + (by[dt] || 0), 0) : 0;
			const alert = b.dataset.badge === "Expenses" && n > 0;
			b.textContent = n ? (alert ? __("{0} Pending", [n]) : n) : "";
			b.classList.toggle("is-alert", alert);
		});
	},

	load(root) {
		Promise.resolve(frappe.call({ method: this.method, args: { months: itcDash.months } }))
			.then((r) => {
				const d = r && r.message;
				if (!d || !document.body.contains(root)) return;
				this.data = d;
				itcDash.destroyCharts(root);
				root.querySelector(".itc-mod-body").innerHTML = this.body(d);
				this.charts(root, d);
				this.badges(root, d);
			})
			.catch((e) => {
				console.error("[itchamps_theme] home failed", e);
				const b = root.querySelector(".itc-mod-body");
				if (b) b.innerHTML = itcDash.h.empty(__("Could not load the HR home."));
			});
	},

	bind(root, wrapper) {
		root.addEventListener("click", (ev) => {
			const q = (sel) => ev.target.closest(sel);
			const stop = () => ev.stopImmediatePropagation(); // handled here, not by the shared engine
			if (q("[data-months]")) {
				stop();
				const b = q("[data-months]");
				itcDash.months = Number(b.dataset.months) === 12 ? 12 : 6;
				root.querySelectorAll("[data-months]").forEach((x) => x.classList.toggle("active", x === b));
				return this.load(root);
			}
			if (q("[data-mix]")) {
				stop();
				const b = q("[data-mix]");
				this.mix = b.dataset.mix === "gender" ? "gender" : "workforce";
				b.parentElement.querySelectorAll("button").forEach((x) => x.classList.toggle("active", x === b));
				return this.drawMix(root);
			}
			if (q("[data-no-route]")) {
				stop();
				return frappe.msgprint(__("{0} has no page to open.", [frappe.utils.escape_html(__(q("[data-no-route]").dataset.noRoute))]));
			}
			if (q("[data-toggle-group]")) {
				stop();
				return q("[data-toggle-group]").parentElement.classList.toggle("open");
			}
			if (q("[data-home]")) return stop();
			if (q("[data-my-settings]")) {
				stop();
				return frappe.set_route("Form", "User", frappe.session.user);
			}
			if (q("[data-logout]")) {
				stop();
				return frappe.app.logout();
			}
		});
		// lists, forms and new docs go through the shared engine
		itcDash.bind(root, {});
	},

	render() {
		const wrapper = this.wrapper();
		if (!wrapper || wrapper.querySelector(":scope > .itc-home")) return;
		wrapper.insertAdjacentHTML(
			"afterbegin",
			`<div class="itc-mod itc-home itc-app" data-key="__home__">
				${this.sidebar()}
				<div class="itc-content">
					<main class="itc-main">
						${this.hero()}
						<div class="itc-mod-body"><div class="itc-skeleton"></div></div>
					</main>
				</div>
			</div>`
		);
		const root = wrapper.querySelector(":scope > .itc-home");
		this.bind(root, wrapper);
		this.load(root);
	},

	safeRender() {
		try {
			this.render();
		} catch (e) {
			console.error("[itchamps_theme] home render failed", e);
		}
	},
};

window.itcHome = itcHome;
