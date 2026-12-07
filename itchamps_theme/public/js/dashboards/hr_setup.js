// =====================================================================
// HR Setup module dashboard  (server: itchamps_theme/dashboards/hr_setup.py)
// Read-only: headcount, departments, workforce mix, tenure, joiners vs relieved.
// =====================================================================

itcDash.register({
	workspace: "HR Setup",
	method: "itchamps_theme.dashboards.hr_setup.get_dashboard",
	title: __("People & Organisation"),
	subtitle: __("Headcount, departments and staff movement"),
	actions: [
		{ doctype: "Employee", label: __("Add Employee"), icon: "plus", primary: true },
		{ doctype: "Department", label: __("Department"), icon: "grid" },
	],

	layout(d, h, m) {
		const k = d.kpis || {};
		return `
			<section class="itc-kpis">
				${h.kpi({ label: __("Active Employees"), icon: "users", value: h.num(k.headcount), list: "Employee", filters: { status: "Active" },
					chip: k.joined_month ? __("+{0} this month", [k.joined_month]) : null,
					foot: `<span>${__("Joined this month")}</span><b>${h.num(k.joined_month)}</b>` })}
				${h.kpi({ label: __("Departments"), icon: "grid", tone: "navy", value: h.num(k.departments), list: "Department",
					foot: `<span>${__("Designations in use")}</span><b>${h.num(k.designations)}</b>` })}
				${h.kpi({ label: __("Exits This Year"), icon: "logout", tone: "amber", value: h.num(k.exits_year), list: "Employee", filters: { status: "Left" },
					foot: `<span>${__("Attrition")}</span><b>${k.attrition === null || k.attrition === undefined ? "—" : h.esc(k.attrition) + "%"}</b>` })}
				${h.kpi({ label: __("New in Last 60 Days"), icon: "plus", value: h.num((d.recent || []).length), list: "Employee",
					foot: `<span>${__("Latest joiners listed below")}</span><b></b>` })}
			</section>

			<section class="itc-grid itc-grid-2-1">
				${h.card(__("Headcount by Department"), __("Active employees in each department"), h.chartSlot("departments"))}
				${h.card(__("Workforce Mix"), __("Active employees by employment type"), h.chartSlot("workforce"))}
			</section>

			<section class="itc-grid itc-grid-2-1">
				${h.card(__("Joined vs Relieved"), __("Staff movement each month"), h.chartSlot("movement"),
					`<span class="itc-card-meta">${h.esc(__("Last {0} months", [m.months]))}</span>`)}
				${h.card(__("Gender Mix"), __("Active employees"), h.chartSlot("gender"))}
			</section>

			<section class="itc-grid itc-grid-2-1">
				${h.card(__("Length of Service"), __("Active employees by years with the company"), h.chartSlot("tenure"))}
				${h.card(__("Recent Joiners"), __("Joined in the last 60 days"), h.rows(d.recent, __("No one joined in the last 60 days.")))}
			</section>

			${m.linksCard("HR Setup")}`;
	},

	charts(root, d, m) {
		const c = d.charts || {};
		m.draw(root, "departments", c.departments, { type: "hbar", empty: __("Add employees with a department to see headcount.") });
		m.draw(root, "workforce", c.workforce, { type: "donut", centerLabel: __("Employees"), empty: __("No active employees yet.") });
		m.draw(root, "movement", c.movement, { type: "bar", colors: ["#008bb1", "#d97706"], empty: __("No joiners or relieved staff in this period.") });
		m.draw(root, "gender", c.gender, { type: "donut", colors: ["#1b374c", "#008bb1", "#33b5d6", "#9aa9b5"], centerLabel: __("Employees"), empty: __("No active employees yet.") });
		m.draw(root, "tenure", c.tenure, { type: "bar", colors: ["#008bb1"], name: __("Employees"), empty: __("No joining dates recorded yet.") });
	},
});
