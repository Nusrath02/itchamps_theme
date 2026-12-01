// HR Setup dashboard — People & Organisation. Read-only (Employee list as the user is allowed to see it).
(() => {
	const ITC = (window.itcDash = window.itcDash || { modules: {} });

	ITC.modules["HR Setup"] = async () => {
		const rows = await ITC.list("Employee", {
			fields: ["status", "department", "designation", "employment_type", "date_of_joining", "relieving_date"],
		});
		const monthStart = ITC.monthStart();
		const yearStart = ITC.yearStart();

		const active = rows.filter((r) => r.status === "Active");
		const joinedMonth = active.filter((r) => r.date_of_joining && r.date_of_joining >= monthStart).length;
		const exitsYear = rows.filter((r) => r.relieving_date && r.relieving_date >= yearStart && r.status === "Left").length;
		const departments = new Set(active.map((r) => r.department).filter(Boolean)).size;
		const designations = new Set(active.map((r) => r.designation).filter(Boolean)).size;
		const attrition = ITC.util.pct(exitsYear, active.length + exitsYear);

		const byDept = ITC.topN(ITC.groupCount(active, "department"), 7);
		const byType = ITC.topN(ITC.groupCount(active, "employment_type"), 5);

		return `
			${ITC.hero({
				title: __("People & Organisation"),
				subtitle: __("Headcount, structure and workforce mix across ITChamps"),
				actions: [
					{ label: __("Add Employee"), route: "/desk/employee/new", icon: "plus" },
					{ label: __("Department"), route: "/desk/department", icon: "layout-grid" },
					{ label: __("Designation"), route: "/desk/designation", icon: "file" },
				],
			})}
			<div class="itc-stats">
				${ITC.stat({ label: __("Active staff"), value: active.length, pill: joinedMonth ? `+${joinedMonth} ${__("this month")}` : "", icon: "users", tone: "teal", footLabel: __("Departments"), footValue: departments, route: "/desk/employee?status=Active" })}
				${ITC.stat({ label: __("Designations"), value: designations, icon: "file", tone: "navy", footLabel: __("In use by active staff"), route: "/desk/designation" })}
				${ITC.stat({ label: __("Exits this year"), value: exitsYear, pill: exitsYear ? `${attrition}% ${__("attrition")}` : "", pillTone: "amber", icon: "arrow-right", tone: "amber", footLabel: __("Status Left, relieved this year"), route: "/desk/employee?status=Left" })}
				${ITC.stat({ label: __("Joined this month"), value: joinedMonth, icon: "plus", tone: "green", footLabel: __("New staff onboarded"), route: "/desk/employee?status=Active" })}
			</div>
			<div class="itc-grid">
				${ITC.bars({ title: __("Headcount by Department"), subtitle: __("Active staff in each department"), items: byDept, total: active.length })}
				${ITC.donut({ title: __("Workforce Mix"), subtitle: __("Active staff by employment type"), items: byType })}
			</div>`;
	};
})();
