// =====================================================================
// Tenure (employee lifecycle) module dashboard  (server: itchamps_theme/dashboards/tenure.py)
// Read-only: onboarding, separations, promotions, transfers, length of service.
// =====================================================================

itcDash.register({
	workspace: "Tenure",
	method: "itchamps_theme.dashboards.tenure.get_dashboard",
	title: __("Employee Lifecycle"),
	subtitle: __("Onboarding, promotions, transfers and exits"),
	actions: [
		{ doctype: "Employee Onboarding", label: __("New Onboarding"), icon: "plus", primary: true },
		{ doctype: "Employee Separation", label: __("New Separation"), icon: "logout" },
	],

	layout(d, h, m) {
		const k = d.kpis || {};
		const open = { boarding_status: ["in", ["Pending", "In Process"]] };
		return `
			<section class="itc-kpis">
				${h.kpi({ label: __("Onboarding in Progress"), icon: "plus", value: h.num(k.onboarding), list: "Employee Onboarding", filters: open,
					foot: `<span>${__("Active employees")}</span><b>${h.num(k.headcount)}</b>` })}
				${h.kpi({ label: __("Separations in Progress"), icon: "logout", tone: "amber", value: h.num(k.separation), list: "Employee Separation", filters: open,
					foot: `<span>${__("Pending + in process")}</span><b>${h.num(k.separation)}</b>` })}
				${h.kpi({ label: __("Promotions This Year"), icon: "report", tone: "navy", value: h.num(k.promotions), list: "Employee Promotion",
					foot: `<span>${__("Transfers this year")}</span><b>${h.num(k.transfers)}</b>` })}
				${h.kpi({ label: __("Average Tenure"), icon: "clock", value: k.avg_tenure === null || k.avg_tenure === undefined ? "—" : `${h.esc(k.avg_tenure)} <small class="itc-kpi-small">${__("yrs")}</small>`,
					list: "Employee", filters: { status: "Active" }, foot: `<span>${__("Across active employees")}</span><b></b>` })}
			</section>

			<section class="itc-grid itc-grid-2-1">
				${h.card(__("Joined vs Relieved"), __("Staff movement each month"), h.chartSlot("movement"),
					`<span class="itc-card-meta">${h.esc(__("Last {0} months", [m.months]))}</span>`)}
				${h.card(__("Length of Service"), __("Active employees"), h.chartSlot("tenure"))}
			</section>

			<section class="itc-grid itc-grid-2-1">
				${h.card(__("Promotions & Transfers"), __("Submitted each month"), h.chartSlot("changes"))}
				${h.card(__("Exit Reasons"), __("Employees relieved this year"), h.chartSlot("exit_reasons"))}
			</section>

			<section class="itc-grid itc-grid-2">
				${h.card(__("Onboarding"), __("Pending and in process"), h.rows(d.onboarding, __("No onboarding in progress.")))}
				${h.card(__("Separations"), __("Pending and in process"), h.rows(d.separation, __("No separations in progress.")))}
			</section>

			${m.linksCard("Tenure")}`;
	},

	charts(root, d, m) {
		const c = d.charts || {};
		m.draw(root, "movement", c.movement, { type: "bar", colors: ["#008bb1", "#d97706"], empty: __("No joiners or relieved staff in this period.") });
		m.draw(root, "tenure", c.tenure, { type: "donut", centerLabel: __("Employees"), empty: __("No joining dates recorded yet.") });
		m.draw(root, "changes", c.changes, { type: "bar", colors: ["#1b374c", "#33b5d6"], empty: __("No promotions or transfers in this period.") });
		m.draw(root, "exit_reasons", c.exit_reasons, { type: "hbar", empty: __("No one relieved this year.") });
	},
});
