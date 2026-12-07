"""Expenses module dashboard (replaces the Expenses workspace body). READ-ONLY, live data."""

import frappe
from frappe import _
from frappe.utils import flt, fmt_money

from itchamps_theme.dashboards import common as c

EC = "Expense Claim"
EA = "Employee Advance"


@frappe.whitelist()
def get_dashboard(months=6):
	months = c.months_arg(months)
	now = c.now_date()
	cur = c.company_currency()
	starts = c.month_starts(now, months)
	y_start, y_end = c.year_bounds(now)

	# claims this year (not cancelled)
	year = c.rows(
		EC,
		{"docstatus": ["!=", 2], "posting_date": ["between", [y_start, y_end]]},
		["name", "department", "approval_status", "docstatus", "total_claimed_amount", "total_sanctioned_amount", "total_amount_reimbursed"],
	)
	# claims inside the chart window
	inwin = c.rows(
		EC,
		{"docstatus": ["!=", 2], "posting_date": c.window(starts)},
		["posting_date", "total_claimed_amount", "total_sanctioned_amount"],
	)
	# waiting for approval
	pending = c.rows(
		EC,
		{"docstatus": 0, "approval_status": "Draft"},
		["name", "employee", "employee_name", "department", "posting_date", "total_claimed_amount", "currency", "creation"],
	)
	# submitted advances, to find what is still outstanding
	advances = c.rows(
		EA,
		{"docstatus": 1},
		["name", "employee_name", "purpose", "posting_date", "advance_amount", "paid_amount", "claimed_amount", "return_amount", "currency"],
		order_by="posting_date desc",
	)

	def balance(a):
		return flt(a.get("paid_amount")) - flt(a.get("claimed_amount")) - flt(a.get("return_amount"))

	outstanding = [a for a in advances or [] if balance(a) > 0]

	# spend by expense type (child rows of the claims the user can already read)
	by_type = None
	if year is not None:
		details = c.child_rows("Expense Claim Detail", EC, [r.name for r in year], ["expense_type", "amount"])
		by_type = c.top(c.group_sum(details, "expense_type", "amount", _("Other")), 6)

	claimed = sum(flt(r.get("total_claimed_amount")) for r in year or [])
	sanctioned = sum(flt(r.get("total_sanctioned_amount")) for r in year or [] if r.docstatus == 1)
	reimbursed = sum(flt(r.get("total_amount_reimbursed")) for r in year or [])

	return {
		"currency": cur,
		"kpis": {
			"claimed": claimed if year is not None else None,
			"claims": len(year) if year is not None else None,
			"sanctioned": sanctioned if year is not None else None,
			"reimbursed": reimbursed if year is not None else None,
			"pending": len(pending) if pending is not None else None,
			"pending_amount": sum(flt(r.get("total_claimed_amount")) for r in pending or []),
			"advances": sum(balance(a) for a in outstanding) if advances is not None else None,
			"advances_count": len(outstanding),
		},
		"charts": {
			"monthly": {
				"labels": c.month_labels(starts),
				"currency": cur,
				"datasets": [
					{"name": _("Claimed"), "values": c.monthly(inwin, starts, "posting_date", "total_claimed_amount")},
					{"name": _("Sanctioned"), "values": c.monthly(inwin, starts, "posting_date", "total_sanctioned_amount")},
				],
			}
			if inwin is not None
			else None,
			"by_type": dict(by_type, currency=cur) if by_type is not None else None,
			"departments": dict(
				c.top({c.short(k) or _("Unassigned"): v for k, v in c.group_sum(year, "department", "total_claimed_amount").items()}, 7),
				currency=cur,
			)
			if year is not None
			else None,
			"status": c.top(c.group_count(year, "approval_status", _("Draft")), 4) if year is not None else None,
		},
		"pending": [
			{
				"doctype": EC,
				"name": r.name,
				"title": r.get("employee_name") or r.get("employee"),
				"sub": c.short(r.get("department")) or "",
				"details": fmt_money(r.get("total_claimed_amount") or 0, currency=r.get("currency") or cur),
				"date": str(r.get("posting_date") or r.creation),
			}
			for r in (pending or [])[:6]
		],
		"pending_total": len(pending or []),
		"advances": [
			{
				"doctype": EA,
				"name": a.name,
				"title": a.get("employee_name") or a.name,
				"sub": (a.get("purpose") or "")[:60],
				"chip": fmt_money(balance(a), currency=a.get("currency") or cur),
				"tone": "amber",
			}
			for a in outstanding[:6]
		],
	}
