app_name = "itchamps_theme"
app_title = "ITChamps Theme"
app_publisher = "ITChamps Software Private Limited"
app_description = "ITChamps theme for the Frappe v16 Desk (UI only, no data changes)"
app_email = "nusrath.s@itchamps.com"
app_license = "mit"

# Module dashboards read HRMS doctypes (Expense Claim, Employee Advance …)
required_apps = ["frappe", "hrms"]

# ------------------------------------------------------------------
# Desk only. Website / portal pages are not affected (no web_include_*).
# *.bundle.* files are built by esbuild on Frappe Cloud deploy, so the
# file names get a hash and no manual cache-busting is needed.
# ------------------------------------------------------------------
app_include_css = ["itchamps_desk.bundle.css", "itchamps_dashboards.bundle.css"]
app_include_js = ["itchamps_dashboards.bundle.js"]
