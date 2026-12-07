"""Recruitment module dashboard (replaces the Recruitment workspace body). READ-ONLY, live data."""

import frappe
from frappe import _
from frappe.utils import add_days, getdate

from itchamps_theme.dashboards import common as c


@frappe.whitelist()
def get_dashboard(months=6):
	months = c.months_arg(months)
	now = c.now_date()
	starts = c.month_starts(now, months)
	since = ["between", [f"{starts[0]} 00:00:00", f"{now} 23:59:59"]]

	openings = c.rows("Job Opening", {"status": "Open"}, ["name", "job_title", "department", "designation", "planned_vacancies"])
	applicants = c.rows("Job Applicant", {"creation": since}, ["status", "source", "job_title", "creation"])
	offers = c.rows("Job Offer", {"docstatus": ["!=", 2], "offer_date": c.window(starts)}, ["status"])
	interviews = c.rows(
		"Interview",
		{"docstatus": ["!=", 2], "scheduled_on": ["between", [now, add_days(now, 7)]]},
		["name", "job_applicant", "job_opening", "designation", "scheduled_on", "from_time"],
		order_by="scheduled_on asc",
		limit=6,
	)
	interviewed = c.count("Interview", {"docstatus": ["!=", 2], "scheduled_on": c.window(starts)})

	# applicant names for the interview list (only if the user may read applicants)
	names = {}
	ids = [i.job_applicant for i in interviews or [] if i.get("job_applicant")]
	if ids:
		names = {r.name: r.get("applicant_name") for r in c.rows("Job Applicant", {"name": ["in", ids]}, ["name", "applicant_name"]) or []}

	by_status = c.group_count(applicants, "status", _("Open"))
	offer_status = c.group_count(offers, "status")
	per_opening = c.group_count(applicants, "job_title")

	return {
		"kpis": {
			"openings": len(openings) if openings is not None else None,
			"vacancies": sum(int(o.get("planned_vacancies") or 0) for o in openings or []),
			"applicants": len(applicants) if applicants is not None else None,
			"shortlisted": by_status.get("Shortlisted", 0),
			"interviews_week": len(interviews) if interviews is not None else None,
			"offers": len(offers) if offers is not None else None,
			"accepted": offer_status.get("Accepted", 0),
		},
		"charts": {
			"funnel": {
				"labels": [_("Applied"), _("Shortlisted"), _("Interviewed"), _("Offered"), _("Accepted")],
				"values": [
					len(applicants or []),
					by_status.get("Shortlisted", 0) + by_status.get("Accepted", 0),
					interviewed or 0,
					len(offers or []),
					offer_status.get("Accepted", 0),
				],
			}
			if applicants is not None
			else None,
			"monthly": {"labels": c.month_labels(starts), "datasets": [{"name": _("Applications"), "values": c.monthly(applicants, starts, "creation")}]}
			if applicants is not None
			else None,
			"sources": c.top(c.group_count(applicants, "source", _("Not set")), 6) if applicants is not None else None,
			"departments": c.top({c.short(k) or _("Unassigned"): int(v or 0) for k, v in c.group_sum(openings, "department", "planned_vacancies").items()}, 7)
			if openings is not None
			else None,
		},
		"interviews": [
			{
				"doctype": "Interview",
				"name": i.name,
				"title": names.get(i.get("job_applicant")) or i.get("job_applicant") or i.name,
				"sub": " • ".join(x for x in [i.get("designation") or i.get("job_opening"), str(i.from_time)[:5] if i.get("from_time") else ""] if x),
				"chip": getdate(i.scheduled_on).strftime("%a %d %b"),
				"tone": "teal" if getdate(i.scheduled_on) == now else "navy",
			}
			for i in interviews or []
		],
		"openings": [
			{
				"doctype": "Job Opening",
				"name": o.name,
				"title": o.get("job_title") or o.get("designation") or o.name,
				"sub": " • ".join(x for x in [c.short(o.get("department")), _("{0} vacancies").format(o.planned_vacancies) if o.get("planned_vacancies") else ""] if x),
				"chip": _("{0} applicants").format(per_opening.get(o.name, 0)),
				"tone": "teal",
			}
			for o in (openings or [])[:6]
		],
	}
