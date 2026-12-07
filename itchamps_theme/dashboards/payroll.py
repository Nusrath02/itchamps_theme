"""Payroll module dashboard (replaces the Payroll workspace body). READ-ONLY, live data."""

import frappe
from frappe import _
from frappe.utils import flt, get_first_day, get_last_day

from itchamps_theme.dashboards import common as c

SS = "Salary Slip"


@frappe.whitelist()
def get_dashboard(months=6):
	months = c.months_arg(months)
	now = c.now_date()
	cur = c.company_currency()
	starts = c.month_starts(now, months)
	m_start, m_end = get_first_day(now), get_last_day(now)

	month_slips = c.rows(SS, {"start_date": ["between", [m_start, m_end]]}, ["name", "docstatus", "gross_pay", "net_pay", "total_deduction"])
	win = c.rows(SS, {"docstatus": 1, "start_date": c.window(starts)}, ["name", "start_date", "gross_pay", "net_pay", "total_deduction", "department"])

	# earnings by component for the latest month that has submitted slips
	components = None
	if win is not None:
		buckets = [c.bucket(starts, r.get("start_date")) for r in win]
		last_i = max([b for b in buckets if b is not None], default=None)
		latest = [r.name for r, b in zip(win, buckets) if b == last_i] if last_i is not None else []
		det = c.child_rows("Salary Detail", SS, latest, ["salary_component", "amount"], parentfield="earnings")
		components = dict(c.top(c.group_sum(det, "salary_component", "amount"), 6), currency=cur)

	active = c.count("Employee", {"status": "Active"})
	ssa = c.rows("Salary Structure Assignment", {"docstatus": 1, "from_date": ["<=", now]}, ["employee"])
	with_ssa = len({r.get("employee") for r in ssa}) if ssa is not None else None
	entries = c.rows(
		"Payroll Entry",
		{"docstatus": ["!=", 2]},
		["name", "posting_date", "start_date", "end_date", "status", "number_of_employees"],
		order_by="posting_date desc",
		limit=6,
	)
	submitted = [r for r in month_slips or [] if r.docstatus == 1]

	def money_series(field, label):
		return {"name": label, "values": c.monthly(win, starts, "start_date", field)}

	return {
		"currency": cur,
		"month_label": now.strftime("%b %Y"),
		"month": [str(m_start), str(m_end)],
		"kpis": {
			"gross": sum(flt(r.get("gross_pay")) for r in submitted) if month_slips is not None else None,
			"net": sum(flt(r.get("net_pay")) for r in submitted) if month_slips is not None else None,
			"deductions": sum(flt(r.get("total_deduction")) for r in submitted) if month_slips is not None else None,
			"slips": len([r for r in month_slips or [] if r.docstatus != 2]) if month_slips is not None else None,
			"slips_draft": len([r for r in month_slips or [] if r.docstatus == 0]),
			"slips_submitted": len(submitted),
			"active": active,
			"with_structure": with_ssa,
			"no_structure": max((active or 0) - with_ssa, 0) if with_ssa is not None and active is not None else None,
		},
		"charts": {
			"monthly": {"labels": c.month_labels(starts), "currency": cur, "datasets": [money_series("gross_pay", _("Gross Pay")), money_series("net_pay", _("Net Pay"))]}
			if win is not None
			else None,
			"deductions": {"labels": c.month_labels(starts), "currency": cur, "datasets": [money_series("total_deduction", _("Deductions"))]}
			if win is not None
			else None,
			"departments": dict(c.top({c.short(k) or _("Unassigned"): v for k, v in c.group_sum(win, "department", "gross_pay").items()}, 7), currency=cur)
			if win is not None
			else None,
			"components": components,
		},
		"entries": [
			{
				"doctype": "Payroll Entry",
				"name": r.name,
				"title": f"{frappe.format(r.get('start_date'), 'Date')} – {frappe.format(r.get('end_date'), 'Date')}",
				"sub": _("{0} employees").format(r.get("number_of_employees") or 0),
				"chip": _(r.get("status") or ""),
				"tone": "teal" if r.get("status") == "Submitted" else ("red" if r.get("status") == "Failed" else "navy"),
			}
			for r in entries or []
		],
	}
