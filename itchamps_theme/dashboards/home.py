"""HR home on /desk (replaces Frappe's app-icon grid). READ-ONLY, live data."""

from collections import defaultdict

import frappe
from frappe import _
from frappe.utils import add_days, date_diff, flt, fmt_money, getdate, strip_html

from itchamps_theme.dashboards import common as c

# requests waiting for approval: doctype -> (label, filters, extra fields)
PENDING = {
	"Leave Application": (_("Leave"), {"status": "Open", "docstatus": 0}, ["leave_type", "from_date", "to_date", "total_leave_days"]),
	"Expense Claim": (_("Expense"), {"approval_status": "Draft", "docstatus": 0}, ["total_claimed_amount", "currency"]),
	"Attendance Request": (_("Attendance"), {"docstatus": 0}, ["reason", "from_date", "to_date"]),
	"Shift Request": (_("Shift"), {"status": "Draft", "docstatus": 0}, ["shift_type", "from_date", "to_date"]),
}
PRESENT = ("Present", "Work From Home", "Half Day")


@frappe.whitelist()
def get_dashboard(months=6):
	months = c.months_arg(months)
	now = c.now_date()
	starts = c.month_starts(now, months)
	y_start, y_end = c.year_bounds(now)
	cur = c.company_currency()

	active = c.rows("Employee", {"status": "Active"}, ["department", "employment_type", "gender", "relieving_date"])
	today_att = c.rows("Attendance", {"docstatus": 1, "attendance_date": now}, ["status"])
	att_count = c.group_count(today_att, "status")
	present = sum(att_count.get(s, 0) for s in PRESENT)
	headcount = len(active) if active is not None else None
	year = {"from_date": ["between", [y_start, y_end]], "docstatus": ["!=", 2]}
	month = ["between", [starts[-1], c.window(starts)[1][1]]]
	pending = _pending(now)
	holidays = _holidays(now)
	slips = c.rows("Salary Slip", {"start_date": month}, ["docstatus"])

	return {
		"today": str(now),
		"currency": cur,
		"month_label": starts[-1].strftime("%b %Y"),
		"kpis": {
			"employees": headcount,
			"joined_month": c.count("Employee", {"date_of_joining": month}),
			"relieving": len([e for e in active or [] if e.get("relieving_date") and getdate(e.relieving_date) >= now]) if active is not None else None,
			"left_month": c.count("Employee", {"relieving_date": month}),
			"leaves": c.count("Leave Application", year),
			"leaves_open": c.count("Leave Application", {**year, "status": "Open"}),
			"leaves_approved": c.count("Leave Application", {**year, "status": "Approved"}),
			"leaves_rejected": c.count("Leave Application", {**year, "status": "Rejected"}),
			"on_leave_today": c.count("Leave Application", {"status": "Approved", "docstatus": 1, "from_date": ["<=", now], "to_date": [">=", now]}),
			"present": present if today_att is not None else None,
			"present_pct": round(present * 100.0 / headcount, 1) if headcount and today_att is not None else None,
			"absent": att_count.get("Absent", 0) if today_att is not None else None,
			"att_on_leave": att_count.get("On Leave", 0) if today_att is not None else None,
			"slips": len(slips) if slips is not None else None,
			"slips_draft": len([s for s in slips or [] if s.docstatus == 0]),
			"slips_submitted": len([s for s in slips or [] if s.docstatus == 1]),
			"slips_cancelled": len([s for s in slips or [] if s.docstatus == 2]),
			"pending": pending["total"],
			"holidays_upcoming": len(holidays["next"]) if holidays else None,
			"holidays_month": len([h for h in holidays["next"] if getdate(h["date"]).month == now.month and getdate(h["date"]).year == now.year])
			if holidays
			else None,
		},
		"overview": _overview(),
		"charts": {
			"requests": _requests(starts),
			"departments": c.top({c.short(k) or _("Unassigned"): v for k, v in c.group_count(active, "department").items()}, 8)
			if active is not None
			else None,
			"workforce": c.top(c.group_count(active, "employment_type", _("Not Set")), 5) if active is not None else None,
			"gender": c.top(c.group_count(active, "gender", _("Not Set")), 4) if active is not None else None,
			"attendance": _attendance_14(now),
			"leave_types": _leave_types(y_start, y_end),
			"payroll": _payroll(starts, cur),
			"movement": _movement(starts),
		},
		"pending": pending["items"],
		"pending_total": pending["total"],
		"pending_by": pending["by"],
		"holidays": holidays,
		"celebrations": _celebrations(now),
		"notice": _notice(),
	}


