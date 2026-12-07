// =====================================================================
// Performance module dashboard  (server: itchamps_theme/dashboards/performance.py)
// Read-only: current appraisal cycle, scores, goals, feedback.
// =====================================================================

itcDash.register({
	workspace: "Performance",
	method: "itchamps_theme.dashboards.performance.get_dashboard",
	title: __("Performance"),
	subtitle: __("Appraisal cycle progress, scores and goals"),
	actions: [
		{ doctype: "Appraisal", label: __("New Appraisal"), icon: "plus", primary: true },
		{ doctype: "Goal", label: __("New Goal"), icon: "check" },
	],

	layout(d, h, m) {
		const k = d.kpis || {};
		const cyc = d.cycle;
		const af = cyc ? { appraisal_cycle: cyc.name } : {};
		const cycleMeta = cyc
			? `<span class="itc-chip itc-tone-teal">${h.esc(cyc.title)} · ${h.esc(__(cyc.status || ""))}</span>`
			: `<span class="itc-card-meta">${__("No appraisal cycle yet")}</span>`;
		return `
			<section class="itc-kpis">
				${h.kpi({ label: __("Appraisals"), icon: "file", value: h.num(k.appraisals), list: "Appraisal", filters: af,
					foot: `<span>${__("Submitted")} <b>${h.num(k.submitted)}</b></span><span>${__("Draft")} <b>${h.num(k.draft)}</b></span>` })}
				${h.kpi({ label: __("Average Score"), icon: "report", tone: "navy", value: k.avg_score === null || k.avg_score === undefined ? "—" : `${h.esc(k.avg_score)} <small class="itc-kpi-small">/ 5</small>`,
					list: "Appraisal", filters: af, foot: `<span>${__("Current cycle")}</span><b>${cyc ? h.esc(cyc.title) : "—"}</b>` })}
				${h.kpi({ label: __("Goals"), icon: "check", value: h.num(k.goals), list: "Goal", filters: af,
					foot: `<span>${__("Completed")}</span><b>${h.num(k.goals_done)}</b>` })}
				${h.kpi({ label: __("Goal Progress"), icon: "clock", tone: "amber", value: k.goal_progress === null || k.goal_progress === undefined ? "—" : `${h.esc(k.goal_progress)}%`,
					list: "Appraisal Cycle", foot: `<span>${__("Active cycles")}</span><b>${h.num(k.cycles_active)}</b>` })}
			</section>

			<section class="itc-grid itc-grid-2-1">
				${h.card(__("Score Distribution"), __("Final scores in the current cycle"), h.chartSlot("scores"), cycleMeta)}
				${h.card(__("Appraisal Status"), __("Current cycle"), h.chartSlot("appraisal_status"))}
			</section>

			<section class="itc-grid itc-grid-2-1">
				${h.card(__("Feedback Given"), __("Performance feedback submitted each month"), h.chartSlot("feedback"),
					`<span class="itc-card-meta">${h.esc(__("Last {0} months", [m.months]))}</span>`)}
				${h.card(__("Goal Status"), __("Current cycle"), h.chartSlot("goal_status"))}
			</section>

			<section class="itc-grid itc-grid-2">
				${h.card(__("Draft Appraisals"), __("Not submitted yet"), h.rows(d.drafts, __("No draft appraisals.")))}
				${h.card(__("Appraisal Cycles"), __("Latest cycles"), h.rows(d.cycles, __("No appraisal cycles yet.")))}
			</section>

			${m.linksCard("Performance")}`;
	},

	charts(root, d, m) {
		const c = d.charts || {};
		m.draw(root, "scores", c.scores, { type: "bar", colors: ["#008bb1"], name: __("Appraisals"), empty: __("No scored appraisals in this cycle yet.") });
		m.draw(root, "appraisal_status", c.appraisal_status, { type: "donut", colors: ["#008bb1", "#d97706"], centerLabel: __("Appraisals"), empty: __("No appraisals in this cycle yet.") });
		m.draw(root, "feedback", c.feedback, { type: "line", colors: ["#1b374c"], empty: __("No feedback in this period.") });
		m.draw(root, "goal_status", c.goal_status, { type: "donut", centerLabel: __("Goals"), empty: __("No goals in this cycle yet.") });
	},
});
