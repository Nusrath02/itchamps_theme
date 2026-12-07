// =====================================================================
// Recruitment module dashboard  (server: itchamps_theme/dashboards/recruitment.py)
// Read-only: openings, applicant funnel, sources, interviews this week.
// =====================================================================

itcDash.register({
	workspace: "Recruitment",
	method: "itchamps_theme.dashboards.recruitment.get_dashboard",
	title: __("Recruitment"),
	subtitle: __("Open roles, applicant pipeline and interviews"),
	actions: [
		{ doctype: "Job Opening", label: __("New Job Opening"), icon: "plus", primary: true },
		{ doctype: "Job Applicant", label: __("Add Applicant"), icon: "users" },
	],

	layout(d, h, m) {
		const k = d.kpis || {};
		return `
			<section class="itc-kpis">
				${h.kpi({ label: __("Open Positions"), icon: "file", value: h.num(k.openings), list: "Job Opening", filters: { status: "Open" },
					foot: `<span>${__("Planned vacancies")}</span><b>${h.num(k.vacancies)}</b>` })}
				${h.kpi({ label: __("Applicants"), icon: "users", tone: "navy", value: h.num(k.applicants), list: "Job Applicant",
					foot: `<span>${__("Shortlisted")}</span><b>${h.num(k.shortlisted)}</b>` })}
				${h.kpi({ label: __("Interviews This Week"), icon: "calendar", tone: "amber", value: h.num(k.interviews_week), list: "Interview",
					foot: `<span>${__("Next 7 days")}</span><b>${h.num(k.interviews_week)}</b>` })}
				${h.kpi({ label: __("Offers"), icon: "check", value: h.num(k.offers), list: "Job Offer",
					foot: `<span>${__("Accepted")}</span><b>${h.num(k.accepted)}</b>` })}
			</section>

			<section class="itc-grid itc-grid-2-1">
				${h.card(__("Hiring Funnel"), __("Applied → accepted, last {0} months", [m.months]), h.chartSlot("funnel"))}
				${h.card(__("Applicant Sources"), __("Where applicants came from"), h.chartSlot("sources"))}
			</section>

			<section class="itc-grid itc-grid-2-1">
				${h.card(__("Applications by Month"), __("New applicants each month"), h.chartSlot("monthly"),
					`<span class="itc-card-meta">${h.esc(__("Last {0} months", [m.months]))}</span>`)}
				${h.card(__("Vacancies by Department"), __("Open positions"), h.chartSlot("departments"))}
			</section>

			<section class="itc-grid itc-grid-2">
				${h.card(__("Upcoming Interviews"), __("Next 7 days"), h.rows(d.interviews, __("No interviews scheduled this week.")))}
				${h.card(__("Open Positions"), __("With applicants so far"), h.rows(d.openings, __("No open positions.")))}
			</section>

			${m.linksCard("Recruitment")}`;
	},

	charts(root, d, m) {
		const c = d.charts || {};
		m.draw(root, "funnel", c.funnel, { type: "hbar", empty: __("No applicants in this period yet.") });
		m.draw(root, "sources", c.sources, { type: "donut", centerLabel: __("Applicants"), empty: __("No applicants in this period yet.") });
		m.draw(root, "monthly", c.monthly, { type: "line", colors: ["#008bb1"], empty: __("No applicants in this period yet.") });
		m.draw(root, "departments", c.departments, { type: "hbar", empty: __("No open positions.") });
	},
});
