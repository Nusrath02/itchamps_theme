# ITChamps Theme

ITChamps colour theme for the Frappe v16 Desk (`/desk`), modelled on the iEmpPower ESS portal.

**UI only.** CSS plus one display-only JS file. No DocTypes, fixtures, patches, custom fields or data changes. Fonts and layout are unchanged. Website and portal pages are not affected.

## What it changes
- Teal gradient module sidebar and dock (`#0B7C90 → #108896 → #1296AD`), white active pill, ITChamps logo tile
- Primary buttons in ITChamps teal `#008BB1` (hover `#007396`)
- Status badges: blue → teal, green → `#15803D`, orange/yellow → amber `#B45309`, red → `#B91C1C`
- Headings in IISc navy `#1B374C`, list row hover in teal tint `#E6F4F8`

## Install (Frappe Cloud)
1. Bench group → Apps → Add app → from GitHub → `Nusrath02/itchamps_theme` (branch `main`)
2. Deploy the bench, then Site → Apps → Install `itchamps_theme`
3. Hard refresh the desk (Ctrl+Shift+R)

To remove: uninstall the app. No data to clean up.
