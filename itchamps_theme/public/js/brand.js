// ITChamps Desk Theme — display only. Adds the ITChamps logo tile to the top of the module sidebar.
// No API calls, no data reads or writes.
(() => {
	const LOGO_URL = "/files/ITChamps_logo.png";

	const addBrand = () => {
		const sidebar = document.querySelector(".body-sidebar");
		if (!sidebar || sidebar.querySelector(".itc-sidebar-brand")) return;
		const brand = document.createElement("a");
		brand.className = "itc-sidebar-brand";
		brand.href = "/desk";
		brand.setAttribute("aria-label", "ITChamps home");
		const img = document.createElement("img");
		img.src = LOGO_URL;
		img.alt = "ITChamps";
		brand.appendChild(img);
		sidebar.prepend(brand);
	};

	const start = () => {
		addBrand();
		new MutationObserver(addBrand).observe(document.body, { childList: true, subtree: true });
	};

	if (document.readyState === "loading") {
		document.addEventListener("DOMContentLoaded", start);
	} else {
		start();
	}
})();
