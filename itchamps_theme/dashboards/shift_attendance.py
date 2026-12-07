"""Shift & Attendance module dashboard (replaces the workspace body). READ-ONLY, live data."""

import frappe
from frappe import _
from frappe.utils import add_days, get_datetime, getdate

from itchamps_theme.dashboards import common as c

PRESENT = ("Present", "Work From Home", "Half Day")


@frappe.whitelist()
def get_dashboard(months=6):
	months = c.months_arg(months)
	now = c.now_date()
	starts = c.month_starts(now, months)

	active = c.count("Employee", {"status": "Active"})
	today = c.rows("Attendance", {"docstatus": 1, "attendance_date": now}, ["status", "late_entry", "early_exit"])
	today_count = c.group_count(today, "status")
	present = sum(today_count.get(s, 0) for s in PRESENT)

	# last 14 days
	since = add_days(now, -13)
	days = [add_days(since, i) for i in range(14)]
	idx = {str(d): i for i, d in enumerate(days)}
	att14 = c.rows("Attendance", {"docstatus": 1, "attendance_date": ["between", [since, now]]}, ["attendance_date", "status", "late_entry"])
	p14, l14, a14, late14 = [0] * 14, [0] * 14, [0] * 14, [0] * 14
	for r in att14 or []:
		i = idx.get(str(r.get("attendance_date")))
		if i is None:
			continue
		if r.status in PRESENT:
			p14[i] += 1
		elif r.status == "On Leave":
			l14[i] += 1
		elif r.status == "Absent":
			a14[i] += 1
		if r.get("late_entry"):
			late14[i] += 1

	# monthly attendance %
	rate = None
	attm = c.rows("Attendance", {"docstatus": 1, "attendance_date": c.window(starts)}, ["attendance_date", "status"])
	if attm is not None:
		tot, pres = [0] * months, [0] * months
		for r in attm:
			i = c.bucket(starts, r.get("attendance_date"))
			if i is None:
				continue
			tot[i] += 1
			if r.status in PRESENT:
				pres[i] += 1
		rate = {
			"labels": c.month_labels(starts),
			"datasets": [{"name": _("Attendance %"), "values": [round(p * 100.0 / t, 1) if t else 0 for p, t in zip(pres, tot)]}],
		}

	shifts = c.rows("Shift Assignment", {"docstatus": 1, "status": "Active", "start_date": ["<=", now]}, ["shift_type", "end_date"])
	if shifts is not None:
		shifts = [s for s in shifts if not s.get("end_date") or getdate(s.end_date) >= now]

	day_range = ["between", [f"{now} 00:00:00", f"{now} 23:59:59"]]
	checkins = c.rows("Employee Checkin", {"time": day_range}, ["name", "employee_name", "log_type", "time"], order_by="time desc", limit=6)

	# requests waiting for approval (read-only list; the form handles approval)
	pending = []
	for dt, filters, extra in (
		("Attendance Request", {"docstatus": 0}, ["reason", "from_date", "to_date"]),
		("Shift Request", {"docstatus": 0, "status": "Draft"}, ["shift_type", "from_date", "to_date"]),
	):
		for r in c.rows(dt, filters, ["name", "employee", "employee_name", "department", "creation", *extra], limit=5) or []:
			kind = _("Attendance Request") if dt == "Attendance Request" else (r.get("shift_type") or _("Shift Request"))
			pending.append(
				{
					"doctype": dt,
					"name": r.name,
					"title": r.get("employee_name") or r.get("employee"),
					"sub": " • ".join(x for x in [kind, c.short(r.get("department"))] if x),
					"details": " ".join(
						x
						for x in [
							_(r.reason) if r.get("reason") else "",
							f"{frappe.format(r.get('from_date'), 'Date')} – {frappe.format(r.get('to_date'), 'Date')}",
						]
						if x
					),
					"date": str(r.creation),
				}
			)
	pending.sort(key=lambda x: x["date"], reverse=True)
	pending_total = (c.count("Attendance Request", {"docstatus": 0}) or 0) + (c.count("Shift Request", {"docstatus": 0, "status": "Draft"}) or 0)

	return {
		"today": str(now),
		"kpis": {
			"present": present if today is not None else None,
			"present_pct": round(present * 100.0 / active, 1) if active and today is not None else None,
			"absent": today_count.get("Absent", 0) if today is not None else None,
			"on_leave": today_count.get("On Leave", 0) if today is not None else None,
			"late": sum(1 for r in today or [] if r.get("late_entry")) if today is not None else None,
			"early": sum(1 for r in today or [] if r.get("early_exit")) if today is not None else None,
			"unmarked": max((active or 0) - len(today or []), 0) if today is not None and active is not None else None,
			"checkins_today": c.count("Employee Checkin", {"time": day_range}),
			"pending": pending_total,
		},
		"charts": {
			"trend": {
				"labels": [d.strftime("%d %b") for d in days],
				"datasets": [
					{"name": _("Present"), "values": p14},
					{"name": _("On Leave"), "values": l14},
					{"name": _("Absent"), "values": a14},
				],
			}
			if att14 is not None
			else None,
			"today": c.top(dict(today_count), 6) if today else None,
			"rate": rate,
			"late": {"labels": [d.strftime("%d %b") for d in days], "datasets": [{"name": _("Late entries"), "values": late14}]}
			if att14 is not None
			else None,
			"shifts": c.top(c.group_count(shifts, "shift_type", _("Not Set")), 6) if shifts is not None else None,
		},
		"checkins": [
			{
				"doctype": "Employee Checkin",
				"name": r.name,
				"title": r.get("employee_name") or r.name,
				"sub": get_datetime(r.time).strftime("%I:%M %p") if r.get("time") else "",
				"chip": _(r.get("log_type") or "—"),
				"tone": "teal" if r.get("log_type") == "IN" else "navy",
			}
			for r in checkins or []
		],
		"pending": pending[:6],
		"pending_total": pending_total,
	}
