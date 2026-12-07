// =====================================================================
// Payroll module dashboard  (server: itchamps_theme/dashboards/payroll.py)
// Read-only: this month's payroll, cost trend, deductions, components,
// cost by department and recent payroll entries.
// =====================================================================

itcDash.register({
	workspace: "Payroll",
	method: "itchamps_theme.dashboards.payroll.get_dashboard",
	title: __("Payroll"),
	subtitle: __("Salary cost, slips and payroll runs"),
	actions: [
		{ doctype: "Payroll Entry", label: __("New Payroll Entry"), icon: "plus", primary: true },
		{ doctype: "Salary Structure Assignment", label: __("Assign Structure"), icon: "file" },
	],

	layout(d, h, m) {
		const k = d.kpis || {};
		const cur = d.currency;
		const month = { start_date: ["between", d.month || []] };
		return `
			<section class="itc-kpis">
				${h.kpi({ label: __("Gross Pay — {0}", [d.month_label]), icon: "wallet", value: h.money(k.gross, cur), list: "Salary Slip", filters: { ...month, docstatus: 1 },
					foot: `<span>${__("Net pay")}</span><b>${h.money(k.net, cur)}</b>` })}
				${h.kpi({ label: __("Deductions — {0}", [d.month_label]), icon: "report", tone: "navy", value: h.money(k.deductions, cur), list: "Salary Slip", filters: { ...month, docstatus: 1 },
					foot: `<span>${__("Submitted slips only")}</span><b></b>` })}
				${h.kpi({ label: __("Salary Slips — {0}", [d.month_label]), icon: "file", value: h.num(k.slips), list: "Salary Slip", filters: month,
					foot: `<span>${__("Draft")} <b>${h.num(k.slips_draft)}</b></span><span>${__("Submitted")} <b>${h.num(k.slips_submitted)}</b></span>` })}
				${h.kpi({ label: __("Without Salary Structure"), icon: "users", tone: "amber", value: h.num(k.no_structure), list: "Salary Structure Assignment",
					chip: k.no_structure ? __("Needs setup") : k.no_structure === 0 ? __("All assigned") : null, chipTone: k.no_structure ? "amber" : "green",
					foot: `<span>${__("Active employees")}</span><b>${h.num(k.active)}</b>` })}
			</section>

			<section class="itc-grid itc-grid-2-1">
				${h.card(__("Payroll Cost"), __("Gross and net pay from submitted salary slips"), h.chartSlot("monthly"),
					`<span class="itc-card-meta">${h.esc(__("Last {0} months", [m.months]))}</span>`)}
				${h.card(__("Earnings by Component"), __("Latest month with submitted slips"), h.chartSlot("components"))}
			</section>

			<section class="itc-grid itc-grid-2-1">
				${h.card(__("Payroll Cost by Department"), __("Gross pay, last {0} months", [m.months]), h.chartSlot("departments"))}
				${h.card(__("Deductions"), __("Total deductions each month"), h.chartSlot("deductions"))}
			</section>

			${h.card(__("Recent Payroll Entries"), __("Latest payroll runs"), h.rows(d.entries, __("No payroll entries yet.")))}

			${m.linksCard("Payroll")}`;
	},

	charts(root, d, m) {
		const c = d.charts || {};
		m.draw(root, "monthly", c.monthly, { type: "bar", colors: ["#1b374c", "#008bb1"], money: true, empty: __("No submitted salary slips in this period.") });
		m.draw(root, "components", c.components, { type: "donut", money: true, empty: __("No submitted salary slips yet.") });
		m.draw(root, "departments", c.departments, { type: "hbar", money: true, empty: __("No submitted salary slips in this period.") });
		m.draw(root, "deductions", c.deductions, { type: "line", colors: ["#d97706"], money: true, empty: __("No deductions in this period.") });
	},
});
