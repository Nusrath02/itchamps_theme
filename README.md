# ITChamps Theme

Frappe v16 custom app for the ITChamps Desk theme. **UI only — no data changes.**
Desk (`/desk`) only; website and portal pages are not touched.

## What it does now (colour theme)

One stylesheet, `itchamps_theme/public/css/itchamps_desk.bundle.css`:

- ITChamps colours: teal `#008BB1`, navy `#1B374C`, sidebar gradient `#0A8A9F → #16B6CF`
- Module sidebar and dock in the teal gradient, active item as a white pill
- Primary buttons, links, checkboxes, radios, focus rings, form tabs
- Status badges (blue family → teal) and workspace cards
- Dropdown menus, autocomplete lists, select popups and Ctrl+K: highlighted row in teal
- Light and dark mode

Fonts and layout are Frappe's own.

## Module dashboards

Shared engine `public/js/dashboards/core.js`, one JS file per module in `public/js/dashboards/`
and one read-only Python file per module in `itchamps_theme/dashboards/`.
On a module's Home page (`/desk/<module>`) the dashboard replaces Frappe's workspace content;
workspace Edit mode shows Frappe's content again.

Built: HR Setup, Shift & Attendance, Leaves, Expenses, Payroll, Performance, Tenure,
Recruitment, Tax & Benefits — plus an HR home on `/desk` in place of Frappe's app icons
(Frappe's top bar stays; an "Apps" card opens Frappe's own app folders).

## Chart colours

`public/js/dashboards/theme.js` returns the ITChamps palette from
`frappe.utils.get_chart_palette()`, so every Desk chart that sets no colours of its
own (workspace, dashboard and report charts) uses ITChamps colours.

## Rules

- UI only: the app never creates, edits, submits or deletes any document.
- Dashboards (later) use live data only, through read-only, permission-checked queries. No sample data.
