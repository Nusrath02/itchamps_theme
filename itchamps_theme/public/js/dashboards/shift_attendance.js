// =====================================================================
// Shift & Attendance module dashboard  (server: itchamps_theme/dashboards/shift_attendance.py)
// Read-only: today's attendance, 14-day trend, monthly rate, shifts, requests.
// =====================================================================

itcDash.register({
	workspace: "Shift & Attendance",
	method: "itchamps_theme.dashboards.shift_attendance.get_dashboard",
	title: __("Shift & Attendance"),
	subtitle: __("Who is in today, trends and shift coverage"),
	actions: [
		{ doctype: "Attendance", label: __("Mark Attendance"), icon: "check", primary: true },
		{ doctype: "Shift Assignment", label: __("Assign Shift"), icon: "clock" },
	],

	layout(d, h, m) {
		const k = d.kpis || {};
		const today = { attendance_date: d.today };
		const pendingFilters = { docstatus: 0 };
		return `
			<section class="itc-kpis">
				${h.kpi({ label: __("Present Today"), icon: "check", value: h.num(k.present), list: "Attendance", filters: today,
					chip: k.present_pct === null || k.present_pct === undefined ? null : `${k.present_pct}%`,
					foot: `<span>${__("Late")} <b>${h.num(k.late)}</b></span><span>${__("Early exit")} <b>${h.num(k.early)}</b></span>` })}
				${h.kpi({ label: __("Absent / On Leave"), icon: "users", tone: "amber", value: `${h.num(k.absent)} <small class="itc-kpi-small">/ ${h.num(k.on_leave)}</small>`,
					list: "Attendance", filters: today,
					foot: `<span>${__("Not marked yet")}</span><b>${h.num(k.unmarked)}</b>` })}
				${h.kpi({ label: __("Check-ins Today"), icon: "clock", tone: "navy", value: h.num(k.checkins_today), list: "Employee Checkin",
					foot: `<span>${__("Latest listed below")}</span><b></b>` })}
				${h.kpi({ label: __("Requests Waiting"), icon: "inbox", tone: "amber", value: h.num(k.pending), list: "Attendance Request", filters: pendingFilters,
					chip: k.pending ? __("Action needed") : k.pending === 0 ? __("All clear") : null, chipTone: k.pending ? "amber" : "green",
					foot: `<span>${__("Attendance + shift requests")}</span><b>${h.num(k.pending)}</b>` })}
			</section>

			<section class="itc-grid itc-grid-2-1">
				${h.card(__("Attendance — Last 14 Days"), __("Present, on leave and absent each day"), h.chartSlot("trend"))}
				${h.card(__("Today's Status"), __("Attendance marked today"), h.chartSlot("today"))}
			</section>

			<section class="itc-grid itc-grid-2-1">
				${h.card(__("Monthly Attendance Rate"), __("Share of records marked present"), h.chartSlot("rate"),
					`<span class="itc-card-meta">${h.esc(__("Last {0} months", [m.months]))}</span>`)}
				${h.card(__("Active Shifts"), __("Employees per shift type"), h.chartSlot("shifts"))}
			</section>

			<section class="itc-grid itc-grid-2-1">
				<div class="itc-card">
					<div class="itc-card-head itc-pad-x">
						<div><h3 class="itc-card-title">${__("Pending Requests")}</h3>
						<p class="itc-card-sub">${__("Attendance and shift requests — open one to approve or reject it")}</p></div>
						<span class="itc-chip itc-tone-amber">${h.esc(__("{0} waiting", [d.pending_total || 0]))}</span>
					</div>
					${m.pendingTable(d.pending, d.pending_total, "Attendance Request", pendingFilters)}
				</div>
				${h.card(__("Latest Check-ins"), __("Today"), h.rows(d.checkins, __("No check-ins recorded today.")))}
			</section>

			${h.card(__("Late Entries — Last 14 Days"), __("Attendance records flagged late"), h.chartSlot("late"))}

			${m.linksCard("Shift & Attendance")}`;
	},

	charts(root, d, m) {
		const c = d.charts || {};
		m.draw(root, "trend", c.trend, { type: "bar", stacked: true, colors: ["#008bb1", "#1b374c", "#d97706"], empty: __("No attendance marked in the last 14 days.") });
		m.draw(root, "today", c.today, { type: "donut", centerLabel: __("Marked"), empty: __("No attendance marked today yet.") });
		m.draw(root, "rate", c.rate, { type: "line", colors: ["#008bb1"], empty: __("No attendance in this period.") });
		m.draw(root, "shifts", c.shifts, { type: "hbar", empty: __("No active shift assignments.") });
		m.draw(root, "late", c.late, { type: "bar", colors: ["#d97706"], height: 220, empty: __("No late entries in the last 14 days.") });
	},
});
