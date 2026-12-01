// ITChamps brand mark in the dock's logo slot (display only — no API calls, no data reads or writes).
// The square mark is cut from the official wordmark (/files/ITChamps_logo.png): the "IT" emblem with its swoosh,
// with the tagline removed, so it stays exactly on-brand at small sizes.
(() => {
	const LOGO_URL = "/files/ITChamps_logo.png";
	const CACHE_KEY = "itc_brand_mark_v1";
	let markUrl = null;
	let building = null;

	const readCache = () => {
		try {
			return sessionStorage.getItem(CACHE_KEY);
		} catch (e) {
			return null;
		}
	};
	const writeCache = (v) => {
		try {
			sessionStorage.setItem(CACHE_KEY, v);
		} catch (e) {
			/* storage unavailable — fine, rebuild next time */
		}
	};

	const buildMark = () =>
		new Promise((resolve, reject) => {
			const img = new Image();
			img.onload = () => {
				// Emblem area of the 1472×474 wordmark: x 0–420, y 0–460; tagline starts at x≈185, y≈397.
				const sx = img.naturalWidth / 1472;
				const sy = img.naturalHeight / 474;
				const src = document.createElement("canvas");
				src.width = 420;
				src.height = 460;
				const s = src.getContext("2d");
				s.drawImage(img, 0, 0, 420 * sx, 460 * sy, 0, 0, 420, 460);
				s.clearRect(185, 397, 235, 63);

				const size = 256;
				const pad = 22;
				const out = document.createElement("canvas");
				out.width = size;
				out.height = size;
				const g = out.getContext("2d");
				const scale = Math.min((size - 2 * pad) / 420, (size - 2 * pad) / 460);
				g.imageSmoothingQuality = "high";
				g.drawImage(src, 0, 0, 420, 460, (size - 420 * scale) / 2, (size - 460 * scale) / 2, 420 * scale, 460 * scale);
				resolve(out.toDataURL("image/png"));
			};
			img.onerror = reject;
			img.src = LOGO_URL;
		});

	const getMark = () => {
		if (markUrl) return Promise.resolve(markUrl);
		const cached = readCache();
		if (cached) return Promise.resolve((markUrl = cached));
		if (!building) {
			building = buildMark()
				.then((url) => {
					markUrl = url;
					writeCache(url);
					return url;
				})
				.catch(() => null);
		}
		return building;
	};

	const apply = async () => {
		const slots = document.querySelectorAll(".dock .dock-logo .header-logo img:not([data-itc-brand])");
		if (!slots.length) return;
		const url = await getMark();
		if (!url) return;
		slots.forEach((img) => {
			img.src = url;
			img.alt = "ITChamps";
			img.dataset.itcBrand = "1";
		});
		document.querySelectorAll(".dock .dock-logo .shell-header").forEach((a) => a.setAttribute("aria-label", "ITChamps · All apps"));
	};

	const start = () => {
		apply();
		new MutationObserver(apply).observe(document.body, { childList: true, subtree: true });
	};
	if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
	else start();
})();
