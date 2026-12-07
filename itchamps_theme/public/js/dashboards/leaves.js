// =====================================================================
// Leaves module dashboard  (server: itchamps_theme/dashboards/leaves.py)
// Read-only: applications, who is away, allocation vs usage, pending list.
// =====================================================================

itcDash.register({
	workspace: "Leaves",
	method: "itchamps_theme.dashboards.leaves.get_dashboard",
	title: __("Leave Management"),
	subtitle: __("Applications, balances and who is away"),
	actions: [
		{ doctype: "Leave Application", label: __("New Leave Application"), icon: "plus", primary: true },
		{ doctype: "Leave Allocation", label: __("Leave Allocation"), icon: "calendar" },
	],

	layout(d, h, m) {
		const k = d.kpis || {};
		const LA = "Leave Application";
		const pendingFilters = { status: "Open", docstatus: 0 };
		const pct = (v) => (v === null || v === undefined ? "—" : `${h.esc(v)}%`);
		return `
			<section class="itc-kpis">
				${h.kpi({ label: __("Applications This Year"), icon: "file", value: h.num(k.total), list: LA,
					foot: `<span>${__("Approved")} <b>${h.num(k.approved)}</b></span><span>${__("Rejected")} <b>${h.num(k.rejected)}</b></span>` })}
				${h.kpi({ label: __("On Leave Today"), icon: "users", tone: "navy", value: h.num(k.on_leave_today), list: LA, filters: { status: "Approved" },
					foot: `<span>${__("Starting in next 7 days")}</span><b>${h.num(k.upcoming_week)}</b>` })}
				${h.kpi({ label: __("Awaiting Approval"), icon: "clock", tone: "amber", value: h.num(k.pending), list: LA, filters: pendingFilters,
					chip: k.pending ? __("Action needed") : k.pending === 0 ? __("All clear") : null, chipTone: k.pending ? "amber" : "green",
					foot: `<span>${__("Open applications")}</span><b>${h.num(k.pending)}</b>` })}
				${h.kpi({ label: __("Days Used"), icon: "calendar", value: h.num(k.days_taken), list: "Leave Allocation",
					foot: `<span>${__("of {0} allocated", [h.num(k.days_allocated)])}</span><b>${pct(k.utilisation)}</b>` })}
			</section>

			<section class="itc-grid itc-grid-2-1">
				${h.card(__("Applications by Month"), __("Approved, open and rejected"), h.chartSlot("monthly"),
					`<span class="itc-card-meta">${h.esc(__("Last {0} months", [m.months]))}</span>`)}
				${h.card(__("Days by Leave Type"), __("Approved days this year"), h.chartSlot("by_type"))}
			</section>

			<section class="itc-grid itc-grid-2-1">
				${h.card(__("Allocated vs Used"), __("Days per leave type this year"), h.chartSlot("alloc_vs_used"))}
				${h.card(__("Away This Week"), __("Approved leave, today to next 7 days"), h.rows(d.on_leave, __("No one is on leave this week.")))}
			</section>

			<section class="itc-grid itc-grid-2-1">
				<div class="itc-card">
					<div class="itc-card-head itc-pad-x">
						<div><h3 class="itc-card-title">${__("Pending Leave Applications")}</h3>
						<p class="itc-card-sub">${__("Open an application to approve or reject it")}</p></div>
						<span class="itc-chip itc-tone-amber">${h.esc(__("{0} waiting", [d.pending_total || 0]))}</span>
					</div>
					${m.pendingTable(d.pending, d.pending_total, LA, pendingFilters)}
				</div>
				${h.card(__("Days by Department"), __("Approved days this year"), h.chartSlot("departments"))}
			</section>

			${m.linksCard("Leaves")}`;
	},

	charts(root, d, m) {
		const c = d.charts || {};
		m.draw(root, "monthly", c.monthly, { type: "bar", stacked: true, colors: ["#008bb1", "#d97706", "#dc2626"], empty: __("No leave applications in this period.") });
		m.draw(root, "by_type", c.by_type, { type: "donut", centerLabel: __("Days"), empty: __("No approved leave this year yet.") });
		m.draw(root, "alloc_vs_used", c.alloc_vs_used, { type: "bar", colors: ["#1b374c", "#008bb1"], empty: __("No leave allocated this year yet.") });
		m.draw(root, "departments", c.departments, { type: "hbar", empty: __("No approved leave this year yet.") });
	},
});
