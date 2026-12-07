// =====================================================================
// ITChamps Desk — entry bundle (built by esbuild on deploy)
//   theme.js  = ITChamps chart colours for every Desk chart
//   core.js   = shared dashboard engine
//   home.js   = HR home on /desk (in place of the app icons)
//   one file per HR module, each with its own read-only Python file
//   in itchamps_theme/dashboards/
// =====================================================================
import "./dashboards/theme.js";
import "./dashboards/core.js";
import "./dashboards/home.js";
import "./dashboards/hr_setup.js";
import "./dashboards/shift_attendance.js";
import "./dashboards/leaves.js";
import "./dashboards/expenses.js";
import "./dashboards/payroll.js";
import "./dashboards/performance.js";
import "./dashboards/tenure.js";
import "./dashboards/recruitment.js";
import "./dashboards/tax_benefits.js";
