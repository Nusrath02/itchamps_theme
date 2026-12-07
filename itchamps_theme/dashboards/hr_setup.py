"""HR Setup module dashboard (replaces the HR Setup workspace body). READ-ONLY, live data."""

import frappe
from frappe import _
from frappe.utils import add_days, getdate

from itchamps_theme.dashboards import common as c


@frappe.whitelist()
def get_dashboard(months=6):
	months = c.months_arg(months)
	now = c.now_date()
	starts = c.month_starts(now, months)
	y_start, y_end = c.year_bounds(now)

	active = c.rows("Employee", {"status": "Active"}, ["department", "employment_type", "gender", "date_of_joining", "designation", "branch"])
	joined = c.rows("Employee", {"date_of_joining": c.window(starts)}, ["date_of_joining"])
	left = c.rows("Employee", {"relieving_date": c.window(starts)}, ["relieving_date"])
	exits_year = c.count("Employee", {"relieving_date": ["between", [y_start, y_end]]})
	recent = c.rows(
		"Employee",
		{"status": "Active", "date_of_joining": [">=", add_days(now, -60)]},
		["name", "employee_name", "designation", "department", "date_of_joining"],
		order_by="date_of_joining desc",
		limit=6,
	)
	headcount = len(active) if active is not None else None

	return {
		"kpis": {
			"headcount": headcount,
			"joined_month": c.count("Employee", {"date_of_joining": ["between", [starts[-1], now]]}),
			"departments": len({e.department for e in active or [] if e.department}) if active is not None else None,
			"designations": len({e.designation for e in active or [] if e.designation}) if active is not None else None,
			"exits_year": exits_year,
			"attrition": round(exits_year * 100.0 / (headcount + exits_year), 1) if headcount and exits_year is not None else None,
		},
		"charts": {
			"departments": c.top({c.short(k) or _("Unassigned"): v for k, v in c.group_count(active, "department").items()}, 8)
			if active is not None
			else None,
			"workforce": c.top(c.group_count(active, "employment_type", _("Not Set")), 6) if active is not None else None,
			"gender": c.top(c.group_count(active, "gender", _("Not Set")), 4) if active is not None else None,
			"tenure": c.tenure_bands(active, now) if active is not None else None,
			"movement": {
				"labels": c.month_labels(starts),
				"datasets": [
					{"name": _("Joined"), "values": c.monthly(joined, starts, "date_of_joining")},
					{"name": _("Relieved"), "values": c.monthly(left, starts, "relieving_date")},
				],
			}
			if joined is not None and left is not None
			else None,
		},
		"recent": [
			{
				"doctype": "Employee",
				"name": r.name,
				"title": r.get("employee_name") or r.name,
				"sub": " • ".join(x for x in [r.get("designation"), c.short(r.get("department"))] if x),
				"chip": getdate(r.date_of_joining).strftime("%d %b"),
				"tone": "teal",
			}
			for r in recent or []
		],
	}
