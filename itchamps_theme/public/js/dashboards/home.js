// =====================================================================
// HR home on /desk  (server: itchamps_theme/dashboards/home.py)
// Shown in place of Frappe's app-icon grid. Frappe's own top bar on /desk
// (title, search, avatar) stays. An "Apps" card opens Frappe's own app
// folders, so every app is still one click away. Read-only.
// =====================================================================

const itcHome = {
	method: "itchamps_theme.dashboards.home.get_dashboard",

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

	// App tiles read from Frappe's own icons on this page
	apps(wrapper) {
		return [...wrapper.querySelectorAll(".desktop-container .desktop-icon")]
			.map((el, i) => {
				const title = (el.querySelector(".icon-title") || {}).textContent || "";
				const img = el.querySelector("img, svg");
				return { i, title: title.trim(), icon: img ? img.outerHTML : "" };
			})
			.filter((a) => a.title);
	},

	layout(wrapper) {
		const h = itcDash.h;
		const name = (frappe.boot.user && frappe.boot.user.first_name) || frappe.session.user_fullname || "";
		const actions = [
			{ doctype: "Employee", label: __("Add Employee"), icon: "plus", primary: true },
			{ doctype: "Leave Application", label: __("Leave Application"), icon: "calendar" },
			{ doctype: "Attendance", label: __("Mark Attendance"), icon: "check" },
			{ doctype: "Expense Claim", label: __("Expense Claim"), icon: "file" },
		]
			.filter((a) => frappe.model.can_create(a.doctype))
			.map(
				(a) => `<button class="itc-btn ${a.primary ? "itc-btn-primary" : ""}" data-new="${h.esc(a.doctype)}">${h.svg(a.icon, 15)}${h.esc(a.label)}</button>`
			)
			.join("");
		const apps = this.apps(wrapper)
			.map(
				(a) => `<button class="itc-app-tile" data-app-index="${a.i}" title="${h.esc(a.title)}">
					<span class="itc-app-icon">${a.icon}</span><span class="itc-app-name">${h.esc(a.title)}</span></button>`
			)
			.join("");

		return `
			<div class="itc-mod itc-home" data-key="__home__">
				<section class="itc-card itc-hero">
					<div class="itc-hero-text">
						<h2 class="itc-hero-title">${h.esc(this.greeting())}, ${h.esc(name)}! <span class="itc-chip itc-tone-teal">${h.esc(this.role())}</span></h2>
						<p class="itc-hero-sub">${__("Here is what's happening across ITChamps today")} · <b>${h.esc(moment().format("ddd, D MMM YYYY"))}</b></p>
					</div>
					<div class="itc-hero-actions">
						${actions}
						<div class="itc-seg" role="group" aria-label="${__("Period")}">
							<button data-months="6" class="${itcDash.months === 6 ? "active" : ""}">${__("6 months")}</button>
							<button data-months="12" class="${itcDash.months === 12 ? "active" : ""}">${__("12 months")}</button>
						</div>
					</div>
				</section>
				${apps ? `<section class="itc-card itc-pad itc-apps"><div class="itc-card-head"><div><h3 class="itc-card-title">${__("Apps")}</h3><p class="itc-card-sub">${__("Open any app")}</p></div></div><div class="itc-app-grid">${apps}</div></section>` : ""}
				<div class="itc-mod-body"><div class="itc-skeleton"></div></div>
			</div>`;
	},

	body(d, h, m) {
		const k = d.kpis || {};
		const pct = k.present_pct === null || k.present_pct === undefined ? null : `${k.present_pct}%`;
		const by = d.pending_by || {};
		const topPending = Object.keys(by).sort((a, b) => by[b] - by[a])[0] || "Leave Application";
		const holidays = d.holidays || {};
		const holidayRows = (holidays.next || []).map((x) => ({
			doctype: "Holiday List",
			name: holidays.holiday_list,
			title: x.name,
			sub: moment(x.date).format("dddd, D MMM"),
			chip: x.days_left === 0 ? __("Today") : __("{0} days", [x.days_left]),
			tone: x.days_left <= 7 ? "amber" : "teal",
		}));
		const notice = d.notice;

		return `
			<section class="itc-kpis itc-kpis-5">
				${h.kpi({ label: __("Employees"), icon: "users", value: h.num(k.employees), list: "Employee", filters: { status: "Active" },
					chip: k.joined_month ? __("+{0} this month", [k.joined_month]) : null,
					foot: `<span>${__("Joined this month")}</span><b>${h.num(k.joined_month)}</b>` })}
				${h.kpi({ label: __("Present Today"), icon: "check", tone: "navy", value: h.num(k.present), chip: pct, list: "Attendance", filters: { attendance_date: d.today },
					foot: `<span>${__("Absent")}</span><b>${h.num(k.absent)}</b>` })}
				${h.kpi({ label: __("On Leave Today"), icon: "calendar", tone: "amber", value: h.num(k.on_leave_today), list: "Leave Application", filters: { status: "Approved" },
					foot: `<span>${__("Applications this year")}</span><b>${h.num(k.leaves)}</b>` })}
				${h.kpi({ label: __("Awaiting Approval"), icon: "inbox", tone: "amber", value: h.num(k.pending), list: topPending,
					chip: k.pending ? __("Action needed") : k.pending === 0 ? __("All clear") : null, chipTone: k.pending ? "amber" : "green",
					foot: `<span>${__("Leave, expense, attendance, shift")}</span><b></b>` })}
				${h.kpi({ label: __("Upcoming Holidays"), icon: "sun", value: h.num(k.holidays_upcoming), list: "Holiday List",
					foot: `<span>${holidays.next && holidays.next[0] ? h.esc(holidays.next[0].name) : __("None scheduled")}</span><b>${holidays.next && holidays.next[0] ? h.esc(moment(holidays.next[0].date).format("D MMM")) : ""}</b>` })}
			</section>

			<section class="itc-grid itc-grid-2-1">
				${h.card(__("Requests Over Time"), __("Leave, expense and attendance requests each month"), h.chartSlot("requests"),
					`<span class="itc-card-meta">${h.esc(__("Last {0} months", [m.months]))}</span>`)}
				${h.card(__("Workforce Mix"), __("Active employees by employment type"), h.chartSlot("workforce"))}
			</section>

			<section class="itc-grid itc-grid-2-1">
				${h.card(__("Headcount by Department"), __("Active employees"), h.chartSlot("departments"))}
				${h.card(__("Leave Days by Type"), __("Approved this year"), h.chartSlot("leave_types"))}
			</section>

			<section class="itc-grid itc-grid-2">
				${h.card(__("Attendance — Last 14 Days"), __("Present, on leave and absent each day"), h.chartSlot("attendance"))}
				${h.card(__("Joined vs Relieved"), __("Staff movement each month"), h.chartSlot("movement"))}
			</section>

			<section class="itc-grid itc-grid-2-1">
				<div class="itc-card">
					<div class="itc-card-head itc-pad-x">
						<div><h3 class="itc-card-title">${__("Pending Approvals")}</h3>
						<p class="itc-card-sub">${__("Open a request to approve or reject it")}</p></div>
						<span class="itc-chip itc-tone-amber">${h.esc(__("{0} waiting", [d.pending_total || 0]))}</span>
					</div>
					${m.pendingTable(d.pending, d.pending_total, topPending, {})}
				</div>
				<div class="itc-stack">
					${h.card(__("Upcoming Holidays"), holidays.holiday_list ? h.esc(holidays.holiday_list) : __("Set a default holiday list on the company"), h.rows(holidayRows, __("No upcoming holidays.")))}
					${h.card(__("Celebrations"), __("Birthdays and work anniversaries, next 30 days"), h.rows(d.celebrations, __("Nothing in the next 30 days.")))}
				</div>
			</section>

			<section class="itc-grid itc-grid-2-1">
				${h.card(__("Payroll Cost"), __("Gross and net pay from submitted salary slips"), h.chartSlot("payroll"),
					d.charts && d.charts.payroll && d.charts.payroll.total_gross
						? `<span class="itc-card-meta">${__("Total")} ${h.money(d.charts.payroll.total_gross, d.currency)}</span>`
						: "")}
				<div class="itc-card itc-pad itc-notice">
					<span class="itc-notice-label">${__("Latest Notice")}</span>
					<h4>${notice ? h.esc(notice.title) : __("No notices yet")}</h4>
					<p>${notice ? h.esc(notice.text) : __("Public Notes appear here for everyone.")}</p>
					${notice ? `<button class="itc-btn" data-open="Note" data-name="${h.esc(notice.name)}">${__("Read Notice")} ${h.svg("arrow", 14)}</button>` : ""}
				</div>
			</section>`;
	},

	charts(root, d, m) {
		const c = d.charts || {};
		m.draw(root, "requests", c.requests, { type: "line", colors: ["#008bb1", "#1b374c", "#d97706"], empty: __("No requests in this period yet.") });
		m.draw(root, "workforce", c.workforce, { type: "donut", centerLabel: __("Employees"), empty: __("No active employees yet.") });
		m.draw(root, "departments", c.departments, { type: "hbar", empty: __("Add employees with a department to see headcount.") });
		m.draw(root, "leave_types", c.leave_types, { type: "donut", centerLabel: __("Days"), empty: __("No approved leave this year yet.") });
		m.draw(root, "attendance", c.attendance, { type: "bar", stacked: true, colors: ["#008bb1", "#1b374c", "#d97706"], empty: __("No attendance marked in the last 14 days.") });
		m.draw(root, "movement", c.movement, { type: "bar", colors: ["#008bb1", "#d97706"], empty: __("No joiners or relieved staff in this period.") });
		m.draw(root, "payroll", c.payroll, { type: "bar", colors: ["#1b374c", "#008bb1"], money: true, empty: __("No submitted salary slips in this period.") });
	},

	load(root) {
		Promise.resolve(frappe.call({ method: this.method, args: { months: itcDash.months } }))
			.then((r) => {
				const d = r && r.message;
				if (!d || !document.body.contains(root)) return;
				itcDash.destroyCharts(root);
				root.querySelector(".itc-mod-body").innerHTML = this.body(d, itcDash.h, itcDash);
				this.charts(root, d, itcDash);
			})
			.catch((e) => {
				console.error("[itchamps_theme] home failed", e);
				const b = root.querySelector(".itc-mod-body");
				if (b) b.innerHTML = itcDash.h.empty(__("Could not load the HR home."));
			});
	},

	bind(root, wrapper) {
		root.addEventListener("click", (ev) => {
			const m = ev.target.closest("[data-months]");
			if (m) {
				ev.stopImmediatePropagation(); // handled here, not by the shared engine
				itcDash.months = Number(m.dataset.months) === 12 ? 12 : 6;
				root.querySelectorAll("[data-months]").forEach((b) => b.classList.toggle("active", b === m));
				return this.load(root);
			}
			// Apps card → click Frappe's own icon, which opens its app folder
			const app = ev.target.closest("[data-app-index]");
			if (app) {
				ev.stopImmediatePropagation();
				const icon = wrapper.querySelectorAll(".desktop-container .desktop-icon")[Number(app.dataset.appIndex)];
				if (icon) icon.click();
			}
		});
		// the shared engine handles lists, forms, new docs
		itcDash.bind(root, {});
	},

	render() {
		const wrapper = this.wrapper();
		if (!wrapper) return;
		if (wrapper.querySelector(":scope > .itc-home")) return; // already showing
		const nav = wrapper.querySelector(":scope > .desktop-navbar");
		const html = this.layout(wrapper);
		if (nav) nav.insertAdjacentHTML("afterend", html);
		else wrapper.insertAdjacentHTML("afterbegin", html);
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
