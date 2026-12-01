// HR Setup — People overview. Read-only: Employee + approved Leave Applications, as the user is allowed to see them.
(() => {
	const ITC = (window.itcDash = window.itcDash || { modules: {} });

	ITC.modules["HR Setup"] = async () => {
		const { fmt, pct, d, ymd } = ITC.util;
		const today = frappe.datetime.get_today();
		const todayObj = d(today);
		const yearStart = frappe.datetime.year_start();
		const in30 = ymd(new Date(todayObj.getFullYear(), todayObj.getMonth(), todayObj.getDate() + 30));
		const ago30 = frappe.datetime.add_days(today, -30);

		const [emps, onLeave] = await Promise.all([
			ITC.list("Employee", {
				fields: ["name", "employee_name", "image", "status", "department", "designation", "employment_type", "gender", "date_of_joining", "relieving_date", "date_of_birth"],
			}),
			ITC.safeList("Leave Application", {
				fields: ["employee", "employee_name", "leave_type", "to_date"],
				filters: [["status", "=", "Approved"], ["docstatus", "=", 1], ["from_date", "<=", today], ["to_date", ">=", today]],
			}),
		]);

		const active = emps.filter((e) => e.status === "Active");
		const left = emps.filter((e) => e.status === "Left" && e.relieving_date);

		// Headcount at the end of each of the last 12 months, rebuilt from joining / relieving dates
		const months = ITC.months(12);
		const headcount = months.map((m) =>
			emps.filter((e) => e.date_of_joining && e.date_of_joining <= m.end && (!e.relieving_date || e.relieving_date > m.end)).length
		);
		const joinsPerMonth = months.map((m) => emps.filter((e) => e.date_of_joining >= m.start && e.date_of_joining <= m.end).length);
		const exitsPerMonth = months.map((m) => left.filter((e) => e.relieving_date >= m.start && e.relieving_date <= m.end).length);

		const joined30 = active.filter((e) => e.date_of_joining && e.date_of_joining >= ago30).length;
		const exitsYear = left.filter((e) => e.relieving_date >= yearStart).length;
		const attrition = pct(exitsYear, active.length + exitsYear);
		const tenures = active.filter((e) => e.date_of_joining).map((e) => (todayObj - d(e.date_of_joining)) / 31557600000);
		const avgTenure = tenures.length ? (tenures.reduce((s, t) => s + t, 0) / tenures.length).toFixed(1) : "0";

		// Upcoming birthdays and work anniversaries (next 30 days)
		const nextDate = (src) => {
			const s = d(src);
			let n = new Date(todayObj.getFullYear(), s.getMonth(), s.getDate());
			if (ymd(n) < today) n = new Date(todayObj.getFullYear() + 1, s.getMonth(), s.getDate());
			return n;
		};
		const events = [];
		active.forEach((e) => {
			if (e.date_of_birth) {
				const n = nextDate(e.date_of_birth);
				if (ymd(n) <= in30) events.push({ e, when: n, kind: "birthday" });
			}
			if (e.date_of_joining && e.date_of_joining < today) {
				const n = nextDate(e.date_of_joining);
				const years = n.getFullYear() - d(e.date_of_joining).getFullYear();
				if (years >= 1 && ymd(n) <= in30) events.push({ e, when: n, kind: "anniversary", years });
			}
		});
		events.sort((a, b) => a.when - b.when);
		const whenLabel = (dt) => (ymd(dt) === today ? __("Today") : dt.toLocaleDateString("en-IN", { day: "numeric", month: "short" }));

		const celebrations = events.length
			? events.slice(0, 6).map((x) => ITC.person({
				name: x.e.employee_name, image: x.e.image,
				meta: x.kind === "birthday" ? __("Birthday") : __("{0} year work anniversary", [x.years]),
				badge: whenLabel(x.when), badgeTone: x.kind === "birthday" ? "amber" : "teal",
				route: `/desk/employee/${encodeURIComponent(x.e.name)}`,
			})).join("")
			: ITC.empty(__("No birthdays or anniversaries in the next 30 days"));

		const leaveToday = onLeave.length
			? onLeave.slice(0, 6).map((l) => ITC.person({
				name: l.employee_name, meta: l.leave_type,
				badge: l.to_date === today ? __("Back tomorrow") : __("Till {0}", [d(l.to_date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })]),
				badgeTone: "navy", route: `/desk/employee/${encodeURIComponent(l.employee)}`,
			})).join("")
			: ITC.empty(__("Everyone is in today"));

		const newest = active.filter((e) => e.date_of_joining).sort((a, b) => (a.date_of_joining < b.date_of_joining ? 1 : -1)).slice(0, 5);
		const joiners = newest.length
			? newest.map((e) => ITC.person({
				name: e.employee_name, image: e.image,
				meta: [e.designation, e.department].filter(Boolean).join(" · "),
				badge: d(e.date_of_joining).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "2-digit" }),
				route: `/desk/employee/${encodeURIComponent(e.name)}`,
			})).join("")
			: ITC.empty(__("No employees yet"));

		const byDept = ITC.topN(ITC.groupCount(active, "department"), 7);
		const byType = ITC.topN(ITC.groupCount(active, "employment_type"), 5);
		const byGender = ITC.groupCount(active, "gender");

		const html = `
			${ITC.hero({
				title: __("People overview"),
				subtitle: __("Headcount, movement and workforce mix across ITChamps, live from your employee records."),
				actions: [
					{ label: __("Add Employee"), route: "/desk/employee/new", icon: "plus" },
					{ label: __("Employees"), route: "/desk/employee?status=Active", icon: "users" },
					{ label: __("Org Chart"), route: "/desk/organizational-chart", icon: "git-fork" },
				],
			})}
			<div class="itc-kpis">
				${ITC.kpi({ label: __("Active headcount"), value: active.length, hint: ((n) => (n === 1 ? __("1 department") : __("{0} departments", [n])))(new Set(active.map((e) => e.department).filter(Boolean)).size), icon: "users", tone: "teal", trend: headcount, route: "/desk/employee?status=Active" })}
				${ITC.kpi({ label: __("New joiners"), value: joined30, hint: __("Last 30 days"), icon: "user-plus", tone: "green", trend: joinsPerMonth, route: "/desk/employee?status=Active" })}
				${ITC.kpi({ label: __("Exits this year"), value: exitsYear, hint: __("{0}% attrition", [attrition]), hintTone: exitsYear ? "amber" : "muted", icon: "log-out", tone: "amber", trend: exitsPerMonth, route: "/desk/employee?status=Left" })}
				${ITC.kpi({ label: __("Average tenure"), value: avgTenure, suffix: ` ${__("yrs")}`, hint: __("Active employees"), icon: "clock", tone: "navy" })}
			</div>
			<div class="itc-row itc-row-2-1">
				${ITC.card({ title: __("Headcount trend"), subtitle: __("Employees on the rolls at each month end, with joiners and exits"), body: ITC.chartSlot("trend", 260) })}
				${ITC.card({ title: __("Workforce mix"), subtitle: __("Active employees by employment type"), body: ITC.chartSlot("mix", 200) + (byGender.length ? `<div class="itc-subhead">${__("Gender")}</div>${ITC.split(byGender)}` : "") })}
			</div>
			<div class="itc-row itc-row-3">
				${ITC.card({ title: __("On leave today"), subtitle: __("{0} employees", [fmt(onLeave.length)]), body: `<div class="itc-people">${leaveToday}</div>`, link: { label: __("Leaves"), route: "/desk/leaves" } })}
				${ITC.card({ title: __("Celebrations"), subtitle: __("Birthdays and work anniversaries, next 30 days"), body: `<div class="itc-people">${celebrations}</div>` })}
				${ITC.card({ title: __("Newest joiners"), subtitle: __("Most recent additions to the team"), body: `<div class="itc-people">${joiners}</div>`, link: { label: __("All employees"), route: "/desk/employee?status=Active" } })}
			</div>
			${ITC.card({ title: __("Headcount by department"), subtitle: __("Active employees in each department"), body: ITC.bars(byDept, active.length), link: { label: __("Departments"), route: "/desk/department" } })}
		`;

		return {
			html,
			charts: [
				{
					id: "trend",
					options: {
						type: "axis-mixed",
						data: {
							labels: months.map((m) => m.label),
							datasets: [
								{ name: __("Headcount"), type: "line", values: headcount },
								{ name: __("Joiners"), type: "bar", values: joinsPerMonth },
								{ name: __("Exits"), type: "bar", values: exitsPerMonth },
							],
						},
						colors: ["#008bb1", "#1b374c", "#b45309"],
						lineOptions: { regionFill: 1, hideDots: 0, dotSize: 4 },
						barOptions: { spaceRatio: 0.6 },
						axisOptions: { xIsSeries: 1 },
					},
				},
				{
					id: "mix",
					options: {
						type: "donut",
						data: { labels: byType.map((t) => t.label), datasets: [{ values: byType.map((t) => t.value) }] },
					},
				},
			],
		};
	};
})();