def _overview():
	"""Approved vs total for each request type (all time, not cancelled)."""
	out = []
	for label, dt, approved in (
		(_("Leave Applications"), "Leave Application", {"status": "Approved"}),
		(_("Expense Claims"), "Expense Claim", {"approval_status": "Approved"}),
		(_("Attendance Requests"), "Attendance Request", {"docstatus": 1}),
		(_("Shift Requests"), "Shift Request", {"status": "Approved"}),
	):
		total = c.count(dt, {"docstatus": ["!=", 2]})
		if total is None:
			continue
		ok = c.count(dt, {"docstatus": ["!=", 2], **approved}) or 0
		out.append({"label": label, "doctype": dt, "total": total, "approved": ok, "filters": approved})
	return out


def _requests(starts):
	"""Leave, expense and attendance requests raised each month."""
	datasets = []
	for label, dt, date_field in (
		(_("Leave"), "Leave Application", "from_date"),
		(_("Expense"), "Expense Claim", "posting_date"),
		(_("Attendance"), "Attendance Request", "from_date"),
	):
		rs = c.rows(dt, {"docstatus": ["!=", 2], date_field: c.window(starts)}, [date_field])
		if rs is not None:
			datasets.append({"name": label, "values": c.monthly(rs, starts, date_field)})
	return {"labels": c.month_labels(starts), "datasets": datasets} if datasets else None


def _attendance_14(now):
	since = add_days(now, -13)
	att = c.rows("Attendance", {"docstatus": 1, "attendance_date": ["between", [since, now]]}, ["attendance_date", "status"])
	if att is None:
		return None
	days = [add_days(since, i) for i in range(14)]
	idx = {str(d): i for i, d in enumerate(days)}
	pres, leave, absent = [0] * 14, [0] * 14, [0] * 14
	for r in att:
		i = idx.get(str(r.get("attendance_date")))
		if i is None:
			continue
		if r.status in PRESENT:
			pres[i] += 1
		elif r.status == "On Leave":
			leave[i] += 1
		elif r.status == "Absent":
			absent[i] += 1
	return {
		"labels": [d.strftime("%d %b") for d in days],
		"datasets": [{"name": _("Present"), "values": pres}, {"name": _("On Leave"), "values": leave}, {"name": _("Absent"), "values": absent}],
	}


def _leave_types(y_start, y_end):
	rs = c.rows("Leave Application", {"status": "Approved", "docstatus": 1, "from_date": ["between", [y_start, y_end]]}, ["leave_type", "total_leave_days"])
	if rs is None:
		return None
	days = defaultdict(float)
	for r in rs:
		days[r.get("leave_type") or _("Other")] += flt(r.get("total_leave_days"))
	return c.top(days, 6)


def _payroll(starts, cur):
	slips = c.rows("Salary Slip", {"docstatus": 1, "start_date": c.window(starts)}, ["start_date", "gross_pay", "net_pay"])
	if slips is None:
		return None
	return {
		"labels": c.month_labels(starts),
		"currency": cur,
		"datasets": [
			{"name": _("Gross Pay"), "values": c.monthly(slips, starts, "start_date", "gross_pay")},
			{"name": _("Net Pay"), "values": c.monthly(slips, starts, "start_date", "net_pay")},
		],
		"total_gross": round(sum(flt(s.get("gross_pay")) for s in slips), 2),
	}


def _movement(starts):
	joined = c.rows("Employee", {"date_of_joining": c.window(starts)}, ["date_of_joining"])
	left = c.rows("Employee", {"relieving_date": c.window(starts)}, ["relieving_date"])
	if joined is None or left is None:
		return None
	return {
		"labels": c.month_labels(starts),
		"datasets": [
			{"name": _("Joined"), "values": c.monthly(joined, starts, "date_of_joining")},
			{"name": _("Relieved"), "values": c.monthly(left, starts, "relieving_date")},
		],
	}


