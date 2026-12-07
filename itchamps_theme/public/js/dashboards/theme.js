// =====================================================================
// ITChamps chart colours for the whole Desk.
// Frappe v16 gives every chart that names no colours of its own the palette
// from frappe.utils.get_chart_palette() (workspace charts, dashboard charts,
// report charts). Returning the ITChamps palette here recolours all of them;
// charts that set their own colours keep them. Colours only — no data.
// =====================================================================

const ITC_CHART_PALETTE = [
	"#008bb1", // ITChamps teal
	"#1b374c", // navy
	"#33b5d6", // light teal
	"#d97706", // amber
	"#5b7f95", // slate
	"#7fd0e3", // pale teal
	"#b45309", // brown
	"#9aa9b5", // grey
	"#dc2626", // red
	"#f4cd80", // pale amber
];

if (window.frappe && frappe.utils) {
	frappe.utils.get_chart_palette = () => ITC_CHART_PALETTE.slice();
}
