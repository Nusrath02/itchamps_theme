app_name = "itchamps_theme"
app_title = "ITChamps Theme"
app_publisher = "ITChamps Software Private Limited"
app_description = "ITChamps theme for the Frappe v16 Desk and Frappe CRM (UI only, no data changes)"
app_email = "nusrath.s@itchamps.com"
app_license = "mit"

# Module dashboards read HRMS doctypes (Expense Claim, Employee Advance …)
required_apps = ["frappe", "hrms"]

# ------------------------------------------------------------------
# Desk. Website / portal pages are not affected (no web_include_*).
# *.bundle.* files are built by esbuild on Frappe Cloud deploy, so the
# file names get a hash and no manual cache-busting is needed.
# ------------------------------------------------------------------
app_include_css = ["itchamps_desk.bundle.css", "itchamps_dashboards.bundle.css"]
app_include_js = ["itchamps_dashboards.bundle.js"]

# ------------------------------------------------------------------
# Frappe CRM (/crm). CRM has its own front end and ignores app_include_*,
# so this hook adds itchamps_crm.bundle.css to its pages. It does nothing
# on other pages, or when CRM is not installed.
# ------------------------------------------------------------------
after_request = ["itchamps_theme.crm.add_theme"]
