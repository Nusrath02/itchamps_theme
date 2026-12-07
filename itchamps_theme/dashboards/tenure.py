"""Tenure (employee lifecycle) module dashboard (replaces the Tenure workspace body). READ-ONLY, live data."""

import frappe
from frappe import _
from frappe.utils import date_diff

from itchamps_theme.dashboards import common as c


@frappe.whitelist()
def get_dashboard(months=6):
	months = c.months_arg(months)
	now = c.now_date()
	starts = c.month_starts(now, months)
	y_start, y_end = c.year_bounds(now)
	open_f = {"boarding_status": ["in", ["Pending", "In Process"]], "docstatus": ["!=", 2]}

	onb = c.rows("Employee Onboarding", open_f, ["name", "employee_name", "department", "boarding_status", "date_of_joining"], limit=6)
	sep = c.rows("Employee Separation", open_f, ["name", "employee_name", "department", "boarding_status", "resignation_letter_date"], limit=6)
	promos = c.rows("Employee Promotion", {"docstatus": 1, "promotion_date": c.window(starts)}, ["promotion_date"])
	transfers = c.rows("Employee Transfer", {"docstatus": 1, "transfer_date": c.window(starts)}, ["transfer_date"])
	joined = c.rows("Employee", {"date_of_joining": c.window(starts)}, ["date_of_joining"])
	left = c.rows("Employee", {"relieving_date": c.window(starts)}, ["relieving_date"])
	active = c.rows("Employee", {"status": "Active"}, ["date_of_joining"])
	exits = c.rows("Employee", {"relieving_date": ["between", [y_start, y_end]]}, ["reason_for_leaving"])

	with_doj = [e for e in active or [] if e.get("date_of_joining")]
	avg_tenure = round(sum(date_diff(now, e.date_of_joining) for e in with_doj) / 365.25 / len(with_doj), 1) if with_doj else None

	def chip_tone(status, busy):
		return busy if status == "In Process" else "navy"

	return {
		"kpis": {
			"onboarding": c.count("Employee Onboarding", open_f),
			"separation": c.count("Employee Separation", open_f),
			"promotions": c.count("Employee Promotion", {"docstatus": 1, "promotion_date": ["between", [y_start, y_end]]}),
			"transfers": c.count("Employee Transfer", {"docstatus": 1, "transfer_date": ["between", [y_start, y_end]]}),
			"avg_tenure": avg_tenure,
			"headcount": len(active) if active is not None else None,
		},
		"charts": {
			"movement": {
				"labels": c.month_labels(starts),
				"datasets": [
					{"name": _("Joined"), "values": c.monthly(joined, starts, "date_of_joining")},
					{"name": _("Relieved"), "values": c.monthly(left, starts, "relieving_date")},
				],
			}
			if joined is not None and left is not None
			else None,
			"tenure": c.tenure_bands(active, now) if active is not None else None,
			"changes": {
				"labels": c.month_labels(starts),
				"datasets": [
					{"name": _("Promotions"), "values": c.monthly(promos, starts, "promotion_date")},
					{"name": _("Transfers"), "values": c.monthly(transfers, starts, "transfer_date")},
				],
			}
			if promos is not None and transfers is not None
			else None,
			"exit_reasons": c.top(c.group_count(exits, "reason_for_leaving", _("Not recorded")), 5) if exits is not None else None,
		},
		"onboarding": [
			{
				"doctype": "Employee Onboarding",
				"name": r.name,
				"title": r.get("employee_name") or r.name,
				"sub": " • ".join(x for x in [c.short(r.get("department")), frappe.format(r.get("date_of_joining"), "Date") if r.get("date_of_joining") else ""] if x),
				"chip": _(r.get("boarding_status") or ""),
				"tone": chip_tone(r.get("boarding_status"), "teal"),
			}
			for r in onb or []
		],
		"separation": [
			{
				"doctype": "Employee Separation",
				"name": r.name,
				"title": r.get("employee_name") or r.name,
				"sub": " • ".join(x for x in [c.short(r.get("department")), frappe.format(r.get("resignation_letter_date"), "Date") if r.get("resignation_letter_date") else ""] if x),
				"chip": _(r.get("boarding_status") or ""),
				"tone": chip_tone(r.get("boarding_status"), "amber"),
			}
			for r in sep or []
		],
	}
