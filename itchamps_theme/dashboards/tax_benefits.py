"""Tax & Benefits module dashboard (replaces the workspace body). READ-ONLY, live data."""

import frappe
from frappe import _
from frappe.utils import flt, fmt_money

from itchamps_theme.dashboards import common as c

DEC = "Employee Tax Exemption Declaration"
PROOF = "Employee Tax Exemption Proof Submission"


def _current_period(now):
	rows = c.rows("Payroll Period", {"start_date": ["<=", now], "end_date": [">=", now]}, ["name", "start_date", "end_date"], limit=1)
	return rows[0] if rows else None


@frappe.whitelist()
def get_dashboard(months=6):
	months = c.months_arg(months)
	now = c.now_date()
	cur = c.company_currency()
	starts = c.month_starts(now, months)
	period = _current_period(now)
	pf = {"payroll_period": period.name} if period else {}

	decl = c.rows(DEC, {**pf, "docstatus": ["!=", 2]}, ["name", "docstatus", "total_declared_amount", "total_exemption_amount"])
	proofs = c.rows(PROOF, {**pf, "docstatus": ["!=", 2]}, ["name", "docstatus", "total_actual_amount", "exemption_amount", "submission_date", "employee_name", "creation"])
	claims = c.rows(
		"Employee Benefit Claim",
		{"docstatus": 1, "creation": ["between", [f"{starts[0]} 00:00:00", f"{now} 23:59:59"]]},
		["earning_component", "claimed_amount", "creation"],
	)
	active = c.count("Employee", {"status": "Active"})

	by_category = None
	if decl is not None:
		cats = c.child_rows("Employee Tax Exemption Declaration Category", DEC, [d.name for d in decl], ["exemption_category", "amount"])
		by_category = dict(c.top(c.group_sum(cats, "exemption_category", "amount"), 7), currency=cur)

	submitted = len([d for d in decl or [] if d.docstatus == 1])
	drafts = len([d for d in decl or [] if d.docstatus == 0])

	return {
		"currency": cur,
		"period": {"name": period.name, "start": str(period.start_date), "end": str(period.end_date)} if period else None,
		"kpis": {
			"declarations": len(decl) if decl is not None else None,
			"declared_pct": round(len(decl) * 100.0 / active, 1) if decl is not None and active else None,
			"declared_amount": sum(flt(d.get("total_declared_amount")) for d in decl or []) if decl is not None else None,
			"exemption": sum(flt(d.get("total_exemption_amount")) for d in decl or [] if d.docstatus == 1) if decl is not None else None,
			"proofs": len(proofs) if proofs is not None else None,
			"proofs_draft": len([p for p in proofs or [] if p.docstatus == 0]),
			"benefit_claims": sum(flt(x.get("claimed_amount")) for x in claims or []) if claims is not None else None,
			"benefit_apps": c.count("Employee Benefit Application", {"docstatus": 1, **pf}),
		},
		"charts": {
			"categories": by_category,
			"declaration_status": {
				"labels": [_("Submitted"), _("Draft"), _("Not declared")],
				"values": [submitted, drafts, max((active or 0) - len(decl), 0)],
			}
			if decl is not None
			else None,
			"benefits": dict(c.top(c.group_sum(claims, "earning_component", "claimed_amount"), 6), currency=cur) if claims is not None else None,
			"proofs": {"labels": c.month_labels(starts), "datasets": [{"name": _("Proofs submitted"), "values": c.monthly(proofs, starts, "submission_date")}]}
			if proofs is not None
			else None,
		},
		"drafts": [
			{
				"doctype": PROOF,
				"name": p.name,
				"title": p.get("employee_name") or p.name,
				"sub": fmt_money(p.get("total_actual_amount") or 0, currency=cur),
				"chip": _("Draft"),
				"tone": "amber",
			}
			for p in sorted([p for p in proofs or [] if p.docstatus == 0], key=lambda p: str(p.creation), reverse=True)[:6]
		],
	}