def _pending(now, limit=6):
	items, total, by = [], 0, {}
	for dt, (label, filters, extra) in PENDING.items():
		rs = c.rows(dt, filters, ["name", "employee", "employee_name", "department", "creation", *extra])
		if rs is None:
			continue
		by[dt] = len(rs)
		total += len(rs)
		for r in rs[:limit]:
			items.append(
				{
					"doctype": dt,
					"name": r.name,
					"title": r.get("employee_name") or r.get("employee"),
					"sub": " • ".join(x for x in [label, c.short(r.get("department"))] if x),
					"details": _details(dt, r),
					"date": str(r.creation),
				}
			)
	items.sort(key=lambda i: i["date"], reverse=True)
	return {"items": items[:limit], "total": total, "by": by}


def _details(dt, r):
	if dt == "Expense Claim":
		return fmt_money(r.get("total_claimed_amount") or 0, currency=r.get("currency") or c.company_currency())
	dates = f"{frappe.format(r.get('from_date'), 'Date')} – {frappe.format(r.get('to_date'), 'Date')}" if r.get("from_date") else ""
	if dt == "Leave Application":
		return " ".join(x for x in [r.get("leave_type"), dates] if x)
	if dt == "Shift Request":
		return " ".join(x for x in [r.get("shift_type"), dates] if x)
	return " ".join(x for x in [_(r.reason) if r.get("reason") else "", dates] if x)


def _holidays(now):
	"""Next holidays from the company's default holiday list (None if unreadable)."""
	company = frappe.defaults.get_user_default("Company") or frappe.defaults.get_global_default("company")
	hl = frappe.get_cached_value("Company", company, "default_holiday_list") if company else None
	if not hl or not c.can_read("Holiday List"):
		return {"holiday_list": None, "next": []}
	rs = c.child_rows("Holiday", "Holiday List", [hl], ["holiday_date", "description", "weekly_off"])
	upcoming = sorted((r for r in rs if not r.get("weekly_off") and getdate(r.holiday_date) >= now), key=lambda r: getdate(r.holiday_date))[:5]
	return {
		"holiday_list": hl,
		"next": [
			{"date": str(r.holiday_date), "name": strip_html(r.get("description") or "").strip() or _("Holiday"), "days_left": date_diff(r.holiday_date, now)}
			for r in upcoming
		],
	}


def _celebrations(now, days=30):
	"""Birthdays and work anniversaries in the next 30 days (active employees the user may read)."""
	rs = c.rows("Employee", {"status": "Active"}, ["name", "employee_name", "department", "date_of_birth", "date_of_joining"])
	if rs is None:
		return None

	def next_on(d):
		d = getdate(d)
		for year in (now.year, now.year + 1):
			try:
				cand = d.replace(year=year)
			except ValueError:  # 29 Feb
				cand = d.replace(year=year, day=28)
			if cand >= now:
				return cand
		return None

	items = []
	for r in rs:
		for kind, value in (("birthday", r.get("date_of_birth")), ("anniversary", r.get("date_of_joining"))):
			if not value:
				continue
			nxt = next_on(value)
			if not nxt:
				continue
			left = date_diff(nxt, now)
			years = nxt.year - getdate(value).year
			if left > days or (kind == "anniversary" and years < 1):
				continue
			items.append(
				{
					"doctype": "Employee",
					"name": r.name,
					"title": r.get("employee_name") or r.name,
					"sub": " • ".join(
						x for x in [_("Birthday") if kind == "birthday" else _("{0} yr work anniversary").format(years), c.short(r.get("department"))] if x
					),
					"chip": _("Today") if left == 0 else _("Tomorrow") if left == 1 else nxt.strftime("%d %b"),
					"tone": "amber" if left <= 1 else "teal",
					"_sort": left,
				}
			)
	items.sort(key=lambda i: (i["_sort"], i["title"]))
	for i in items:
		i.pop("_sort")
	return items[:6]


def _notice():
	rs = c.rows("Note", {"public": 1}, ["name", "title", "content"], order_by="modified desc", limit=1)
	if not rs:
		return None
	r = rs[0]
	text = strip_html(r.get("content") or "").strip()
	return {"name": r.name, "title": r.get("title"), "text": (text[:180] + "…") if len(text) > 180 else text}
