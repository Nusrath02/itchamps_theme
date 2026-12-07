app_name = "itchamps_theme"
app_title = "ITChamps Theme"
app_publisher = "ITChamps Software Private Limited"
app_description = "ITChamps theme for the Frappe v16 Desk (UI only, no data changes)"
app_email = "nusrath.s@itchamps.com"
app_license = "mit"

# ------------------------------------------------------------------
# Desk only. Website / portal pages are not affected (no web_include_*).
# *.bundle.css files are built by esbuild on Frappe Cloud deploy, so the
# file names get a hash and no manual cache-busting is needed.
# ------------------------------------------------------------------
app_include_css = ["itchamps_desk.bundle.css"]
