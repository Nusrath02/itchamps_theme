"""Shared READ-ONLY helpers for the ITChamps module dashboards.

Rules followed by every helper:
- reads only, through frappe.get_list, so the logged-in user's permissions apply
- returns None when the user cannot read a doctype (the UI then shows "—")
- asks only for fields that exist on this site (so a renamed field can't break a dashboard)
- live data only, no sample data
"""

from collections import Counter, defaultdict

import frappe
from frappe import _
from frappe.utils import add_months, flt, get_first_day, get_last_day, getdate, today

# fields every doctype has, safe to request without a meta check
STANDARD_FIELDS = {"name", "creation", "modified", "owner", "docstatus", "parent", "parenttype", "parentfield"}


def can_read(doctype):
	"""True if the doctype exists and the current user may read it."""
	return bool(frappe.db.exists("DocType", doctype)) and frappe.has_permission(doctype, "read")


def existing_fields(doctype, wanted):
	"""Keep only the fields that exist on this site's version of the doctype."""
	meta = frappe.get_meta(doctype)
	return [f for f in wanted if f in STANDARD_FIELDS or meta.has_field(f)]


def count(doctype, filters):
	"""Number of documents the current user may read (None = no access)."""
	if not can_read(doctype):
		return None
	return len(frappe.get_list(doctype, filters=filters, pluck="name", limit_page_length=0))


def rows(doctype, filters, fields, order_by="creation desc", limit=0):
	"""Rows the current user may read (None = no access)."""
	if not can_read(doctype):
		return None
	return frappe.get_list(
		doctype,
		filters=filters,
		fields=existing_fields(doctype, fields),
		order_by=order_by,
		limit_page_length=limit,
	)


def child_rows(child_doctype, parent_doctype, parent_names, fields, parentfield=None):
	"""Child-table rows of parents the user could already read (parent_names come from rows())."""
	if not parent_names or not frappe.db.exists("DocType", child_doctype):
		return []
	filters = {"parent": ["in", parent_names], "parenttype": parent_doctype}
	if parentfield:
		filters["parentfield"] = parentfield
	return frappe.get_all(child_doctype, filters=filters, fields=existing_fields(child_doctype, fields))


# ---------------------------------------------------------------------------
# dates
# ---------------------------------------------------------------------------
def now_date():
	return getdate(today())


def months_arg(months):
	"""Only 6 or 12 months are allowed."""
	return 12 if str(months) == "12" else 6


def month_starts(now, months):
	return [get_first_day(add_months(now, -i)) for i in range(months - 1, -1, -1)]


def month_labels(starts):
	"""'Jul 26', 'Aug', 'Sep' … year only on the first bar and on January."""
	return [d.strftime("%b %y") if (i == 0 or d.month == 1) else d.strftime("%b") for i, d in enumerate(starts)]


def window(starts):
	"""Filter value covering all the given months."""
	return ["between", [starts[0], get_last_day(starts[-1])]]


def year_bounds(now):
	return getdate(f"{now.year}-01-01"), getdate(f"{now.year}-12-31")


def bucket(starts, value):
	"""Index of the month a date falls in, or None."""
	if not value:
		return None
	d = getdate(value)
	for i, start in enumerate(starts):
		if start <= d <= get_last_day(start):
			return i
	return None


# ---------------------------------------------------------------------------
# grouping (all on rows that are already permission-filtered)
# ---------------------------------------------------------------------------
def short(name):
	"""'Finance - ITC' -> 'Finance' (drop the company abbreviation)."""
	return name.rsplit(" - ", 1)[0] if name and " - " in name else name


def top(pairs, n=7):
	"""{label: value} -> {"labels", "values"}, biggest first, the rest folded into 'Others'."""
	items = sorted(pairs.items(), key=lambda kv: (-kv[1], str(kv[0])))
	head, rest = items[:n], sum(v for _k, v in items[n:])
	if rest:
		head.append((_("Others"), rest))
	return {"labels": [k for k, _v in head], "values": [round(v, 2) for _k, v in head]}


def group_count(rs, key, default=None):
	return Counter((r.get(key) or default) for r in rs or [])


def group_sum(rs, key, value, default=None):
	out = defaultdict(float)
	for r in rs or []:
		out[r.get(key) or default] += flt(r.get(value))
	return out


def monthly(rs, starts, date_field, value_field=None):
	"""Per-month count (or sum of value_field)."""
	vals = [0] * len(starts)
	for r in rs or []:
		i = bucket(starts, r.get(date_field))
		if i is not None:
			vals[i] += flt(r.get(value_field)) if value_field else 1
	return [round(v, 2) for v in vals]


def company_currency():
	company = frappe.defaults.get_user_default("Company") or frappe.defaults.get_global_default("company")
	if company:
		cur = frappe.get_cached_value("Company", company, "default_currency")
		if cur:
			return cur
	return frappe.defaults.get_global_default("currency") or "INR"
