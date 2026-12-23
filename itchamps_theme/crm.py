"""Loads the ITChamps colours on Frappe CRM's pages (/crm).

CRM is a separate front end that does not read app_include_css, so its stylesheet
link is added to the page's HTML. Nothing is read from or written to the database.
"""

from frappe.utils import get_assets_json
from frappe.utils.jinja_globals import bundled_asset

STYLESHEET = "itchamps_crm.bundle.css"


def add_theme(response, request):
	"""after_request hook: adds the CRM stylesheet to /crm pages, and leaves every other response alone."""
	if (
		request.method != "GET"
		or request.path.split("/")[1] != "crm"
		or response.status_code != 200
		or response.mimetype != "text/html"
		or STYLESHEET not in get_assets_json()
	):
		return

	head, head_end, body = response.get_data(as_text=True).partition("</head>")
	if head_end:
		link = f'<link rel="stylesheet" href="{bundled_asset(STYLESHEET)}">'
		response.set_data(head + link + head_end + body)
