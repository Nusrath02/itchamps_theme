"""Performance module dashboard (replaces the Performance workspace body). READ-ONLY, live data."""

import frappe
from frappe import _
from frappe.utils import flt

from itchamps_theme.dashboards import common as c

SCORE_BANDS = [(0, 1, "0–1"), (1, 2, "1–2"), (2, 3, "2–3"), (3, 4, "3–4"), (4, 5.01, "4–5")]


@frappe.whitelist()
def get_dashboard(months=6):
	months = c.months_arg(months)
	now = c.now_date()
	starts = c.month_starts(now, months)

	cycles = c.rows("Appraisal Cycle", {}, ["name", "cycle_name", "status", "start_date", "end_date"], order_by="start_date desc", limit=5)
	current = next((x for x in cycles or [] if x.get("status") == "In Progress"), (cycles or [None])[0])
	af = {"appraisal_cycle": current.name} if current else {}
	appraisals = c.rows("Appraisal", {**af, "docstatus": ["!=", 2]}, ["name", "employee_name", "department", "docstatus", "final_score", "modified"]) if current else []
	goals = c.rows("Goal", af, ["status", "progress"]) if current else []
	feedback = c.rows("Employee Performance Feedback", {"docstatus": 1, "added_on": c.window(starts)}, ["added_on"])

	scored = [flt(a.get("final_score")) for a in appraisals or [] if a.get("final_score")]
	bands = {label: 0 for _lo, _hi, label in SCORE_BANDS}
	for s in scored:
		for lo, hi, label in SCORE_BANDS:
			if lo <= s < hi:
				bands[label] += 1
				break
	drafts = [a for a in appraisals or [] if a.docstatus == 0]
	submitted = len(appraisals or []) - len(drafts)

	return {
		"cycle": {"name": current.name, "title": current.get("cycle_name") or current.name, "status": current.get("status")} if current else None,
		"kpis": {
			"appraisals": len(appraisals) if appraisals is not None else None,
			"submitted": submitted,
			"draft": len(drafts),
			"avg_score": round(sum(scored) / len(scored), 2) if scored else None,
			"goals": len(goals) if goals is not None else None,
			"goals_done": len([g for g in goals or [] if g.get("status") == "Completed"]),
			"goal_progress": round(sum(flt(g.get("progress")) for g in goals) / len(goals), 1) if goals else None,
			"cycles_active": len([x for x in cycles or [] if x.get("status") == "In Progress"]) if cycles is not None else None,
		},
		"charts": {
			"appraisal_status": {"labels": [_("Submitted"), _("Draft")], "values": [submitted, len(drafts)]} if appraisals else None,
			"scores": {"labels": list(bands.keys()), "values": list(bands.values())},
			"goal_status": c.top(c.group_count(goals, "status", _("Pending")), 5) if goals is not None else None,
			"feedback": {"labels": c.month_labels(starts), "datasets": [{"name": _("Feedback given"), "values": c.monthly(feedback, starts, "added_on")}]}
			if feedback is not None
			else None,
		},
		"drafts": [
			{"doctype": "Appraisal", "name": a.name, "title": a.get("employee_name") or a.name, "sub": c.short(a.get("department")) or "", "chip": _("Draft"), "tone": "amber"}
			for a in sorted(drafts, key=lambda a: str(a.modified), reverse=True)[:6]
		],
		"cycles": [
			{
				"doctype": "Appraisal Cycle",
				"name": x.name,
				"title": x.get("cycle_name") or x.name,
				"sub": f"{frappe.format(x.get('start_date'), 'Date')} – {frappe.format(x.get('end_date'), 'Date')}",
				"chip": _(x.get("status") or ""),
				"tone": "teal" if x.get("status") == "In Progress" else "navy",
			}
			for x in cycles or []
		],
	}
