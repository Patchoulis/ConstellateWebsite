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

	/* ───────── Snap: on a wide window with a mouse, the page glides from one screen-sized section to the next ───────── */
	const snaps = matchMedia("(min-width: 1021px) and (min-height: 640px) and (hover: hover)");
	{
		const BAR = 57;
		let gliding = 0;
		let rested = 0;
		let turned = 0;
		let settle = 0;
		let from = scrollY;
		// where a glide is going (which stop, and which way), and how much more the wheel has turned since it set off
		let aim = 0;
		let heading = 0;
		let more = 0;
		let retargeted = 0;
		/** Where the page can rest: the top of each section, and the picture of the app in the middle of the screen. */
		const stops = () => {
			const most = document.documentElement.scrollHeight - innerHeight;
			const found = $$(".hero-inner, .window.hero-shot, main > .section, .closing").map((element) => {
				const box = element.getBoundingClientRect();
				const top = element.classList.contains("hero-shot") ? box.top + box.height / 2 - (innerHeight + BAR) / 2 : box.top - BAR;
				return { at: Math.max(0, Math.min(most, Math.round(top + scrollY))), tall: box.height > innerHeight - BAR + 40 ? box.height : 0 };
			});
			found.push({ at: most, tall: 0 });
			return found;
		};
		/** Glides to `to`, gently: slow away, slow to rest. Anything the reader does stops it. */
		function glide(to) {
			cancelAnimationFrame(gliding);
			const start = scrollY;
			const far = to - start;
			if (Math.abs(far) < 2) return;
			const long = Math.max(360, Math.min(680, 280 + Math.abs(far) * 0.4));
			const began = performance.now();
			const root = document.documentElement;
			root.style.scrollBehavior = "auto";
			const step = (now) => {
				const part = Math.min(1, (now - began) / long);
				const eased = part < 0.5 ? 4 * part ** 3 : 1 - (-2 * part + 2) ** 3 / 2;
				scrollTo(0, start + far * eased);
				if (part < 1) gliding = requestAnimationFrame(step);
				else {
					gliding = 0;
					rested = now;
					from = scrollY;
					root.style.scrollBehavior = "";
				}
			};
			gliding = requestAnimationFrame(step);
		}
		const halt = () => {
			if (!gliding) return;
			cancelAnimationFrame(gliding);
			gliding = 0;
			document.documentElement.style.scrollBehavior = "";
		};
		/** The stop the page is at or nearest, and whether it is in the middle of a section taller than the screen. */
		const here = (all) => {
			let nearest = 0;
			for (let i = 1; i < all.length; i++) if (Math.abs(all[i].at - scrollY) < Math.abs(all[nearest].at - scrollY)) nearest = i;
			return nearest;
		};
		const inside = (all, way) => {
			// within a section taller than the screen, the page scrolls as usual until its end comes into view
			for (const stop of all) {
				if (!stop.tall) continue;
				const end = stop.at + stop.tall - (innerHeight - BAR);
				if (way > 0 ? scrollY >= stop.at - 2 && scrollY < end - 2 : scrollY > stop.at + 2 && scrollY <= end + 2) return true;
			}
			return false;
		};
		// the wheel: as soon as it turns, the page sets off for the next section in that direction
		addEventListener(
			"wheel",
			(event) => {
				if (!snaps.matches || reduced || event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
				if (lightboxOpen()) return;
				const now = performance.now();
				if (gliding) {
					// the wheel is still being turned: the page carries on to the section after, or turns back
					event.preventDefault();
					const turn = Math.sign(event.deltaY);
					more = turn === heading ? more + Math.abs(event.deltaY) : 400;
					if (turn && more > 150 && now - retargeted > 170) {
						const known = stops();
						const onward = Math.max(0, Math.min(known.length - 1, aim + turn));
						more = 0;
						retargeted = now;
						if (onward !== aim) {
							aim = onward;
							heading = turn;
							glide(known[aim].at);
						}
					}
					return;
				}
				if (now - rested < 110) {
					// what is left of the turn that brought the page here does not carry it on
					event.preventDefault();
					return;
				}
				const way = Math.sign(event.deltaY);
				const all = stops();
				if (!way || inside(all, way)) return;
				event.preventDefault();
				turned += event.deltaY;
				if (Math.abs(turned) < 8) return;
				turned = 0;
				const at = here(all);
				// from between two stops, the next one in the wheel's direction; from a stop, the one after it
				let next = at;
				if (Math.abs(all[at].at - scrollY) < 6 || Math.sign(all[at].at - scrollY) !== way) next = at + way;
				next = Math.max(0, Math.min(all.length - 1, next));
				aim = next;
				heading = way;
				more = 0;
				retargeted = now;
				glide(all[next].at);
			},
			{ passive: false },
		);
		// the keyboard, the scrollbar and links: once the page has stopped away from a section, it settles on one
		addEventListener(
			"scroll",
			() => {
				if (!snaps.matches || reduced || gliding) return;
				clearTimeout(settle);
				settle = setTimeout(() => {
					if (gliding || lightboxOpen()) return;
					const all = stops();
					const way = Math.sign(scrollY - from) || 1;
					if (inside(all, way)) {
						from = scrollY;
						return;
					}
					const at = here(all);
					let next = at;
					// a little way out of a section is enough to go on to the next
					if (Math.sign(all[at].at - scrollY) !== way && Math.abs(scrollY - from) > innerHeight * 0.04) next = at + way;
					next = Math.max(0, Math.min(all.length - 1, next));
					from = all[next].at;
					glide(all[next].at);
				}, 130);
			},
			{ passive: true },
		);
		for (const kind of ["pointerdown", "keydown", "touchstart"]) addEventListener(kind, halt, { passive: true });
	}
	function lightboxOpen() {
		const box = $("#lightbox");
		return Boolean(box && box.open);
	}

	/* ───────── How much the device can take ───────── */
	// "full": everything, every frame, and the pointer stirs the gas.
	// "lite": the same pictures a few times a second, like a film, and nothing answers the pointer.
	// "still": one picture.
	// A device starts where its hardware suggests, and is moved down when frames come slowly. `?sky=full|lite|still`
	// in the address chooses one, for looking at each.
	const asked = /[?&]sky=(full|lite|still)\b/.exec(location.search);
	const weak =
		(navigator.hardwareConcurrency || 8) <= 2 ||
		(navigator.deviceMemory || 8) <= 2 ||
		Boolean(navigator.connection && navigator.connection.saveData);
	let tier = asked ? asked[1] : reduced ? "still" : weak ? "lite" : "full";
	// Within "full", how much is spent on the gas: 2, a fine fluid; 1, a coarser one on a smaller picture; 0, no fluid
	// (the gas still parts for the pointer, more simply). A device starts where its hardware suggests and is taken
	// down a step at a time while frames come slowly, before it is ever given the film. `?power=0|1|2` chooses.
	const wanted = /[?&]power=([012])\b/.exec(location.search);
	let power = wanted ? Number(wanted[1]) : (navigator.hardwareConcurrency || 8) >= 8 && (navigator.deviceMemory || 8) >= 8 ? 2 : 1;
	const LITE_GAP = 100; // milliseconds between the frames of the film
	function lower(to) {
		tier = to;
		document.documentElement.dataset.tier = to;
	}
	lower(tier);
	document.documentElement.dataset.power = String(power);

	/**
	 * Draws `draw` while `element` is on screen, at the pace of the device's tier, and watches how long frames take:
	 * a device that cannot keep up with "full" is given the film, and one that cannot keep up with the film a still.
	 */
	function animate(element, draw) {
		let on = false;
		let timer = 0;
		let last = 0;
		let gaps = [];
		const tick = (time) => {
			if (!on) return;
			if (last) gaps.push(time - last);
			last = time;
			if (gaps.length >= 45 && !asked) {
				const middle = gaps.sort((a, b) => a - b)[Math.floor(gaps.length / 2)];
				if (tier === "full" && middle > 24) {
					if (power > 0 && !wanted) power -= 1;
					else if (middle > 30) lower("lite");
					document.documentElement.dataset.power = String(power);
				} else if (tier === "lite" && middle > LITE_GAP * 2.5) lower("still");
				gaps = [];
			}
			draw(time);
			if (tier === "still") on = false;
			else if (tier === "lite") timer = setTimeout(() => requestAnimationFrame(tick), LITE_GAP - 16);
			else requestAnimationFrame(tick);
		};
		new IntersectionObserver(([entry]) => {
			if (entry.isIntersecting && !on && tier !== "still") {
				on = true;
				last = 0;
				gaps = [];
				requestAnimationFrame(tick);
			} else if (!entry.isIntersecting) {
				on = false;
				clearTimeout(timer);
			}
		}).observe(element);
	}

	/**
	 * A picture painted by the graphics card: a canvas and the shader that fills it, or null where there is no WebGL
	 * (or only a slow imitation of it), in which case the picture is drawn the plain way instead. WebGL 1, with no
	 * extensions: what every browser that has WebGL at all has.
	 */
	function shaded(width, height, fragment, names) {
		const made = document.createElement("canvas");
		made.width = width;
		made.height = height;
		const options = {
			alpha: true,
			premultipliedAlpha: true,
			antialias: false,
			depth: false,
			stencil: false,
			powerPreference: "low-power",
			failIfMajorPerformanceCaveat: !/[?&]gl=any\b/.test(location.search),
		};
		let gl = null;
		try {
			gl = made.getContext("webgl", options) || made.getContext("experimental-webgl", options);
		} catch (error) {
			gl = null;
		}
		if (!gl) return null;
		const compiled = (kind, source) => {
			const shader = gl.createShader(kind);
			gl.shaderSource(shader, source);
			gl.compileShader(shader);
			return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
		};
		const precise = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
		const precision = `precision ${precise && precise.precision > 0 ? "highp" : "mediump"} float;\n`;
		const corners = compiled(gl.VERTEX_SHADER, "attribute vec2 corner;void main(){gl_Position=vec4(corner,0.,1.);}");
		/** A program of this picture's: `source` painted over the whole of whatever is drawn into. */
		const build = (source, uniforms, noisy) => {
			const paint = compiled(gl.FRAGMENT_SHADER, precision + (noisy ? NOISE : "") + source);
			if (!corners || !paint) return null;
			const program = gl.createProgram();
			gl.attachShader(program, corners);
			gl.attachShader(program, paint);
			gl.bindAttribLocation(program, 0, "corner");
			gl.linkProgram(program);
			if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
			const at = {};
			for (const name of uniforms) at[name] = gl.getUniformLocation(program, name);
			return { program, at };
		};
		const main = build(fragment, names, true);
		if (!main) return null;
		// one triangle that covers the whole picture
		gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
		gl.enableVertexAttribArray(0);
		gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
		const picture = { canvas: made, gl, at: main.at, build, lost: false };
		// a graphics card can be taken away (another tab, a driver): the plain way of drawing takes over
		made.addEventListener("webglcontextlost", (event) => {
			event.preventDefault();
			picture.lost = true;
		});
		picture.size = (w, h) => {
			made.width = w;
			made.height = h;
		};
		/** Makes this picture's own program the one in use, drawing onto its canvas. */
		picture.ready = () => {
			gl.useProgram(main.program);
			gl.bindFramebuffer(gl.FRAMEBUFFER, null);
			gl.viewport(0, 0, made.width, made.height);
		};
		picture.paint = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
		picture.ready();
		return picture;
	}

	// Smooth noise and noise laid over itself at finer scales, for both shaders.
	const NOISE = `
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
float billow(vec2 p){float s=0.,w=.5;for(int i=0;i<4;i++){s+=w*noise(p);p=p*2.03+vec2(11.7,5.3);w*=.5;}return s/.9375;}`;

	// The nebulae: billowing gas bent into wisps, thick where a nebula is and gone beyond it, with lanes of dust;
	// warm where it is dense and sea-green where it thins. It churns slowly. And it is a fluid to the pointer: each
	// place the pointer has just been pushes the gas outward and along with it, and once the pointer has gone the gas
	// rushes back in, past where it was, before it comes to rest (uTrail: where, and how long ago; uPush: which way).
	const GAS = `
#define GRAIN 230.
#define FLOOR .34
#define GAIN 4.4
#define CAP .2
uniform vec2 uSize;uniform float uTime;uniform float uDot;uniform vec3 uNebula[7];uniform vec4 uTrail[8];uniform vec2 uPush[8];uniform sampler2D uFlow;uniform float uFluid;
void main(){
 vec2 p=vec2(gl_FragCoord.x,uSize.y-gl_FragCoord.y)/uSize.y;
 float body=0.;
 for(int i=0;i<7;i++){vec2 d=p-uNebula[i].xy;body+=exp(-dot(d,d)/(uNebula[i].z*uNebula[i].z));}
 body=min(body,1.);
 if(body<.02){gl_FragColor=vec4(0.);return;}
 vec2 q=p;float cleared=0.,rush=0.;
 for(int i=0;i<8;i++){vec2 d=p-uTrail[i].xy;float age=uTrail[i].z;float g=exp(-dot(d,d)/(4200.*uDot*uDot))*(1.-age);
  float f=exp(-3.*age)*cos(5.*age);q-=(d*1.5+uPush[i]*.03)*g*f;cleared+=g*max(f,0.);rush+=g*max(-f,0.);}
 vec4 flow=texture2D(uFlow,gl_FragCoord.xy/uSize)*uFluid;
 q-=vec2(flow.x*uSize.x/uSize.y,-flow.y);cleared+=flow.z;
 float t=uTime*.02;
 vec2 u=q/(uDot*GRAIN);
 vec2 bend=vec2(billow(u+vec2(1.7,9.2)+t),billow(u+vec2(8.3,2.8)-t));
 float gas=billow(u+2.6*bend+vec2(t*.7,-t*.4));
 float threads=1.-abs(2.*billow(u*2.1+3.1*bend.yx)-1.);
 float dust=billow(u*1.4+20.+2.*bend.x);
 float thick=max(0.,gas-FLOOR)*GAIN*(.55+.75*threads*threads)*pow(body,1.25)*clamp((dust-.3)*3.4,0.,1.);
 thick=min(thick*(1.+2.2*rush),1.)*(1.-min(cleared*.9,.92));
 float warm=clamp((gas-.42)*3.+(bend.x-.5)*1.4,0.,1.);
 vec3 tint=mix(vec3(.38,.69,.73),vec3(.91,.66,.41),warm)+vec3(.09,.2,.3)*thick*thick*warm;
 float a=min(CAP,thick*.3);
 gl_FragColor=vec4(tint*a,a);
}`;

	// The star: a ball of gas whose surface boils (cells of hotter and cooler gas that drift and change), darker
	// and redder toward its edge, with a soft light close around it.
	const STAR = `
uniform vec2 uSize;uniform float uTime;
void main(){
 vec2 s=(gl_FragCoord.xy/uSize-.5)*2./.42;
 float r=length(s);
 float glow=.3*exp(-(max(r,1.)-1.)*3.2)*smoothstep(2.38,1.7,r);
 vec3 lit=vec3(1.,.72,.42)*glow;
 if(r>1.01){gl_FragColor=vec4(lit,glow);return;}
 float z=sqrt(max(0.,1.-r*r));
 vec2 w=s*(1.+.45*(1.-z));
 float t=uTime;
 float a=billow(w*3.2+vec2(t*.09,t*.04));
 float b=billow(w*6.5-vec2(t*.06,-t*.08)+a*1.5);
 float cells=1.-abs(2.*billow(w*9.+b*2.+vec2(0.,t*.05))-1.);
 float heat=.5*a+.5*b+.12*(cells-.5);
 vec3 c=mix(vec3(.86,.42,.1),vec3(1.,.7,.28),smoothstep(.3,.62,heat));
 c=mix(c,vec3(1.,.86,.52),smoothstep(.58,.9,heat));
 c*=mix(.48,1.,pow(z,.55));
 float edge=smoothstep(1.01,.97,r);
 gl_FragColor=vec4(mix(lit,c,edge),mix(glow,1.,edge));
}`;

	// ── The fluid: a small grid the graphics card works out, a few times smaller than the screen ──
	// How the gas is flowing at each place (MOVE carries the flow along itself and adds the pointer's push and the
	// pull of gas into where it has been cleared); then no gas is made or lost (APART, PRESS, EASE: the flow is evened
	// out, which is what makes it curl round the pointer instead of piling up); then the gas itself is carried by the
	// flow (MOVE again: how far each bit has been moved from its place, and how much has been cleared away).
	const MOVE = `
uniform sampler2D uField;uniform sampler2D uVel;uniform sampler2D uState;uniform vec2 uTexel;uniform float uDt;uniform vec4 uKeep;
uniform float uCarry;uniform vec4 uSplat;uniform vec3 uAdd;uniform float uRadial;uniform float uInflow;uniform float uAspect;
void main(){vec2 uv=gl_FragCoord.xy*uTexel;vec2 v=texture2D(uVel,uv).xy;
 vec4 f=texture2D(uField,uv-v*uDt)*uKeep;
 f.xy+=v*uDt*uCarry;
 vec2 d=uv-uSplat.xy;d.x*=uAspect;float g=exp(-dot(d,d)/uSplat.z)*uSplat.w;
 f.xyz+=uAdd*g;
 f.xy+=d/(length(d)+.0001)*g*uRadial*vec2(1./uAspect,1.);
 if(uInflow>0.){float l=texture2D(uState,uv-vec2(uTexel.x,0.)).z,r=texture2D(uState,uv+vec2(uTexel.x,0.)).z;
  float b=texture2D(uState,uv-vec2(0.,uTexel.y)).z,t=texture2D(uState,uv+vec2(0.,uTexel.y)).z;
  f.xy+=vec2(r-l,t-b)*uInflow*uDt;}
 f.z=clamp(f.z,0.,1.);
 gl_FragColor=f;}`;
	const APART = `
uniform sampler2D uVel;uniform vec2 uTexel;
void main(){vec2 uv=gl_FragCoord.xy*uTexel;
 float l=texture2D(uVel,uv-vec2(uTexel.x,0.)).x,r=texture2D(uVel,uv+vec2(uTexel.x,0.)).x;
 float b=texture2D(uVel,uv-vec2(0.,uTexel.y)).y,t=texture2D(uVel,uv+vec2(0.,uTexel.y)).y;
 gl_FragColor=vec4(.5*(r-l+t-b),0.,0.,1.);}`;
	const PRESS = `
uniform sampler2D uPressure;uniform sampler2D uSpread;uniform vec2 uTexel;
void main(){vec2 uv=gl_FragCoord.xy*uTexel;
 float l=texture2D(uPressure,uv-vec2(uTexel.x,0.)).x,r=texture2D(uPressure,uv+vec2(uTexel.x,0.)).x;
 float b=texture2D(uPressure,uv-vec2(0.,uTexel.y)).x,t=texture2D(uPressure,uv+vec2(0.,uTexel.y)).x;
 gl_FragColor=vec4((l+r+b+t-texture2D(uSpread,uv).x)*.25,0.,0.,1.);}`;
	const EASE = `
uniform sampler2D uVel;uniform sampler2D uPressure;uniform vec2 uTexel;
void main(){vec2 uv=gl_FragCoord.xy*uTexel;
 float l=texture2D(uPressure,uv-vec2(uTexel.x,0.)).x,r=texture2D(uPressure,uv+vec2(uTexel.x,0.)).x;
 float b=texture2D(uPressure,uv-vec2(0.,uTexel.y)).x,t=texture2D(uPressure,uv+vec2(0.,uTexel.y)).x;
 vec2 v=texture2D(uVel,uv).xy-.5*vec2(r-l,t-b);
 gl_FragColor=vec4(v,0.,1.);}`;

	/**
	 * The fluid of one painted picture, or null where the graphics card cannot keep the numbers it needs (it wants
	 * textures of half-precision numbers that can be drawn into and read smoothly; nearly every card has them, and
	 * where one has not, the gas answers the pointer in the simpler way it did before).
	 */
	function fluid(picture, wide, tall) {
		const gl = picture.gl;
		const half = gl.getExtension("OES_texture_half_float");
		if (!half || !gl.getExtension("OES_texture_half_float_linear")) return null;
		const sheet = () => {
			const texture = gl.createTexture();
			gl.bindTexture(gl.TEXTURE_2D, texture);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, wide, tall, 0, gl.RGBA, half.HALF_FLOAT_OES, null);
			const buffer = gl.createFramebuffer();
			gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
			gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
			if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) return null;
			gl.clearColor(0, 0, 0, 0);
			gl.clear(gl.COLOR_BUFFER_BIT);
			return { texture, buffer };
		};
		// two of each, read from one and written to the other, then swapped
		const pair = () => {
			const read = sheet();
			const write = sheet();
			return read && write ? { read, write } : null;
		};
		const turn = (both) => {
			const was = both.read;
			both.read = both.write;
			both.write = was;
		};
		const speed = pair();
		const state = pair();
		const pressure = pair();
		const spread = sheet();
		const move = picture.build(MOVE, [
			"uField",
			"uVel",
			"uState",
			"uTexel",
			"uDt",
			"uKeep",
			"uCarry",
			"uSplat",
			"uAdd",
			"uRadial",
			"uInflow",
			"uAspect",
		]);
		const apart = picture.build(APART, ["uVel", "uTexel"]);
		const press = picture.build(PRESS, ["uPressure", "uSpread", "uTexel"]);
		const ease = picture.build(EASE, ["uVel", "uPressure", "uTexel"]);
		gl.bindFramebuffer(gl.FRAMEBUFFER, null);
		if (!speed || !state || !pressure || !spread || !move || !apart || !press || !ease) return null;

		const into = (program, target) => {
			gl.useProgram(program.program);
			gl.bindFramebuffer(gl.FRAMEBUFFER, target.buffer);
			gl.viewport(0, 0, wide, tall);
			gl.uniform2f(program.at.uTexel, 1 / wide, 1 / tall);
			return program.at;
		};
		const from = (unit, texture, where) => {
			gl.activeTexture(gl.TEXTURE0 + unit);
			gl.bindTexture(gl.TEXTURE_2D, texture);
			gl.uniform1i(where, unit);
		};
		const done = () => gl.drawArrays(gl.TRIANGLES, 0, 3);

		return {
			/** The gas as it stands: how far it has been moved (x, y) and how much has been cleared (z). */
			texture: () => state.read.texture,
			/**
			 * One moment on. `hand` is the pointer: whether it is there, where (0 to 1 across and up), how fast it is
			 * going (the same, a second), how round a dot is here, and whether it has just burst outward (a click).
			 */
			step(dt, hand) {
				const reach = hand.reach * hand.reach;
				// the flow: carried along itself, pushed by the pointer, and drawn into what has been cleared
				let at = into(move, speed.write);
				from(0, speed.read.texture, at.uField);
				from(1, speed.read.texture, at.uVel);
				from(2, state.read.texture, at.uState);
				const lasting = Math.pow(0.3, dt);
				gl.uniform1f(at.uDt, dt);
				gl.uniform4f(at.uKeep, lasting, lasting, 1, 1);
				gl.uniform1f(at.uCarry, 0);
				gl.uniform4f(at.uSplat, hand.x, hand.y, reach, hand.on ? 1 : 0);
				gl.uniform3f(at.uAdd, hand.vx * 0.36, hand.vy * 0.36, 0);
				gl.uniform1f(at.uRadial, hand.burst ? 1.6 : Math.min(0.5, Math.hypot(hand.vx, hand.vy) * 0.12));
				gl.uniform1f(at.uInflow, 0.5);
				gl.uniform1f(at.uAspect, hand.aspect);
				done();
				turn(speed);
				// no gas is made or lost: the flow is evened out
				at = into(apart, spread);
				from(0, speed.read.texture, at.uVel);
				done();
				for (let i = 0; i < hand.rounds; i++) {
					at = into(press, pressure.write);
					from(0, pressure.read.texture, at.uPressure);
					from(1, spread.texture, at.uSpread);
					done();
					turn(pressure);
				}
				at = into(ease, speed.write);
				from(0, speed.read.texture, at.uVel);
				from(1, pressure.read.texture, at.uPressure);
				done();
				turn(speed);
				// the gas: carried by the flow, drifting back to its place; and cleared where the pointer is, for as
				// long as it is there
				at = into(move, state.write);
				from(0, state.read.texture, at.uField);
				from(1, speed.read.texture, at.uVel);
				from(2, state.read.texture, at.uState);
				const back = Math.pow(0.5, dt);
				gl.uniform1f(at.uDt, dt);
				gl.uniform4f(at.uKeep, back, back, Math.pow(0.12, dt), 1);
				gl.uniform1f(at.uCarry, 1);
				gl.uniform4f(at.uSplat, hand.x, hand.y, reach, hand.on ? 1 : 0);
				gl.uniform3f(at.uAdd, 0, 0, 6 * dt);
				gl.uniform1f(at.uRadial, 0);
				gl.uniform1f(at.uInflow, 0);
				gl.uniform1f(at.uAspect, hand.aspect);
				done();
				turn(state);
				gl.bindFramebuffer(gl.FRAMEBUFFER, null);
			},
		};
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
		// the gas, where the graphics card paints it, and where the pointer has lately been in it
		let gas = null;
		let flowing = null;
		let fitted = -1;
		let burst = false;
		// rings that spread from a click, lighting the stars as they pass
		let ripples = [];
		let clock = 0;
		let lobes = new Float32Array(21);
		const trail = [];
		const spots = new Float32Array(32);
		const pushes = new Float32Array(16);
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
			if (!gas) {
				gas = shaded(2, 2, GAS, ["uSize", "uTime", "uDot", "uNebula", "uTrail", "uPush", "uFlow", "uFluid"]);
				if (gas) {
					// the gas is a layer of its own under the stars: the graphics card shows it without it being copied
					gas.canvas.id = "gas";
					gas.canvas.setAttribute("aria-hidden", "true");
					canvas.before(gas.canvas);
				}
			}
			if (gas) {
				// the gas is soft, so half the screen's dots are plenty for it, and fewer on a device with less to spare
				const across = Math.min(960, Math.max(2, Math.round(width * [0.34, 0.42, 0.5][power])));
				gas.size(across, Math.max(2, Math.round((height * across) / width)));
				lobes = new Float32Array(21).fill(-9);
				nebulae
					.slice(0, 7)
					.forEach((nebula, index) => lobes.set([nebula.x / height, nebula.y / height, (nebula.reach / height) * 0.9], index * 3));
				for (let i = nebulae.length; i < 7; i++) lobes[i * 3 + 2] = 0.001;
				trail.length = 0;
				// the fluid's grid: a dot of it for every nine or so of the screen's
				const wide = Math.max(48, Math.min(224, Math.round(width / (power === 2 ? 9 : 14))));
				flowing = power > 0 ? fluid(gas, wide, Math.max(32, Math.min(320, Math.round((wide * height) / width)))) : null;
				fitted = power;
			} else {
				// no graphics card to paint with: the gas is painted once as two sheets, which are moved
				for (const nebula of nebulae) nebula.sheets = [cloud(nebula, 0), cloud(nebula, 1)];
			}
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

			const going = tier === "full" && pointer.on && pointer.seen;
			const moveX = going ? pointer.x - pointer.lastX : 0;
			const moveY = going ? pointer.y - pointer.lastY : 0;
			pointer.lastX = pointer.x;
			pointer.lastY = pointer.y;
			pointer.seen = pointer.on;
			clock = t;
			// the device has been found to have less to spare than it seemed: the gas is fitted to it again
			if (gas && fitted !== power) build();
			if (gas && !gas.lost) {
				const moved = Math.hypot(moveX, moveY);
				const live = tier === "full";
				if (flowing && live) {
					// the fluid: the pointer pushes it along and aside, and holds the gas clear for as long as it stays
					const dt = Math.max(0.004, step);
					flowing.step(dt, {
						on: pointer.on,
						x: pointer.x / width,
						y: 1 - pointer.y / height,
						vx: Math.max(-3, Math.min(3, moveX / width / dt)),
						vy: Math.max(-3, Math.min(3, -moveY / height / dt)),
						reach: 58 / height,
						aspect: width / height,
						burst,
						rounds: power === 2 ? 12 : 6,
					});
					burst = false;
					trail.length = 0;
				} else if (live) {
					// without the fluid: each place the pointer has been pushes the gas out and lets it rush back, and the
					// place it rests at stays clear
					for (const spot of trail) spot.age += step / 1.7;
					while (trail.length && trail[0].age >= 1) trail.shift();
					const head = trail[trail.length - 1];
					if (moved > 0.5 && moved < 400 && (!head || Math.hypot(pointer.x - head.x, pointer.y - head.y) > 24)) {
						if (trail.length === 8) trail.shift();
						trail.push({ x: pointer.x, y: pointer.y, vx: moveX / moved, vy: moveY / moved, age: 0 });
					} else if (head && pointer.on) head.age = 0;
				}
				spots.fill(0);
				pushes.fill(0);
				for (let i = 0; i < 8; i++) {
					const spot = trail[i];
					spots.set(spot ? [spot.x / height, spot.y / height, spot.age, 1] : [-9, -9, 1, 0], i * 4);
					if (spot) pushes.set([spot.vx, spot.vy], i * 2);
				}
				const { gl, at } = gas;
				gas.ready();
				gl.uniform2f(at.uSize, gas.canvas.width, gas.canvas.height);
				gl.uniform1f(at.uTime, t % 3000);
				// one screen dot, in the shader's unit (the height of the picture)
				gl.uniform1f(at.uDot, 1 / height);
				gl.uniform3fv(at.uNebula, lobes);
				gl.uniform4fv(at.uTrail, spots);
				gl.uniform2fv(at.uPush, pushes);
				gl.activeTexture(gl.TEXTURE0);
				gl.bindTexture(gl.TEXTURE_2D, flowing ? flowing.texture() : null);
				gl.uniform1i(at.uFlow, 0);
				gl.uniform1f(at.uFluid, flowing ? 1 : 0);
				gas.paint();
			} else {
				// the plain way: two sheets of gas turn, swell and drift against each other, one brightening as the other dims
				for (const nebula of nebulae) {
					if (!nebula.sheets) nebula.sheets = [cloud(nebula, 0), cloud(nebula, 1)];
					for (const [index, sheet] of nebula.sheets.entries()) {
						const way = index ? -1 : 1;
						const slow = t * 0.045 + nebula.breath;
						const size = sheet.span * (1 + 0.07 * Math.sin(slow * 1.3 + index * 2));
						context.save();
						context.translate(nebula.x + way * 14 * Math.sin(slow * 0.9), nebula.y + way * 9 * Math.cos(slow * 0.7));
						context.rotate(way * 0.16 * Math.sin(slow * 0.6 + index));
						context.globalAlpha = 0.55 + 0.4 * Math.sin(slow * 1.7 + index * Math.PI);
						context.drawImage(sheet.picture, -size / 2, -size / 2, size, size);
						context.restore();
					}
				}
				context.globalAlpha = 1;
			}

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
			if (pointer.on && tier === "full") {
				const under = resting.find((nebula) => (nebula.x - pointer.x) ** 2 + (nebula.y - pointer.y) ** 2 < nebula.reach ** 2);
				if (under) under.began = t;
			}
			if (t > nextFigure && resting.length) {
				resting[Math.floor(random() * resting.length)].began = t;
				nextFigure = t + 3.5 + random() * 4;
			}

			const answering = tier === "full";
			let closest = 38;
			let touched = null;
			let touchedIn = null;
			ripples = ripples.filter((ripple) => t - ripple.born < 1.4);
			for (const nebula of nebulae) {
				const now = stage(nebula, t);
				for (const star of nebula.stars) {
					// a star gives way to the pointer and is carried a little along with it, then swings back to its place
					let near = 0;
					let lit = 0;
					if (answering) {
						const dx = star.x + (star.ox || 0) - pointer.x;
						const dy = star.y + (star.oy || 0) - pointer.y;
						const away = Math.hypot(dx, dy) || 1;
						if (pointer.on && away < 150) {
							near = (1 - away / 150) ** 2;
							star.vx = (star.vx || 0) + ((dx / away) * 900 * near + (moveX / Math.max(step, 0.008)) * 0.5 * near) * step;
							star.vy = (star.vy || 0) + ((dy / away) * 900 * near + (moveY / Math.max(step, 0.008)) * 0.5 * near) * step;
							if (away < closest) {
								closest = away;
								touched = star;
								touchedIn = nebula;
							}
						}
						for (const ripple of ripples) {
							const from = Math.hypot(star.x - ripple.x, star.y - ripple.y);
							const front = (t - ripple.born) * 520;
							const hit = Math.exp(-(((from - front) / 34) ** 2)) * Math.max(0, 1 - (t - ripple.born) / 1.4);
							lit = Math.max(lit, hit);
							if (hit > 0.02 && from > 1) {
								star.vx = (star.vx || 0) + ((star.x - ripple.x) / from) * 260 * hit * step;
								star.vy = (star.vy || 0) + ((star.y - ripple.y) / from) * 260 * hit * step;
							}
						}
						star.vx = ((star.vx || 0) - (star.ox || 0) * 34 * step) * (1 - Math.min(1, 5 * step));
						star.vy = ((star.vy || 0) - (star.oy || 0) * 34 * step) * (1 - Math.min(1, 5 * step));
						star.ox = (star.ox || 0) + star.vx * step;
						star.oy = (star.oy || 0) + star.vy * step;
					}
					star.sx = star.x + (star.ox || 0);
					star.sy = star.y + (star.oy || 0);
					const beat = 0.5 + 0.5 * Math.sin(t * star.pace + star.phase);
					const glow = Math.min(1, near * 1.4 + lit);
					const reach = star.size * (3.2 + 1.6 * beat) * (now ? 1 + 0.25 * now.shown : 1) * (1 + 1.5 * glow);
					context.globalAlpha = Math.min(1, 0.45 + 0.5 * beat + 0.6 * glow);
					context.drawImage(sprites[star.colour], star.sx - reach, star.sy - reach, reach * 2, reach * 2);
				}
				context.globalAlpha = 1;
				if (now) constellation(nebula, now);
			}
			// the star under the pointer is ringed and joined to those nearest it, as a paper is in the app
			if (touched) {
				const kin = touchedIn.stars
					.filter((star) => star !== touched)
					.map((star) => ({ star, far: (star.sx - touched.sx) ** 2 + (star.sy - touched.sy) ** 2 }))
					.sort((a, b) => a.far - b.far)
					.slice(0, 4);
				context.strokeStyle = "rgba(255, 255, 255, 0.5)";
				context.lineWidth = 0.8;
				context.beginPath();
				for (const { star } of kin) {
					context.moveTo(touched.sx, touched.sy);
					context.lineTo(star.sx, star.sy);
				}
				context.stroke();
				context.strokeStyle = "rgba(255, 215, 106, 0.9)";
				context.lineWidth = 1.2;
				context.beginPath();
				context.arc(touched.sx, touched.sy, 7, 0, 6.29);
				context.stroke();
			}
			// a click's ring, spreading and thinning
			for (const ripple of ripples) {
				const age = (t - ripple.born) / 1.4;
				context.strokeStyle = `rgba(255, 255, 255, ${0.22 * (1 - age) ** 2})`;
				context.lineWidth = 1;
				context.beginPath();
				context.arc(ripple.x, ripple.y, (t - ripple.born) * 520, 0, 6.29);
				context.stroke();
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

		const hero = canvas.parentElement;
		hero.addEventListener("pointermove", (event) => {
			const box = canvas.getBoundingClientRect();
			pointer.x = event.clientX - box.left;
			pointer.y = event.clientY - box.top;
			pointer.on = true;
		});
		hero.addEventListener("pointerdown", (event) => {
			if (tier !== "full" || event.target.closest("a, button, .window")) return;
			const box = canvas.getBoundingClientRect();
			ripples.push({ x: event.clientX - box.left, y: event.clientY - box.top, born: clock });
			if (ripples.length > 4) ripples.shift();
			burst = true;
		});
		hero.addEventListener("pointerleave", () => {
			pointer.on = false;
		});
		animate(canvas, draw);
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
		let context = system.getContext("2d");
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
		let fire = null;
		// the moons on the near side of their orbits are drawn on a layer in front of the painted star
		let front = null;
		let nearer = null;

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

			// the painted star and the front layer, laid over the first canvas
			if (!fire) {
				fire = shaded(192, 192, STAR, ["uSize", "uTime"]);
				if (fire) {
					front = document.createElement("canvas");
					nearer = front.getContext("2d");
					for (const layer of [fire.canvas, front]) {
						layer.setAttribute("aria-hidden", "true");
						system.parentElement.append(layer);
					}
					fire.canvas.className = "system-star";
				}
			}
			if (fire) {
				const reach = radius / 0.42;
				const dots = Math.max(96, Math.min(384, Math.round(reach * 2 * ratio)));
				fire.size(dots, dots);
				Object.assign(fire.canvas.style, {
					left: `${width / 2 - reach}px`,
					top: `${height / 2 - reach}px`,
					width: `${reach * 2}px`,
					height: `${reach * 2}px`,
				});
				front.width = system.width;
				front.height = system.height;
			}
		}

		function star(t) {
			const x = width / 2;
			const y = height / 2;
			if (fire && !fire.lost) {
				// painted by the graphics card, on its own layer: the star fills 0.42 of the picture's half-width, the
				// rest is its light
				fire.ready();
				fire.gl.uniform2f(fire.at.uSize, fire.canvas.width, fire.canvas.height);
				fire.gl.uniform1f(fire.at.uTime, t % 3000);
				fire.paint();
				return;
			}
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
			// ...and one on the near side in front of it: on the front layer, where the star is a layer of its own
			const behind = context;
			if (nearer && fire && !fire.lost) {
				nearer.setTransform(ratio, 0, 0, ratio, 0, 0);
				nearer.clearRect(0, 0, width, height);
				context = nearer;
			}
			for (const body of MOONS) if (where(body, t).near) moon(body, t);
			context = behind;
		}

		animate(system, draw);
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
