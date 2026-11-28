/* Constellate's site. No dependencies, no build step. */
(() => {
	"use strict";
	const $ = (s, r = document) => r.querySelector(s);
	const $$ = (s, r = document) => [...r.querySelectorAll(s)];
	const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

	/* ───────── Which system is this? ───────── */
	function detectOS() {
		const data = navigator.userAgentData;
		const ua = navigator.userAgent || "";
		const platform = (data && data.platform) || navigator.platform || "";
		const text = `${platform} ${ua}`;
		if ((data && data.mobile) || /Android|iPhone|iPad|iPod/i.test(text)) return "mobile";
		// an iPad that says it is a Mac
		if (/Mac/i.test(platform) && navigator.maxTouchPoints > 1) return "mobile";
		if (/Win/i.test(text)) return "windows";
		if (/Mac/i.test(text)) return "mac";
		if (/Linux|X11|CrOS|BSD/i.test(text)) return "linux";
		return "unknown";
	}

	/* ───────── Downloads: the release pinned here, replaced by the latest one when GitHub answers ───────── */
	const REPO = "Patchoulis/Constellate";
	// the release pinned in release.json; scripts/build.mjs writes the newest one here when the site is built
	const release = {
		version: "0.2.2",
		win: { url: "https://github.com/Patchoulis/Constellate/releases/download/v0.2.2/Constellate-Setup-0.2.2.exe", size: 147431879 },
		appimage: {
			url: "https://github.com/Patchoulis/Constellate/releases/download/v0.2.2/Constellate-0.2.2-x86_64.AppImage",
			size: 156090749,
		},
		deb: { url: "https://github.com/Patchoulis/Constellate/releases/download/v0.2.2/Constellate-0.2.2-amd64.deb", size: 123153252 },
	};
	const megabytes = (bytes) => `${Math.round(bytes / 1e6)} MB`;
	const os = detectOS();

	function showDownloads() {
		for (const kind of ["win", "appimage", "deb"]) {
			const asset = release[kind];
			for (const a of $$(`[data-asset="${kind}"]`)) a.href = asset.url;
			for (const a of $$(`[data-sum="${kind}"]`)) a.href = asset.url + ".sha256";
			for (const s of $$(`[data-size="${kind}"]`)) s.textContent = megabytes(asset.size);
		}
		$("#dl-version").textContent = release.version;

		const hero = $("#hero-download");
		const label = $("#hero-download-label");
		const meta = $("#hero-meta");
		const said = $("#dl-detected");
		const all = '<a href="#download">all downloads</a>';
		if (os === "windows") {
			hero.href = release.win.url;
			label.textContent = "Download for Windows";
			meta.innerHTML = `Version ${release.version} · ${megabytes(release.win.size)} installer · Windows 10/11, 64-bit · ${all}`;
			said.textContent = "Free, and open source. You look to be on Windows, so that installer is first.";
		} else if (os === "linux") {
			hero.href = release.appimage.url;
			label.textContent = "Download for Linux";
			meta.innerHTML = `Version ${release.version} · AppImage, ${megabytes(release.appimage.size)} · or the <a href="${release.deb.url}">.deb</a> · ${all}`;
			said.textContent = "Free, and open source. You look to be on Linux: take the AppImage, or the .deb on Debian and Ubuntu.";
		} else if (os === "mac") {
			hero.href = "#source";
			label.textContent = "Build it on macOS";
			meta.innerHTML = `There is no macOS installer yet: it builds from source in four commands · ${all}`;
			said.textContent = "Free, and open source. There is no macOS installer yet, so on a Mac it is built from source.";
		} else if (os === "mobile") {
			hero.href = "#download";
			label.textContent = "Get it for your computer";
			meta.innerHTML = `Constellate is a desktop app for Windows and Linux · ${all}`;
			said.textContent = "Constellate is a desktop app. Open this page on your computer to download it.";
		}
	}

	function markDetected() {
		const wanted = os === "mac" ? "mac" : os;
		const cards = $$(".dl");
		let any = false;
		for (const card of cards) {
			const on = card.dataset.os.split(" ").includes(wanted);
			card.classList.toggle("detected", on);
			any = any || on;
		}
		$(".downloads").classList.toggle("none", !any);
		// the detected system's cards first
		if (any) for (const card of cards.filter((c) => c.classList.contains("detected")).reverse()) card.parentNode.prepend(card);
	}

	async function latestRelease() {
		try {
			const response = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
				headers: { Accept: "application/vnd.github+json" },
			});
			if (!response.ok) return;
			const latest = await response.json();
			const find = (pattern) => (latest.assets || []).find((asset) => pattern.test(asset.name));
			const found = { win: find(/Setup.*\.exe$/i), appimage: find(/\.AppImage$/i), deb: find(/\.deb$/i) };
			if (!found.win || !found.appimage || !found.deb) return;
			for (const kind of Object.keys(found)) {
				const address = found[kind].browser_download_url;
				// only ever a file of this project's own releases
				if (!address.startsWith(`https://github.com/${REPO}/releases/download/`)) return;
				release[kind] = { url: address, size: found[kind].size };
			}
			release.version = String(latest.tag_name || "").replace(/^v/, "") || release.version;
			showDownloads();
		} catch {
			// offline, or rate limited: the pinned release stays
		}
	}

	showDownloads();
	markDetected();
	latestRelease();

	/* ───────── Nav ───────── */
	const nav = $("#nav");
	const onScroll = () => nav.classList.toggle("scrolled", scrollY > 12);
	addEventListener("scroll", onScroll, { passive: true });
	onScroll();

	const links = $$(".nav-links a");
	const spy = new IntersectionObserver(
		(entries) => {
			for (const entry of entries) {
				if (!entry.isIntersecting) continue;
				for (const link of links) link.classList.toggle("active", link.getAttribute("href") === `#${entry.target.id}`);
			}
		},
		{ rootMargin: "-40% 0px -55% 0px" },
	);
	for (const section of $$("main section[id]")) spy.observe(section);

	/* ───────── Feature explorer: stacked panels become tabs ───────── */
	const explorer = $("#explorer");
	if (explorer) {
		const list = $(".tablist", explorer);
		const panels = $$(".panel", explorer);
		const tabs = [];
		let group = "";
		panels.forEach((panel, index) => {
			if (panel.dataset.group !== group) {
				group = panel.dataset.group;
				const heading = document.createElement("div");
				heading.className = "tab-group";
				heading.textContent = group;
				list.append(heading);
			}
			const tab = document.createElement("button");
			tab.type = "button";
			tab.className = "tab";
			tab.id = `tab-${index}`;
			tab.setAttribute("role", "tab");
			tab.textContent = panel.dataset.tab;
			panel.id = `panel-${index}`;
			panel.setAttribute("role", "tabpanel");
			panel.setAttribute("aria-labelledby", tab.id);
			tab.setAttribute("aria-controls", panel.id);
			tab.addEventListener("click", () => select(index, true));
			list.append(tab);
			tabs.push(tab);
		});
		function select(index, byUser) {
			tabs.forEach((tab, i) => {
				const on = i === index;
				tab.setAttribute("aria-selected", String(on));
				tab.tabIndex = on ? 0 : -1;
				panels[i].hidden = !on;
			});
			if (byUser) {
				tabs[index].scrollIntoView({ block: "nearest", inline: "nearest" });
				// keep the picture in view when the list is taller than the window allows
				const top = explorer.getBoundingClientRect().top;
				if (top < 0 && matchMedia("(min-width: 861px)").matches)
					scrollTo({ top: scrollY + top - 84, behavior: reduced ? "auto" : "smooth" });
			}
		}
		list.addEventListener("keydown", (event) => {
			const at = tabs.indexOf(document.activeElement);
			if (at < 0) return;
			const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
			let next = at;
			if (step) next = (at + step + tabs.length) % tabs.length;
			else if (event.key === "Home") next = 0;
			else if (event.key === "End") next = tabs.length - 1;
			else return;
			event.preventDefault();
			select(next, true);
			tabs[next].focus();
		});
		explorer.classList.add("js");
		select(0, false);
	}

	/* ───────── The guide: its steps one at a time, so the section fits a screen ───────── */
	const guide = $(".steps");
	if (guide) {
		const steps = $$(".step", guide);
		const row = document.createElement("div");
		row.className = "step-tabs";
		row.setAttribute("role", "tablist");
		row.setAttribute("aria-label", "Steps");
		const tabs = steps.map((step, index) => {
			const tab = document.createElement("button");
			tab.type = "button";
			tab.className = "step-tab";
			tab.setAttribute("role", "tab");
			const number = document.createElement("b");
			number.textContent = String(index + 1);
			// the step's heading without its "optional" mark
			const heading = $("h3", step).cloneNode(true);
			for (const mark of $$(".opt", heading)) mark.remove();
			tab.append(number, heading.textContent.trim());
			tab.addEventListener("click", () => show(index, true));
			row.append(tab);
			return tab;
		});
		function show(index, chosen) {
			steps.forEach((step, i) => {
				step.hidden = i !== index;
				// a step shown this way has arrived: it does not wait to be scrolled to
				if (i === index) step.classList.add("in");
				tabs[i].setAttribute("aria-selected", String(i === index));
				tabs[i].tabIndex = i === index ? 0 : -1;
			});
			if (chosen) tabs[index].scrollIntoView({ block: "nearest", inline: "nearest" });
		}
		row.addEventListener("keydown", (event) => {
			const at = tabs.indexOf(document.activeElement);
			const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
			if (at < 0 || !step) return;
			event.preventDefault();
			const next = (at + step + tabs.length) % tabs.length;
			show(next, true);
			tabs[next].focus();
		});
		guide.before(row);
		guide.classList.add("js");
		show(0, false);
	}

	/* ───────── Pipeline ───────── */
	const orbit = $("#orbit");
	if (orbit) {
		const steps = $$(".orbit-list li", orbit);
		let at = 0;
		const show = (index) => {
			at = (index + steps.length) % steps.length;
			steps.forEach((step, i) => {
				step.classList.toggle("on", i === at);
				step.setAttribute("aria-current", i === at ? "step" : "false");
			});
			$("#orbit-n").textContent = String(at + 1).padStart(2, "0");
			$("#orbit-title").textContent = steps[at].dataset.title;
			$("#orbit-text").textContent = steps[at].dataset.text;
		};
		steps.forEach((step, i) => {
			step.tabIndex = 0;
			step.setAttribute("role", "button");
			step.addEventListener("click", () => show(i));
			step.addEventListener("keydown", (event) => {
				if (event.key === "Enter" || event.key === " ") {
					event.preventDefault();
					show(i);
				}
			});
		});
		$("#orbit-prev").addEventListener("click", () => show(at - 1));
		$("#orbit-next").addEventListener("click", () => show(at + 1));
		show(0);
	}

	/* ───────── Copy buttons ───────── */
	for (const block of $$("[data-copy]")) {
		if (!navigator.clipboard) break;
		const button = document.createElement("button");
		button.type = "button";
		button.className = "copy";
		button.textContent = "Copy";
		button.addEventListener("click", async () => {
			try {
				await navigator.clipboard.writeText($("code", block).textContent);
				button.textContent = "Copied";
			} catch {
				button.textContent = "Select it";
			}
			setTimeout(() => (button.textContent = "Copy"), 1600);
		});
		block.append(button);
	}

	/* ───────── Lightbox ───────── */
	const lightbox = $("#lightbox");
	if (lightbox && lightbox.showModal) {
		const big = $("img", lightbox);
		for (const image of $$(".zoomable")) {
			image.tabIndex = 0;
			image.setAttribute("role", "button");
			const open = () => {
				big.src = image.currentSrc || image.src;
				big.alt = image.alt;
				lightbox.showModal();
			};
			image.addEventListener("click", open);
			image.addEventListener("keydown", (event) => {
				if (event.key === "Enter") open();
			});
		}
		lightbox.addEventListener("click", () => lightbox.close());
	}

	/* ───────── Scroll reveal ───────── */
	if (!reduced && "IntersectionObserver" in window) {
		document.documentElement.classList.add("js-reveal");
		const seen = new IntersectionObserver(
			(entries) => {
				for (const entry of entries) {
					if (!entry.isIntersecting) continue;
					entry.target.classList.add("in");
					const arrived = entry.target;
					setTimeout(() => (arrived.style.transitionDelay = ""), 900);
					seen.unobserve(entry.target);
				}
			},
			{ rootMargin: "0px 0px -8% 0px" },
		);
		// more of the page arrives as it is scrolled to, neighbours one after another
		for (const element of $$(".section-head, .dl, .faq details, .orbit, .explorer, .closing > *")) element.classList.add("reveal");
		for (const [index, element] of $$(".trio .card, .grid-2 .card, .downloads .dl").entries())
			element.style.transitionDelay = `${(index % 4) * 90}ms`;
		for (const element of $$(".reveal")) seen.observe(element);
	}

	/* ───────── The sky: nebulae with stars inside, where a constellation draws itself now and then or under the pointer ───────── */
	const canvas = $("#sky");
	if (canvas && canvas.getContext) {
		const context = canvas.getContext("2d");
		// the faint colours a cloud of gas takes: cool white, warm gold, pale sea-green. Nothing purple.
		const TINTS = ["205, 222, 255", "255, 221, 165", "196, 232, 226", "255, 255, 255"];
		const STAR_COLOURS = ["#ffffff", "#ffffff", "#e8eefc", "#ffe9b8", "#ffd76a"];
		const DRAW = 0.55; // seconds a constellation takes to draw itself
		const HOLD = 1.5; // ...stays
		const FADE = 0.3; // ...and fades
		let width = 0;
		let height = 0;
		let ratio = 1;
		let nebulae = [];
		let dust = [];
		let clouds = null;
		let sprites = {};
		let streaks = [];
		// gas the pointer has pushed aside, drifting off and thinning
		let puffs = [];
		let smoke = {};
		// each nebula is put together here before it is drawn, so that the pointer's path can be cut out of it
		const SCRATCH = 256;
		const VEIL = 96;
		const scratch = document.createElement("canvas");
		scratch.width = scratch.height = SCRATCH;
		const mixing = scratch.getContext("2d");
		let nextStreak = 2;
		let nextFigure = 1.2;
		let drift = 0;
		const pointer = { x: -9999, y: -9999, on: false, lastX: 0, lastY: 0, seen: false };

		// a small seeded generator, so the sky is the same on every visit
		let seed = 20261128;
		const random = () => {
			seed = (seed * 1664525 + 1013904223) >>> 0;
			return seed / 4294967296;
		};
		/** A number around 0, mostly near it: stars gather toward the middle of a cloud and thin out at its edge. */
		const gathered = () => (random() + random() + random() - 1.5) / 1.5;

		function sprite(colour) {
			const made = document.createElement("canvas");
			made.width = made.height = 64;
			const g = made.getContext("2d");
			const halo = g.createRadialGradient(32, 32, 0, 32, 32, 32);
			halo.addColorStop(0, colour);
			halo.addColorStop(0.1, colour + "dd");
			halo.addColorStop(0.28, colour + "38");
			halo.addColorStop(1, colour + "00");
			g.fillStyle = halo;
			g.fillRect(0, 0, 64, 64);
			return made;
		}

		/** The stars of a nebula a constellation joins: some of its brightest, each joined to the nearest one not yet joined. */
		function figure(stars) {
			const bright = [...stars].sort((a, b) => b.size - a.size).slice(0, 5 + Math.floor(random() * 4));
			const path = [bright.shift()];
			while (bright.length) {
				const from = path[path.length - 1];
				bright.sort((a, b) => (a.x - from.x) ** 2 + (a.y - from.y) ** 2 - ((b.x - from.x) ** 2 + (b.y - from.y) ** 2));
				path.push(bright.shift());
			}
			return path;
		}

		function build() {
			const box = canvas.getBoundingClientRect();
			width = box.width;
			height = box.height;
			ratio = Math.min(devicePixelRatio || 1, 1.5);
			canvas.width = Math.round(width * ratio);
			canvas.height = Math.round(height * ratio);
			seed = 20261128;
			lattice = new Float32Array(GRID * GRID);
			for (let i = 0; i < lattice.length; i++) lattice[i] = random();
			nebulae = [];
			dust = [];
			sprites = {};
			for (const colour of STAR_COLOURS) sprites[colour] = sprites[colour] || sprite(colour);

			// nebulae keep to the edges, leaving the words in the middle readable
			const narrow = width < 700;
			const count = narrow ? 4 : 7;
			const scale = Math.min(Math.max(width, 560), 1500);
			for (let i = 0; i < count; i++) {
				const side = i % 2 ? 1 : -1;
				const row = Math.floor(i / 2) / Math.ceil(count / 2);
				const x = width / 2 + side * width * (narrow ? 0.36 + random() * 0.16 : 0.31 + random() * 0.17);
				const y = height * (0.06 + row * 0.6 + random() * 0.1);
				const reach = scale * (0.07 + random() * 0.05);
				// a cloud is several lobes of different sizes, strewn along a line that leans its own way
				const lean = random() * Math.PI;
				const lobes = [];
				for (let l = 0; l < 4 + Math.floor(random() * 3); l++) {
					const along = (random() - 0.5) * 2.1 * reach;
					const across = (random() - 0.5) * 0.9 * reach;
					lobes.push({
						x: x + along * Math.cos(lean) - across * Math.sin(lean),
						y: y + along * Math.sin(lean) + across * Math.cos(lean),
						reach: reach * (0.45 + random() * 0.6),
						tint: TINTS[Math.floor(random() * TINTS.length)],
					});
				}
				const stars = [];
				for (let s = 0; s < Math.round((narrow ? 34 : 46) + random() * 34); s++) {
					const lobe = lobes[Math.floor(random() * lobes.length)];
					const large = random() < 0.14;
					stars.push({
						x: lobe.x + gathered() * lobe.reach * 0.95,
						y: lobe.y + gathered() * lobe.reach * 0.95,
						size: large ? 1.7 + random() * 1.1 : 0.5 + random() * 0.9,
						colour: STAR_COLOURS[Math.floor(random() * STAR_COLOURS.length)],
						phase: random() * 6.28,
						pace: 0.6 + random() * 1.6,
					});
				}
				nebulae.push({
					x,
					y,
					reach: reach * 1.5,
					lobes,
					stars,
					path: figure(stars),
					began: -99,
					breath: random() * 6.28,
					owed: 0,
				});
			}
			for (let i = 0; i < Math.round((width * height) / 3000); i++) {
				dust.push({
					x: random() * width,
					y: random() * height,
					size: random() * 1.1 + 0.2,
					phase: random() * 6.28,
					speed: 0.4 + random() * 1.2,
					depth: 0.2 + random() * 0.8,
					bright: random() < 0.07,
				});
			}

			// the clouds and the far things are painted once
			clouds = document.createElement("canvas");
			clouds.width = canvas.width;
			clouds.height = canvas.height;
			const g = clouds.getContext("2d");
			g.scale(ratio, ratio);
			g.globalCompositeOperation = "lighter";
			for (const nebula of nebulae) {
				nebula.sheets = [cloud(nebula, 0), cloud(nebula, 1)];
				// where its gas is: all of it, until the pointer goes through
				nebula.veil = document.createElement("canvas");
				nebula.veil.width = nebula.veil.height = VEIL;
				nebula.cut = nebula.veil.getContext("2d");
				nebula.cut.fillStyle = "#fff";
				nebula.cut.fillRect(0, 0, VEIL, VEIL);
			}
			// a puff of pushed gas, in each of the gas's two colours
			smoke = {};
			for (const [name, tint] of [
				["warm", "232, 176, 118"],
				["cool", "118, 186, 194"],
			]) {
				const made = document.createElement("canvas");
				made.width = made.height = 64;
				const paint = made.getContext("2d");
				const soft = paint.createRadialGradient(32, 32, 0, 32, 32, 32);
				soft.addColorStop(0, `rgba(${tint}, 0.55)`);
				soft.addColorStop(0.5, `rgba(${tint}, 0.2)`);
				soft.addColorStop(1, `rgba(${tint}, 0)`);
				paint.fillStyle = soft;
				paint.fillRect(0, 0, 64, 64);
				smoke[name] = made;
			}
			puffs = [];
			far(g, scale, narrow);
		}

		// Smooth noise, the same on every visit: a grid of fixed random values, eased between.
		const GRID = 64;
		let lattice = null;
		function noise(x, y) {
			const x0 = Math.floor(x);
			const y0 = Math.floor(y);
			const fx = x - x0;
			const fy = y - y0;
			const ex = fx * fx * (3 - 2 * fx);
			const ey = fy * fy * (3 - 2 * fy);
			const value = (ix, iy) => lattice[(((iy % GRID) + GRID) % GRID) * GRID + (((ix % GRID) + GRID) % GRID)];
			const top = value(x0, y0) + (value(x0 + 1, y0) - value(x0, y0)) * ex;
			const bottom = value(x0, y0 + 1) + (value(x0 + 1, y0 + 1) - value(x0, y0 + 1)) * ex;
			return top + (bottom - top) * ey;
		}
		/** Noise laid over itself at finer and finer scales: the billowing of a cloud. */
		function billow(x, y) {
			let sum = 0;
			let weight = 0.5;
			for (let octave = 0; octave < 5; octave++) {
				sum += weight * noise(x, y);
				x = x * 2.03 + 11.7;
				y = y * 2.03 + 5.3;
				weight *= 0.5;
			}
			return sum / 0.96875;
		}

		/**
		 * One sheet of a nebula's gas, painted small and stretched smooth when it is drawn: billowing noise, bent by more noise so that it runs in
		 * wisps and filaments, thick where the nebula's lobes are and gone beyond them, with dark lanes of dust
		 * across it. Warm where it is dense, sea-green where it thins: the colours of a real one, and none of them purple.
		 */
		function cloud(nebula, sheet) {
			const SIZE = 150;
			const span = nebula.reach * 3.6;
			const left = nebula.x - span / 2;
			const top = nebula.y - span / 2;
			const small = document.createElement("canvas");
			small.width = small.height = SIZE;
			const paint = small.getContext("2d");
			const image = paint.createImageData(SIZE, SIZE);
			// the second sheet is other gas in the same place
			const shift = nebula.breath * 9 + sheet * 17.3;
			for (let py = 0; py < SIZE; py++) {
				for (let px = 0; px < SIZE; px++) {
					const wx = left + (px / SIZE) * span;
					const wy = top + (py / SIZE) * span;
					// how much of the nebula is here: near a lobe, and fading out past it
					let body = 0;
					for (const lobe of nebula.lobes) {
						const d = ((wx - lobe.x) ** 2 + (wy - lobe.y) ** 2) / (lobe.reach * lobe.reach * 1.9);
						body += Math.exp(-d * 1.5);
					}
					// ...and gone before the edge of the picture it is painted on, so no edge ever shows
					const out = Math.hypot(px / SIZE - 0.5, py / SIZE - 0.5) * 2;
					const edge = Math.min(1, Math.max(0, (1 - out) / 0.3));
					body = Math.min(1, body) * edge * edge * (3 - 2 * edge);
					if (body < 0.02) continue;
					const u = (px / SIZE) * 3.1 + shift;
					const v = (py / SIZE) * 3.1 + shift * 0.7;
					// the bending that turns round billows into wisps
					const bendX = billow(u + 1.7, v + 9.2);
					const bendY = billow(u + 8.3, v + 2.8);
					const gas = billow(u + 2.6 * bendX, v + 2.6 * bendY);
					const threads = 1 - Math.abs(2 * billow(u * 2.1 + 3.1 * bendY, v * 2.1 + 3.1 * bendX) - 1);
					const dust = billow(u * 1.4 + 20, v * 1.4 + 20 + 2 * bendX);
					let thick = Math.max(0, gas - 0.36) * 2.6;
					thick = thick * (0.55 + 0.75 * threads * threads) * body ** 1.25;
					// lanes of dust in front of it
					thick *= Math.min(1, Math.max(0, (dust - 0.3) * 3.4));
					thick = Math.min(1, thick);
					if (thick <= 0.004) continue;
					const warm = Math.min(1, Math.max(0, (gas - 0.42) * 3 + (bendX - 0.5) * 1.4));
					const core = Math.min(1, thick * thick * 1.5);
					const at = (py * SIZE + px) * 4;
					image.data[at] = 96 + (232 - 96) * warm + (255 - 232) * core * warm;
					image.data[at + 1] = 176 + (168 - 176) * warm + 60 * core;
					image.data[at + 2] = 186 + (104 - 186) * warm + 90 * core;
					image.data[at + 3] = 255 * Math.min(0.17, thick * 0.21);
				}
			}
			paint.putImageData(image, 0, 0);
			return { picture: small, span };
		}

		/** One far thing, so the sky is not empty: a galaxy seen nearly edge-on. */
		function far(g, scale, narrow) {
			// a galaxy, far off
			g.save();
			g.translate(width * (narrow ? 0.22 : 0.19), height * 0.56);
			g.rotate(-0.5);
			g.scale(1, 0.3);
			const reach = scale * 0.05;
			const disc = g.createRadialGradient(0, 0, 0, 0, 0, reach);
			disc.addColorStop(0, "rgba(255, 244, 220, 0.5)");
			disc.addColorStop(0.12, "rgba(255, 240, 215, 0.2)");
			disc.addColorStop(0.5, "rgba(210, 225, 255, 0.06)");
			disc.addColorStop(1, "rgba(210, 225, 255, 0)");
			g.fillStyle = disc;
			g.beginPath();
			g.arc(0, 0, reach, 0, 6.29);
			g.fill();
			g.restore();
		}

		function shoot(t) {
			const fromLeft = random() < 0.5;
			const speed = 520 + random() * 380;
			const angle = (fromLeft ? 0.35 : Math.PI - 0.35) + (random() - 0.5) * 0.3;
			streaks.push({
				x: fromLeft ? random() * width * 0.5 : width * (0.5 + random() * 0.5),
				y: random() * height * 0.45,
				vx: Math.cos(angle) * speed,
				vy: Math.sin(angle) * speed,
				born: t,
				life: 0.7 + random() * 0.5,
			});
			nextStreak = t + 3 + random() * 6;
		}

		/** How far along its constellation a nebula is at `t`: how much of the line is drawn, and how visible it is. */
		function stage(nebula, t) {
			const age = t - nebula.began;
			if (age < 0 || age > DRAW + HOLD + FADE) return null;
			return { drawn: Math.min(1, age / DRAW), shown: age < DRAW + HOLD ? 1 : 1 - (age - DRAW - HOLD) / FADE };
		}

		function constellation(nebula, now) {
			const path = nebula.path;
			const joins = path.length - 1;
			const upTo = now.drawn * joins;
			context.lineWidth = 0.9;
			context.strokeStyle = `rgba(255, 255, 255, ${0.6 * now.shown})`;
			context.beginPath();
			context.moveTo(path[0].sx, path[0].sy);
			for (let i = 0; i < joins; i++) {
				const part = Math.min(1, Math.max(0, upTo - i));
				if (part <= 0) break;
				context.lineTo(path[i].sx + (path[i + 1].sx - path[i].sx) * part, path[i].sy + (path[i + 1].sy - path[i].sy) * part);
			}
			context.stroke();
			// each star the line has reached shines
			for (let i = 0; i <= joins; i++) {
				if (upTo < i - 0.02) break;
				const since = Math.min(1, (upTo - i) * 2.5 + 0.25);
				const reach = (9 + path[i].size * 4) * since;
				context.globalAlpha = 0.9 * now.shown;
				context.drawImage(sprites[path[i].colour], path[i].sx - reach, path[i].sy - reach, reach * 2, reach * 2);
			}
			context.globalAlpha = 1;
		}

		let last = 0;
		function draw(time) {
			const t = time / 1000;
			const step = Math.min(0.05, Math.max(0, t - last));
			last = t;
			context.setTransform(ratio, 0, 0, ratio, 0, 0);
			context.clearRect(0, 0, width, height);
			context.drawImage(clouds, 0, 0, width, height);
			context.globalCompositeOperation = "lighter";
			context.imageSmoothingQuality = "high";

			// the gas moves: two sheets of it turn, swell and drift against each other, one brightening as the other dims.
			// And the pointer goes through it as a thing goes through smoke: the gas is cleared from its path and
			// closes in again behind it, and what was in the way is pushed off to either side, where it drifts and thins.
			const going = pointer.on && pointer.seen;
			const moveX = going ? pointer.x - pointer.lastX : 0;
			const moveY = going ? pointer.y - pointer.lastY : 0;
			const moved = Math.hypot(moveX, moveY);
			pointer.lastX = pointer.x;
			pointer.lastY = pointer.y;
			pointer.seen = pointer.on;
			for (const nebula of nebulae) {
				const span = nebula.sheets[0].span;
				const left = nebula.x - span / 2;
				const top = nebula.y - span / 2;
				const cut = nebula.cut;
				// the gas closes in again
				cut.globalCompositeOperation = "source-over";
				cut.fillStyle = `rgba(255, 255, 255, ${Math.min(1, step * 1.1)})`;
				cut.fillRect(0, 0, VEIL, VEIL);
				const within = pointer.on && Math.abs(pointer.x - nebula.x) < span / 2 && Math.abs(pointer.y - nebula.y) < span / 2;
				if (within && moved > 0.5 && moved < 400) {
					cut.globalCompositeOperation = "destination-out";
					const hops = Math.max(1, Math.ceil(moved / 10));
					const reach = (52 / span) * VEIL;
					for (let hop = 0; hop < hops; hop++) {
						const cx = ((pointer.x - (moveX * hop) / hops - left) / span) * VEIL;
						const cy = ((pointer.y - (moveY * hop) / hops - top) / span) * VEIL;
						const hole = cut.createRadialGradient(cx, cy, 0, cx, cy, reach);
						hole.addColorStop(0, "rgba(0, 0, 0, 0.55)");
						hole.addColorStop(0.5, "rgba(0, 0, 0, 0.3)");
						hole.addColorStop(1, "rgba(0, 0, 0, 0)");
						cut.fillStyle = hole;
						cut.fillRect(cx - reach, cy - reach, reach * 2, reach * 2);
					}
					// what was in the way goes off to either side, carried a little along with the pointer
					nebula.owed += moved;
					const acrossX = -moveY / moved;
					const acrossY = moveX / moved;
					const speed = moved / Math.max(step, 0.008);
					while (nebula.owed > 7 && puffs.length < 260) {
						nebula.owed -= 7;
						const side = puffs.length % 2 ? 1 : -1;
						const off = 6 + Math.random() * 20;
						const fling = (30 + Math.random() * 70 + speed * 0.06) * side;
						puffs.push({
							x: pointer.x + acrossX * off * side,
							y: pointer.y + acrossY * off * side,
							vx: (moveX / moved) * speed * 0.16 + acrossX * fling,
							vy: (moveY / moved) * speed * 0.16 + acrossY * fling,
							born: t,
							life: 1 + Math.random() * 1.1,
							size: 9 + Math.random() * 13,
							kind: Math.random() < 0.5 ? "warm" : "cool",
						});
					}
				}

				mixing.setTransform(1, 0, 0, 1, 0, 0);
				mixing.globalCompositeOperation = "source-over";
				mixing.globalAlpha = 1;
				mixing.clearRect(0, 0, SCRATCH, SCRATCH);
				mixing.globalCompositeOperation = "lighter";
				const fit = SCRATCH / span;
				for (const [index, sheet] of nebula.sheets.entries()) {
					const way = index ? -1 : 1;
					const slow = t * 0.045 + nebula.breath;
					const size = sheet.span * (1 + 0.07 * Math.sin(slow * 1.3 + index * 2)) * fit;
					mixing.save();
					mixing.translate(SCRATCH / 2 + way * 14 * Math.sin(slow * 0.9) * fit, SCRATCH / 2 + way * 9 * Math.cos(slow * 0.7) * fit);
					mixing.rotate(way * 0.16 * Math.sin(slow * 0.6 + index));
					mixing.globalAlpha = 0.55 + 0.4 * Math.sin(slow * 1.7 + index * Math.PI);
					mixing.drawImage(sheet.picture, -size / 2, -size / 2, size, size);
					mixing.restore();
				}
				// ...less what the pointer has cleared
				mixing.globalCompositeOperation = "destination-in";
				mixing.globalAlpha = 1;
				mixing.drawImage(nebula.veil, 0, 0, SCRATCH, SCRATCH);
				context.drawImage(scratch, left, top, span, span);
			}
			puffs = puffs.filter((puff) => t - puff.born < puff.life);
			for (const puff of puffs) {
				const age = (t - puff.born) / puff.life;
				puff.x += puff.vx * step;
				puff.y += puff.vy * step;
				// it slows as smoke does
				puff.vx *= 1 - Math.min(1, 2.4 * step);
				puff.vy *= 1 - Math.min(1, 2.4 * step);
				const reach = puff.size * (1 + 2.4 * age);
				context.globalAlpha = 0.17 * Math.min(1, age * 9) * (1 - age) ** 1.6;
				// drawn out along the way it is going, as smoke streams
				context.save();
				context.translate(puff.x, puff.y);
				context.rotate(Math.atan2(puff.vy, puff.vx));
				context.scale(2.6 - 1.2 * age, 0.62 + 0.5 * age);
				context.drawImage(smoke[puff.kind], -reach, -reach, reach * 2, reach * 2);
				context.restore();
			}
			context.globalAlpha = 1;

			// far stars drift sideways, the near ones faster, and fall behind as the page scrolls
			drift += step * 4;
			for (const mote of dust) {
				let x = (mote.x + drift * mote.depth) % width;
				if (x < 0) x += width;
				let y = (mote.y - scrollY * 0.12 * mote.depth) % height;
				if (y < 0) y += height;
				if (mote.bright) {
					// a near star: a round glow that breathes
					const beat = 0.55 + 0.45 * Math.sin(t * mote.speed * 1.6 + mote.phase);
					const reach = 5 + 5 * beat;
					context.globalAlpha = 0.4 + 0.5 * beat;
					context.drawImage(sprites["#ffffff"], x - reach, y - reach, reach * 2, reach * 2);
				} else {
					context.globalAlpha = 0.2 + 0.35 * mote.depth * (0.6 + 0.4 * Math.sin(t * mote.speed + mote.phase));
					context.fillStyle = "#e4e4e4";
					context.fillRect(x, y, mote.size, mote.size);
				}
			}

			// a constellation begins in the nebula under the pointer, or in one at random when its time comes
			const resting = nebulae.filter((nebula) => !stage(nebula, t));
			if (pointer.on) {
				const under = resting.find((nebula) => (nebula.x - pointer.x) ** 2 + (nebula.y - pointer.y) ** 2 < nebula.reach ** 2);
				if (under) under.began = t;
			}
			if (t > nextFigure && resting.length) {
				resting[Math.floor(random() * resting.length)].began = t;
				nextFigure = t + 3.5 + random() * 4;
			}

			for (const nebula of nebulae) {
				const now = stage(nebula, t);
				for (const star of nebula.stars) {
					star.sx = star.x;
					star.sy = star.y;
					const beat = 0.5 + 0.5 * Math.sin(t * star.pace + star.phase);
					const reach = star.size * (3.2 + 1.6 * beat) * (now ? 1 + 0.25 * now.shown : 1);
					context.globalAlpha = 0.45 + 0.5 * beat;
					context.drawImage(sprites[star.colour], star.sx - reach, star.sy - reach, reach * 2, reach * 2);
				}
				context.globalAlpha = 1;
				if (now) constellation(nebula, now);
			}

			context.globalCompositeOperation = "source-over";
			if (t > nextStreak) shoot(t);
			streaks = streaks.filter((streak) => t - streak.born < streak.life);
			for (const streak of streaks) {
				const age = (t - streak.born) / streak.life;
				const x = streak.x + streak.vx * (t - streak.born);
				const y = streak.y + streak.vy * (t - streak.born);
				const tail = context.createLinearGradient(x, y, x - streak.vx * 0.16, y - streak.vy * 0.16);
				tail.addColorStop(0, `rgba(255, 255, 255, ${0.9 * Math.sin(Math.PI * age)})`);
				tail.addColorStop(1, "rgba(255, 255, 255, 0)");
				context.strokeStyle = tail;
				context.lineWidth = 1.4;
				context.beginPath();
				context.moveTo(x, y);
				context.lineTo(x - streak.vx * 0.16, y - streak.vy * 0.16);
				context.stroke();
			}
		}

		let running = false;
		const frame = (time) => {
			draw(time);
			if (running) requestAnimationFrame(frame);
		};
		const start = () => {
			if (running || reduced) return;
			running = true;
			requestAnimationFrame(frame);
		};
		const hero = canvas.parentElement;
		hero.addEventListener("pointermove", (event) => {
			const box = canvas.getBoundingClientRect();
			pointer.x = event.clientX - box.left;
			pointer.y = event.clientY - box.top;
			pointer.on = true;
		});
		hero.addEventListener("pointerleave", () => {
			pointer.on = false;
		});
		new IntersectionObserver(([entry]) => {
			if (entry.isIntersecting) start();
			else running = false;
		}).observe(canvas);
		let pending = 0;
		let builtFor = 0;
		addEventListener("resize", () => {
			// a phone's address bar sliding away changes the height only: the sky is not rebuilt for that
			if (Math.abs(innerWidth - builtFor) < 2) return;
			clearTimeout(pending);
			pending = setTimeout(() => {
				builtFor = innerWidth;
				build();
				draw(0);
			}, 120);
		});
		builtFor = innerWidth;
		build();
		draw(0);
	}

	/* ───────── A star and its two small moons, at the end of the page ───────── */
	const system = $("#system");
	if (system && system.getContext) {
		const context = system.getContext("2d");
		// distance from the star (in the star's radii), size (the same), a turn in seconds, where it starts, and how
		// its orbit lies: how flat it looks from here, and how far it leans
		const MOONS = [
			{ orbit: 5, size: 0.34, turn: 16, start: 0.9, flat: 0.3, lean: -0.22, spin: 0.22 },
			{ orbit: 8.2, size: 0.25, turn: 34, start: 3.6, flat: 0.24, lean: 0.14, spin: -0.15 },
		];
		let width = 0;
		let height = 0;
		let ratio = 1;
		let radius = 20;
		let surface = null;

		let seed = 11;
		const random = () => {
			seed = (seed * 1664525 + 1013904223) >>> 0;
			return seed / 4294967296;
		};

		/** The ground of a moon, painted once: even grey rock, faintly mottled, with shallow craters that fade into it. */
		function rock(tone) {
			const SIDE = 96;
			const made = document.createElement("canvas");
			made.width = made.height = SIDE;
			const g = made.getContext("2d");
			g.fillStyle = `rgb(${tone}, ${tone - 4}, ${tone - 10})`;
			g.fillRect(0, 0, SIDE, SIDE);
			const soft = (x, y, reach, shade, strength) => {
				const patch = g.createRadialGradient(x, y, 0, x, y, reach);
				patch.addColorStop(0, `rgba(${shade}, ${shade - 3}, ${shade - 8}, ${strength})`);
				patch.addColorStop(1, `rgba(${shade}, ${shade - 3}, ${shade - 8}, 0)`);
				g.fillStyle = patch;
				g.fillRect(x - reach, y - reach, reach * 2, reach * 2);
			};
			// gently uneven ground
			for (let i = 0; i < 120; i++) soft(random() * SIDE, random() * SIDE, 6 + random() * 12, random() < 0.5 ? tone - 46 : tone + 44, 0.2);
			// fine grain, all over and all alike
			for (let i = 0; i < 1500; i++) {
				const shade = random() < 0.5 ? tone - 60 : tone + 60;
				g.fillStyle = `rgba(${shade}, ${shade}, ${shade}, 0.1)`;
				g.fillRect(random() * SIDE, random() * SIDE, 1.2, 1.2);
			}
			// craters: a shallow dip, a shade darker in the middle and a shade lighter round it
			for (let i = 0; i < 22; i++) {
				const x = random() * SIDE;
				const y = random() * SIDE;
				const reach = 3 + random() * 8;
				soft(x, y, reach * 1.5, tone + 40, 0.16);
				soft(x, y, reach, tone - 70, 0.3);
			}
			return made;
		}

		function measure() {
			const box = system.getBoundingClientRect();
			width = box.width;
			height = box.height;
			ratio = Math.min(devicePixelRatio || 1, 2);
			system.width = Math.round(width * ratio);
			system.height = Math.round(height * ratio);
			radius = Math.min(width * 0.05, height * 0.105);
			seed = 11;

			// the star's surface, painted once and slid across it: cells of hotter and cooler gas
			const side = 256;
			surface = document.createElement("canvas");
			surface.width = surface.height = side;
			const g = surface.getContext("2d");
			for (let i = 0; i < 1500; i++) {
				const x = random() * side;
				const y = random() * side;
				const reach = 3 + random() * 5.5;
				const hot = random() < 0.55;
				for (const [dx, dy] of [
					[0, 0],
					[side, 0],
					[-side, 0],
					[0, side],
					[0, -side],
				]) {
					// drawn again past each edge, so the picture joins itself when it is slid round
					const cell = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, reach);
					cell.addColorStop(0, hot ? "rgba(255, 244, 210, 0.42)" : "rgba(150, 62, 6, 0.38)");
					cell.addColorStop(1, hot ? "rgba(255, 248, 220, 0)" : "rgba(140, 50, 0, 0)");
					g.fillStyle = cell;
					g.beginPath();
					g.arc(x + dx, y + dy, reach, 0, 6.283);
					g.fill();
				}
			}
			for (const body of MOONS) body.ground = rock(body === MOONS[0] ? 128 : 112);
		}

		function star(t) {
			const x = width / 2;
			const y = height / 2;
			// the light around it: close in, and gone within a radius or so
			const glow = context.createRadialGradient(x, y, radius * 0.9, x, y, radius * 2.3);
			glow.addColorStop(0, "rgba(255, 190, 110, 0.3)");
			glow.addColorStop(0.3, "rgba(255, 170, 90, 0.09)");
			glow.addColorStop(1, "rgba(255, 170, 90, 0)");
			context.fillStyle = glow;
			context.beginPath();
			context.arc(x, y, radius * 2.3, 0, 6.283);
			context.fill();

			// the disc: brightest in the middle, darker and redder toward its edge
			const disc = context.createRadialGradient(x, y, 0, x, y, radius);
			disc.addColorStop(0, "#ffe6a6");
			disc.addColorStop(0.45, "#ffd27a");
			disc.addColorStop(0.8, "#f79f3c");
			disc.addColorStop(0.96, "#c9651a");
			disc.addColorStop(1, "#a34f10");
			context.fillStyle = disc;
			context.beginPath();
			context.arc(x, y, radius, 0, 6.283);
			context.fill();

			// its surface boils: two sheets of hotter and cooler cells slide over each other, at different speeds
			// and in different directions, so the pattern is never the same twice
			context.save();
			context.beginPath();
			context.arc(x, y, radius, 0, 6.283);
			context.clip();
			const side = radius * 3.2;
			for (const [pace, rise, alpha, turn] of [
				[0.11, 0.05, 0.55, 0],
				[-0.07, -0.09, 0.42, 1.9],
			]) {
				const slideX = (((t * pace * side) % side) + side) % side;
				const slideY = (((t * rise * side) % side) + side) % side;
				context.globalAlpha = alpha * (0.85 + 0.15 * Math.sin(t * 1.7 + turn));
				for (const offsetX of [-side, 0]) {
					for (const offsetY of [-side, 0]) {
						context.drawImage(surface, x - side / 2 + slideX + offsetX, y - side / 2 + slideY + offsetY, side, side);
					}
				}
			}
			context.globalAlpha = 1;
			const limb = context.createRadialGradient(x, y, radius * 0.5, x, y, radius);
			limb.addColorStop(0, "rgba(120, 45, 0, 0)");
			limb.addColorStop(0.85, "rgba(120, 45, 0, 0.3)");
			limb.addColorStop(1, "rgba(90, 30, 0, 0.66)");
			context.fillStyle = limb;
			context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
			context.restore();
		}

		/** Where a moon is at `t`, and whether it is on the near side of its orbit. */
		function where(body, t) {
			const angle = body.start + (t / body.turn) * 6.283;
			const reach = body.orbit * radius;
			const flatX = reach * Math.cos(angle);
			const flatY = reach * Math.sin(angle) * body.flat;
			return {
				x: width / 2 + flatX * Math.cos(body.lean) - flatY * Math.sin(body.lean),
				y: height / 2 + flatX * Math.sin(body.lean) + flatY * Math.cos(body.lean),
				near: Math.sin(angle) > 0,
				depth: Math.sin(angle),
			};
		}

		/** A moon: rough, cratered rock that turns slowly, lit on the side that faces the star and black on the other. */
		function moon(body, t) {
			const place = where(body, t);
			const size = Math.max(2.4, body.size * radius * (1 + 0.12 * place.depth));
			const away = Math.hypot(place.x - width / 2, place.y - height / 2) || 1;
			const towardX = (width / 2 - place.x) / away;
			const towardY = (height / 2 - place.y) / away;

			context.save();
			context.beginPath();
			// far from round: a moon this small is a knobbly lump of rock, and its shape turns with it
			for (let i = 0; i <= 44; i++) {
				const angle = (i / 44) * 6.283;
				const round = angle + t * body.spin;
				const lump =
					size *
					(1 +
						0.13 * Math.sin(round * 2 + body.start) +
						0.09 * Math.sin(round * 3 + body.turn) +
						0.06 * Math.sin(round * 5 + body.orbit * 3) +
						0.04 * Math.sin(round * 9 + body.start * 4));
				const px = place.x + Math.cos(angle) * lump;
				const py = place.y + Math.sin(angle) * lump;
				if (i) context.lineTo(px, py);
				else context.moveTo(px, py);
			}
			context.clip();
			// its ground, turning
			context.translate(place.x, place.y);
			context.rotate(t * body.spin);
			context.drawImage(body.ground, -size * 1.5, -size * 1.5, size * 3, size * 3);
			context.setTransform(ratio, 0, 0, ratio, 0, 0);
			// seen from the near side, most of the lit half faces away from us; from the far side, toward us
			const facing = place.near ? 0.85 : 0.3;
			const shade = context.createRadialGradient(
				place.x + towardX * size * facing,
				place.y + towardY * size * facing,
				size * 0.1,
				place.x,
				place.y,
				size * 1.35,
			);
			shade.addColorStop(0, "rgba(255, 236, 205, 0.3)");
			shade.addColorStop(0.3, "rgba(0, 0, 0, 0)");
			shade.addColorStop(0.62, "rgba(0, 0, 0, 0.78)");
			shade.addColorStop(1, "rgba(0, 0, 0, 0.98)");
			context.fillStyle = shade;
			context.fillRect(place.x - size * 1.2, place.y - size * 1.2, size * 2.4, size * 2.4);
			context.restore();
		}

		function draw(time) {
			const t = time / 1000 + 20;
			context.setTransform(ratio, 0, 0, ratio, 0, 0);
			context.clearRect(0, 0, width, height);
			// the paths the moons keep to, barely there
			context.lineWidth = 1;
			context.strokeStyle = "rgba(255, 255, 255, 0.06)";
			for (const body of MOONS) {
				context.beginPath();
				context.ellipse(width / 2, height / 2, body.orbit * radius, body.orbit * radius * body.flat, body.lean, 0, 6.283);
				context.stroke();
			}
			// a moon on the far side of its orbit goes behind the star
			for (const body of MOONS) if (!where(body, t).near) moon(body, t);
			star(t);
			for (const body of MOONS) if (where(body, t).near) moon(body, t);
		}

		let turning = false;
		const frame = (time) => {
			draw(time);
			if (turning) requestAnimationFrame(frame);
		};
		new IntersectionObserver(([entry]) => {
			const seen = entry.isIntersecting && !reduced;
			if (seen && !turning) {
				turning = true;
				requestAnimationFrame(frame);
			} else if (!seen) turning = false;
		}).observe(system);
		let settled = 0;
		addEventListener("resize", () => {
			clearTimeout(settled);
			settled = setTimeout(() => {
				measure();
				draw(0);
			}, 120);
		});
		measure();
		draw(0);
	}
})();
