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

	/* ───────── The sky: galaxies of stars that turn slowly, link up under the pointer, and now and then a shooting star ───────── */
	const canvas = $("#sky");
	if (canvas && canvas.getContext) {
		const context = canvas.getContext("2d");
		// white and silver, a little gold: the sky is black, and nothing in it is purple
		const COLOURS = ["#ffffff", "#e9e9e9", "#ffd76a", "#d5dde8", "#f4ecd8", "#ffffff"];
		const GOLDEN = Math.PI * (3 - Math.sqrt(5));
		let width = 0;
		let height = 0;
		let ratio = 1;
		let clusters = [];
		let stars = [];
		let dust = [];
		let sprites = {};
		let streaks = [];
		let nextStreak = 1.5;
		let drift = 0;
		const pointer = { x: -9999, y: -9999, on: false };

		// a small seeded generator, so the sky is the same on every visit
		let seed = 20261128;
		const random = () => {
			seed = (seed * 1664525 + 1013904223) >>> 0;
			return seed / 4294967296;
		};

		function build() {
			const box = canvas.getBoundingClientRect();
			width = box.width;
			height = box.height;
			ratio = Math.min(devicePixelRatio || 1, 2);
			canvas.width = Math.round(width * ratio);
			canvas.height = Math.round(height * ratio);
			seed = 20261128;
			clusters = [];
			stars = [];
			dust = [];

			// galaxies sit around the edges, leaving the words in the middle readable
			const narrow = width < 700;
			const count = narrow ? 6 : 11;
			for (let i = 0; i < count; i++) {
				const side = i % 2 ? 1 : -1;
				const row = Math.floor(i / 2) / Math.ceil(count / 2);
				clusters.push({
					x: width / 2 + side * width * (narrow ? 0.34 + random() * 0.2 : 0.3 + random() * 0.19),
					y: height * (0.04 + row * 0.62 + random() * 0.08),
					radius: Math.min(Math.max(width, 520), 1400) * (0.045 + random() * 0.04),
					colour: COLOURS[i % COLOURS.length],
					// each turns at its own pace, some the other way
					spin: (0.012 + random() * 0.02) * (random() < 0.5 ? -1 : 1),
					tilt: 0.55 + random() * 0.45,
				});
			}
			for (const [index, cluster] of clusters.entries()) {
				const members = Math.round((cluster.radius * cluster.radius) / 55);
				const turn = random() * 6.28;
				for (let i = 1; i <= members; i++) {
					stars.push({
						cluster: index,
						distance: cluster.radius * Math.sqrt(i / members),
						angle: i * GOLDEN + turn,
						size: random() < 0.06 ? 2.1 : 1.1,
						colour: random() < 0.12 ? "#ffd76a" : cluster.colour,
						phase: random() * 6.28,
						x: 0,
						y: 0,
					});
				}
			}
			for (let i = 0; i < Math.round((width * height) / 2200); i++) {
				dust.push({
					x: random() * width,
					y: random() * height,
					size: random() * 1.1 + 0.2,
					phase: random() * 6.28,
					speed: 0.4 + random() * 1.2,
					depth: 0.2 + random() * 0.8,
					bright: random() < 0.09,
				});
			}

			// the glow is each star's own: one soft disc per colour, drawn under every star of that colour
			sprites = {};
			for (const colour of [...COLOURS, "#ffd76a", "#e4e4e4"]) {
				if (sprites[colour]) continue;
				const sprite = document.createElement("canvas");
				sprite.width = sprite.height = 64;
				const g = sprite.getContext("2d");
				const halo = g.createRadialGradient(32, 32, 0, 32, 32, 32);
				halo.addColorStop(0, colour);
				halo.addColorStop(0.12, colour + "cc");
				halo.addColorStop(0.3, colour + "40");
				halo.addColorStop(1, colour + "00");
				g.fillStyle = halo;
				g.fillRect(0, 0, 64, 64);
				sprites[colour] = sprite;
			}
			place(0);
		}

		/** Where every star is at time `t`: each galaxy turned a little further, seen at its tilt. */
		function place(t) {
			for (const star of stars) {
				const cluster = clusters[star.cluster];
				const angle = star.angle + t * cluster.spin * (1.4 - star.distance / cluster.radius);
				star.x = cluster.x + star.distance * Math.cos(angle);
				star.y = cluster.y + star.distance * Math.sin(angle) * cluster.tilt;
			}
		}

		function nearest() {
			if (!pointer.on) return null;
			let best = null;
			let bestDistance = 60 * 60;
			for (const star of stars) {
				const d = (star.x - pointer.x) ** 2 + (star.y - pointer.y) ** 2;
				if (d < bestDistance) {
					bestDistance = d;
					best = star;
				}
			}
			return best;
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
			nextStreak = t + 1.2 + random() * 3.2;
		}

		let last = 0;
		function draw(time) {
			const t = time / 1000;
			const step = Math.min(0.05, Math.max(0, t - last));
			last = t;
			context.setTransform(ratio, 0, 0, ratio, 0, 0);
			context.clearRect(0, 0, width, height);
			context.globalCompositeOperation = "lighter";

			// far stars drift sideways, the near ones faster, and fall behind as the page scrolls
			drift += step * 4;
			for (const mote of dust) {
				let x = (mote.x + drift * mote.depth) % width;
				if (x < 0) x += width;
				let y = (mote.y - scrollY * 0.12 * mote.depth) % height;
				if (y < 0) y += height;
				context.globalAlpha = 0.2 + 0.35 * mote.depth * (0.6 + 0.4 * Math.sin(t * mote.speed + mote.phase));
				if (mote.bright) {
					// a near star: its glow breathes, and it has a four-pointed flare
					const beat = 0.55 + 0.45 * Math.sin(t * mote.speed * 1.6 + mote.phase);
					const reach = 9 + 9 * beat;
					context.globalAlpha = 0.35 + 0.55 * beat;
					context.drawImage(sprites["#e4e4e4"], x - reach, y - reach, reach * 2, reach * 2);
					context.fillStyle = "#ffffff";
					context.fillRect(x - reach * 0.7, y - 0.4, reach * 1.4, 0.8);
					context.fillRect(x - 0.4, y - reach * 0.7, 0.8, reach * 1.4);
				} else {
					context.fillStyle = "#e4e4e4";
					context.fillRect(x, y, mote.size, mote.size);
				}
			}

			place(t);
			const focus = nearest();
			if (focus) {
				// link the star under the pointer to its closest neighbours, as the app does for a paper
				const near = stars
					.filter((star) => star !== focus && star.cluster === focus.cluster)
					.map((star) => ({ star, d: (star.x - focus.x) ** 2 + (star.y - focus.y) ** 2 }))
					.sort((a, b) => a.d - b.d)
					.slice(0, 7);
				context.globalAlpha = 0.75;
				context.strokeStyle = "#ffffff";
				context.lineWidth = 0.8;
				context.beginPath();
				let from = focus;
				for (const { star } of near) {
					context.moveTo(from.x, from.y);
					context.lineTo(star.x, star.y);
					from = star;
				}
				context.stroke();
				context.globalAlpha = 1;
				context.strokeStyle = "#ffd76a";
				context.lineWidth = 1.4;
				context.beginPath();
				context.arc(focus.x, focus.y, 6, 0, 6.29);
				context.stroke();
			}

			for (const star of stars) {
				const lit = focus && star.cluster === focus.cluster;
				context.globalAlpha = (lit ? 0.95 : 0.55) + 0.3 * Math.sin(t * 1.3 + star.phase);
				const reach = star.size * (lit ? 7 : 4.5);
				context.drawImage(sprites[star.colour], star.x - reach, star.y - reach, reach * 2, reach * 2);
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
				context.globalAlpha = 1;
				context.strokeStyle = tail;
				context.lineWidth = 1.4;
				context.beginPath();
				context.moveTo(x, y);
				context.lineTo(x - streak.vx * 0.16, y - streak.vy * 0.16);
				context.stroke();
			}
			context.globalAlpha = 1;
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
			if (reduced) draw(0);
		});
		hero.addEventListener("pointerleave", () => {
			pointer.on = false;
			if (reduced) draw(0);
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
})();
