// =====================================================================
// Tax & Benefits module dashboard  (server: itchamps_theme/dashboards/tax_benefits.py)
// Read-only: tax declarations, proofs, exemption categories, benefit claims.
// =====================================================================

itcDash.register({
	workspace: "Tax & Benefits",
	method: "itchamps_theme.dashboards.tax_benefits.get_dashboard",
	title: __("Tax & Benefits"),
	subtitle: __("Tax declarations, proofs and benefit claims"),
	actions: [
		{ doctype: "Employee Tax Exemption Declaration", label: __("New Declaration"), icon: "plus", primary: true },
		{ doctype: "Employee Tax Exemption Proof Submission", label: __("Submit Proof"), icon: "file" },
	],

	layout(d, h, m) {
		const k = d.kpis || {};
		const cur = d.currency;
		const DEC = "Employee Tax Exemption Declaration";
		const PROOF = "Employee Tax Exemption Proof Submission";
		const pf = d.period ? { payroll_period: d.period.name } : {};
		const periodMeta = d.period
			? `<span class="itc-chip itc-tone-teal">${h.esc(d.period.name)}</span>`
			: `<span class="itc-card-meta">${__("No payroll period covers today")}</span>`;
		return `
			<section class="itc-kpis">
				${h.kpi({ label: __("Declarations"), icon: "file", value: h.num(k.declarations), list: DEC, filters: pf,
					chip: k.declared_pct === null || k.declared_pct === undefined ? null : __("{0}% of staff", [k.declared_pct]),
					foot: `<span>${__("Declared")}</span><b>${h.money(k.declared_amount, cur)}</b>` })}
				${h.kpi({ label: __("Exemption Approved"), icon: "check", tone: "navy", value: h.money(k.exemption, cur), list: DEC, filters: { ...pf, docstatus: 1 },
					foot: `<span>${__("Submitted declarations only")}</span><b></b>` })}
				${h.kpi({ label: __("Proof Submissions"), icon: "inbox", tone: "amber", value: h.num(k.proofs), list: PROOF, filters: pf,
					foot: `<span>${__("Still in draft")}</span><b>${h.num(k.proofs_draft)}</b>` })}
				${h.kpi({ label: __("Benefit Claims"), icon: "wallet", value: h.money(k.benefit_claims, cur), list: "Employee Benefit Claim",
					foot: `<span>${__("Benefit applications")}</span><b>${h.num(k.benefit_apps)}</b>` })}
			</section>

			<section class="itc-grid itc-grid-2-1">
				${h.card(__("Declared by Exemption Category"), __("Current payroll period"), h.chartSlot("categories"), periodMeta)}
				${h.card(__("Declaration Status"), __("Active employees"), h.chartSlot("declaration_status"))}
			</section>

			<section class="itc-grid itc-grid-2-1">
				${h.card(__("Proofs Submitted"), __("By submission month"), h.chartSlot("proofs"),
					`<span class="itc-card-meta">${h.esc(__("Last {0} months", [m.months]))}</span>`)}
				${h.card(__("Benefit Claims by Component"), __("Last {0} months", [m.months]), h.chartSlot("benefits"))}
			</section>

			${h.card(__("Draft Proof Submissions"), __("Not submitted yet"), h.rows(d.drafts, __("No draft proof submissions.")))}

			${m.linksCard("Tax & Benefits")}`;
	},

	charts(root, d, m) {
		const c = d.charts || {};
		m.draw(root, "categories", c.categories, { type: "hbar", money: true, empty: __("No declarations in this payroll period yet.") });
		m.draw(root, "declaration_status", c.declaration_status, { type: "donut", colors: ["#008bb1", "#d97706", "#9aa9b5"], centerLabel: __("Employees"), empty: __("No active employees yet.") });
		m.draw(root, "proofs", c.proofs, { type: "bar", colors: ["#1b374c"], empty: __("No proofs submitted in this period.") });
		m.draw(root, "benefits", c.benefits, { type: "donut", money: true, empty: __("No benefit claims in this period.") });
	},
});
