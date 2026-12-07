"""Leaves module dashboard (replaces the Leaves workspace body). READ-ONLY, live data."""

from collections import defaultdict

import frappe
from frappe import _
from frappe.utils import add_days, date_diff, flt

from itchamps_theme.dashboards import common as c

LA = "Leave Application"


@frappe.whitelist()
def get_dashboard(months=6):
	months = c.months_arg(months)
	now = c.now_date()
	starts = c.month_starts(now, months)
	y_start, y_end = c.year_bounds(now)
	year = {"from_date": ["between", [y_start, y_end]], "docstatus": ["!=", 2]}

	kpis = {
		"total": c.count(LA, year),
		"approved": c.count(LA, {**year, "status": "Approved"}),
		"rejected": c.count(LA, {**year, "status": "Rejected"}),
		"on_leave_today": c.count(LA, {"status": "Approved", "docstatus": 1, "from_date": ["<=", now], "to_date": [">=", now]}),
		"pending": c.count(LA, {"status": "Open", "docstatus": 0}),
		"upcoming_week": c.count(LA, {"status": "Approved", "docstatus": 1, "from_date": ["between", [add_days(now, 1), add_days(now, 7)]]}),
	}

	# days taken vs allocated this year, per leave type
	taken = c.rows(LA, {"status": "Approved", "docstatus": 1, "from_date": ["between", [y_start, y_end]]}, ["leave_type", "total_leave_days"])
	alloc = c.rows(
		"Leave Allocation",
		{"docstatus": 1, "from_date": ["<=", y_end], "to_date": [">=", y_start]},
		["leave_type", "total_leaves_allocated"],
	)
	used_by_type, alloc_by_type = defaultdict(float), defaultdict(float)
	for r in taken or []:
		used_by_type[r.get("leave_type") or _("Other")] += flt(r.get("total_leave_days"))
	for r in alloc or []:
		alloc_by_type[r.get("leave_type") or _("Other")] += flt(r.get("total_leaves_allocated"))
	days_taken, days_alloc = sum(used_by_type.values()), sum(alloc_by_type.values())
	kpis["days_taken"] = round(days_taken, 1) if taken is not None else None
	kpis["days_allocated"] = round(days_alloc, 1) if alloc is not None else None
	kpis["utilisation"] = round(days_taken * 100 / days_alloc, 1) if days_alloc else None

	# applications per month, by status
	monthly = None
	apps = c.rows(LA, {"docstatus": ["!=", 2], "from_date": c.window(starts)}, ["from_date", "status"])
	if apps is not None:
		series = {"Approved": [0] * months, "Open": [0] * months, "Rejected": [0] * months}
		for r in apps:
			i = c.bucket(starts, r.get("from_date"))
			if i is not None and r.get("status") in series:
				series[r.status][i] += 1
		monthly = {"labels": c.month_labels(starts), "datasets": [{"name": _(k), "values": v} for k, v in series.items()]}

	types = sorted(set(used_by_type) | set(alloc_by_type), key=lambda t: -(alloc_by_type[t] or used_by_type[t]))[:7]

	on_leave = c.rows(
		LA,
		{"status": "Approved", "docstatus": 1, "from_date": ["<=", add_days(now, 6)], "to_date": [">=", now]},
		["name", "employee", "employee_name", "department", "leave_type", "from_date", "to_date", "total_leave_days"],
		order_by="from_date asc",
		limit=8,
	)
	pending = c.rows(
		LA,
		{"status": "Open", "docstatus": 0},
		["name", "employee", "employee_name", "department", "leave_type", "from_date", "to_date", "total_leave_days", "creation"],
		limit=6,
	)

	return {
		"kpis": kpis,
		"charts": {
			"monthly": monthly,
			"by_type": c.top(dict(used_by_type), 6) if taken is not None else None,
			"alloc_vs_used": {
				"labels": types,
				"datasets": [
					{"name": _("Allocated"), "values": [round(alloc_by_type[t], 1) for t in types]},
					{"name": _("Used"), "values": [round(used_by_type[t], 1) for t in types]},
				],
			}
			if types
			else None,
			"departments": c.top({c.short(k) or _("Unassigned"): v for k, v in c.group_sum(
				c.rows(LA, {"status": "Approved", "docstatus": 1, "from_date": ["between", [y_start, y_end]]}, ["department", "total_leave_days"]),
				"department",
				"total_leave_days",
			).items()}, 7)
			if taken is not None
			else None,
		},
		"on_leave": [
			{
				"doctype": LA,
				"name": r.name,
				"title": r.get("employee_name") or r.get("employee"),
				"sub": " • ".join(x for x in [r.get("leave_type"), c.short(r.get("department"))] if x),
				"chip": _("Back in {0}d").format(max(date_diff(r.to_date, now) + 1, 0)) if r.get("to_date") else "",
				"tone": "amber",
			}
			for r in on_leave or []
		],
		"pending": [
			{
				"doctype": LA,
				"name": r.name,
				"title": r.get("employee_name") or r.get("employee"),
				"sub": " • ".join(x for x in [r.get("leave_type"), c.short(r.get("department"))] if x),
				"details": f"{frappe.format(r.from_date, 'Date')} – {frappe.format(r.to_date, 'Date')} ({flt(r.get('total_leave_days')):g} {_('days')})",
				"date": str(r.creation),
			}
			for r in pending or []
		],
		"pending_total": kpis["pending"] or 0,
	}
