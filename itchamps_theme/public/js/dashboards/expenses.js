// =====================================================================
// Expenses module dashboard  (server: itchamps_theme/dashboards/expenses.py)
// Read-only: KPI cards, charts, pending claims and outstanding advances.
// =====================================================================

itcDash.register({
	workspace: "Expenses",
	method: "itchamps_theme.dashboards.expenses.get_dashboard",
	title: __("Expenses & Advances"),
	subtitle: __("Claims, reimbursements and outstanding advances"),
	// "New" buttons: open an empty form (shown only if the user may create)
	actions: [
		{ doctype: "Expense Claim", label: __("New Expense Claim"), icon: "plus", primary: true },
		{ doctype: "Employee Advance", label: __("New Advance"), icon: "wallet" },
	],

	layout(d, h, m) {
		const k = d.kpis || {};
		const cur = d.currency;
		const EC = "Expense Claim";
		const pendingFilters = { approval_status: "Draft", docstatus: 0 };

		const kpis = [
			h.kpi({
				label: __("Claimed This Year"),
				icon: "file",
				value: h.money(k.claimed, cur),
				list: EC,
				foot: `<span>${__("Claims")}</span><b>${h.num(k.claims)}</b>`,
			}),
			h.kpi({
				label: __("Sanctioned"),
				icon: "check",
				tone: "navy",
				value: h.money(k.sanctioned, cur),
				list: EC,
				filters: { approval_status: "Approved" },
				foot: `<span>${__("Reimbursed")}</span><b>${h.money(k.reimbursed, cur)}</b>`,
			}),
			h.kpi({
				label: __("Awaiting Approval"),
				icon: "clock",
				tone: "amber",
				value: h.num(k.pending),
				chip: k.pending ? __("Action needed") : k.pending === 0 ? __("All clear") : null,
				chipTone: k.pending ? "amber" : "green",
				list: EC,
				filters: pendingFilters,
				foot: `<span>${__("Amount")}</span><b>${h.money(k.pending_amount, cur)}</b>`,
			}),
			h.kpi({
				label: __("Advances Outstanding"),
				icon: "wallet",
				value: h.money(k.advances, cur),
				list: "Employee Advance",
				foot: `<span>${__("Open advances")}</span><b>${h.num(k.advances_count)}</b>`,
			}),
		].join("");

		return `
			<section class="itc-kpis">${kpis}</section>

			<section class="itc-grid itc-grid-2-1">
				${h.card(__("Claimed vs Sanctioned"), __("Monthly claim value"), h.chartSlot("monthly"),
					`<span class="itc-card-meta">${h.esc(__("Last {0} months", [m.months]))}</span>`)}
				${h.card(__("Spend by Expense Type"), __("This year"), h.chartSlot("by_type"))}
			</section>

			<section class="itc-grid itc-grid-2-1">
				${h.card(__("Spend by Department"), __("Claimed amount this year"), h.chartSlot("departments"))}
				${h.card(__("Claim Status"), __("This year"), h.chartSlot("status"))}
			</section>

			<section class="itc-grid itc-grid-2-1">
				<div class="itc-card">
					<div class="itc-card-head itc-pad-x">
						<div><h3 class="itc-card-title">${__("Pending Claims")}</h3>
						<p class="itc-card-sub">${__("Waiting for approval — open a claim to approve or reject it")}</p></div>
						<span class="itc-chip itc-tone-amber">${h.esc(__("{0} waiting", [d.pending_total || 0]))}</span>
					</div>
					${m.pendingTable(d.pending, d.pending_total, EC, pendingFilters)}
				</div>
				${h.card(__("Outstanding Advances"), __("Paid but not yet settled"), h.rows(d.advances, __("No outstanding advances.")))}
			</section>

			${m.linksCard("Expenses")}`;
	},

	charts(root, d, m) {
		const c = d.charts || {};
		m.draw(root, "monthly", c.monthly, {
			type: "bar",
			colors: ["#1b374c", "#008bb1"],
			money: true,
			empty: __("No claims in this period."),
		});
		m.draw(root, "by_type", c.by_type, { type: "donut", money: true, empty: __("No claims this year yet.") });
		m.draw(root, "departments", c.departments, { type: "hbar", money: true, empty: __("No claims this year yet.") });
		m.draw(root, "status", c.status, {
			type: "donut",
			colors: ["#008bb1", "#d97706", "#dc2626", "#1b374c"],
			centerLabel: __("Claims"),
			empty: __("No claims this year yet."),
		});
	},
});
