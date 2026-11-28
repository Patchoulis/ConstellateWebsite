import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { build, PUBLISHED } from "./build.mjs";
import { checked, fetchLatest, fromGitHub, inScript, pin } from "./release.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (name) => readFileSync(path.join(root, name), "utf8");
const pinned = JSON.parse(read("release.json"));

/** GitHub's answer for a release `version`, as far as the site reads it. */
function answer(version, { without } = {}) {
	const at = `https://github.com/Patchoulis/Constellate/releases/download/v${version}/`;
	const names = [
		`Constellate-Setup-${version}.exe`,
		`Constellate-${version}-x86_64.AppImage`,
		`Constellate-${version}-amd64.deb`,
		"SHA256SUMS",
	];
	return {
		tag_name: `v${version}`,
		assets: names
			.filter((name) => !without || !without.test(name))
			.flatMap((name, index) => [
				{ name, browser_download_url: at + name, size: 150_000_000 + index },
				{ name: `${name}.sha256`, browser_download_url: `${at}${name}.sha256`, size: 94 },
			]),
	};
}

test("the pinned release is one the site accepts", () => {
	assert.deepEqual(checked(pinned), pinned);
});

test("the newest release is read from GitHub's answer, checksums and other files left aside", () => {
	const release = fromGitHub(answer("1.4.0"));
	assert.equal(release.version, "1.4.0");
	assert.equal(release.win.url, "https://github.com/Patchoulis/Constellate/releases/download/v1.4.0/Constellate-Setup-1.4.0.exe");
	assert.equal(release.appimage.url.endsWith("Constellate-1.4.0-x86_64.AppImage"), true);
	assert.equal(release.deb.url.endsWith("Constellate-1.4.0-amd64.deb"), true);
	assert.equal(release.win.size, 150_000_000);
});

test("a release without one of its files is refused, not published with a dead link", () => {
	assert.throws(() => fromGitHub(answer("1.4.0", { without: /\.deb$/ })), /no deb file/);
	assert.throws(() => fromGitHub({ tag_name: "v1.4.0" }), /no win file/);
});

test("a file anywhere but among the app's own releases is refused", () => {
	const elsewhere = answer("1.4.0");
	elsewhere.assets[0].browser_download_url = "https://example.com/Constellate-Setup-1.4.0.exe";
	assert.throws(() => fromGitHub(elsewhere), /is not at https:\/\/github\.com\/Patchoulis\/Constellate\/releases\/download\/v1\.4\.0\//);
	const otherVersion = structuredClone(pinned);
	otherVersion.version = "9.9.9";
	assert.throws(() => checked(otherVersion), /is not at/);
	assert.throws(() => checked({ ...pinned, version: "1.4" }), /not X\.Y\.Z/);
	assert.throws(() => checked({ ...pinned, win: { ...pinned.win, size: 12 } }), /size/);
});

test("asking GitHub: the token is sent when there is one, and a refusal is an error", async () => {
	const asked = [];
	const fetcher = async (address, options) => {
		asked.push({ address, options });
		return { ok: true, status: 200, json: async () => answer("1.4.0") };
	};
	assert.equal((await fetchLatest({ token: "a-token", fetcher })).version, "1.4.0");
	assert.equal(asked[0].address, "https://api.github.com/repos/Patchoulis/Constellate/releases/latest");
	assert.equal(asked[0].options.headers.Authorization, "Bearer a-token");
	await fetchLatest({ fetcher });
	assert.equal("Authorization" in asked[1].options.headers, false);
	await assert.rejects(fetchLatest({ fetcher: async () => ({ ok: false, status: 403 }) }), /answered 403/);
});

test("the page and its script hold the pinned release", () => {
	assert.deepEqual(inScript(read("script.js")), pinned);
	const files = { html: read("index.html"), script: read("script.js") };
	assert.equal(pin(files, pinned, pinned).html, files.html);
});

test("writing a newer release over the pinned one leaves nothing of the old one", () => {
	const newer = fromGitHub(answer("1.4.0"));
	const { html, script } = pin({ html: read("index.html"), script: read("script.js") }, pinned, newer);
	assert.equal(html.includes(`v${pinned.version}/`), false);
	assert.equal(script.includes(`v${pinned.version}/`), false);
	assert.equal(html.includes('id="dl-version" class="ver">1.4.0<'), true);
	assert.equal(html.includes('data-size="win">150 MB<'), true);
	assert.equal(html.includes("Constellate-1.4.0-amd64.deb.sha256"), true);
	assert.deepEqual(inScript(script), newer);
});

test("a page that no longer holds what is to be replaced is an error, not a silent half-change", () => {
	const files = { html: read("index.html").replace('id="dl-version"', 'id="version"'), script: read("script.js") };
	assert.throws(() => pin(files, pinned, pinned), /the version is not in the file/);
	assert.throws(() => pin({ html: read("index.html"), script: "const other = 1;" }, pinned, pinned), /no `const release/);
});

test("building: only what is published, with the newest release and what was built written down", async () => {
	const out = mkdtempSync(path.join(tmpdir(), "site-"));
	try {
		const fetcher = async () => ({ ok: true, status: 200, json: async () => answer("1.4.0") });
		const version = await build({ latest: true, out, fetcher, token: undefined });
		assert.deepEqual(version, { site: JSON.parse(read("package.json")).version, constellate: "1.4.0" });
		assert.deepEqual(JSON.parse(readFileSync(path.join(out, "version.json"), "utf8")), version);
		for (const name of PUBLISHED) assert.equal(existsSync(path.join(out, name)), true, name);
		for (const name of ["scripts", "package.json", ".github", "README.md"]) assert.equal(existsSync(path.join(out, name)), false, name);
		assert.equal(readFileSync(path.join(out, "index.html"), "utf8").includes("Constellate-Setup-1.4.0.exe"), true);
		assert.equal(existsSync(path.join(out, "assets", "shots", "graph.jpg")), true);

		// without --latest nothing is asked of anyone, and the pinned release is built
		// made small: the script and the stylesheet are a good deal shorter than they are written, and still whole
		const built = (name) => readFileSync(path.join(out, name), "utf8");
		assert.equal(built("script.js").length < read("script.js").length * 0.7, true);
		assert.equal(built("styles.css").length < read("styles.css").length * 0.85, true);
		assert.equal(built("script.js").includes("Constellate-Setup-1.4.0.exe"), true);
		assert.equal(built("index.html").includes("<!--"), false);
		assert.equal(
			built("index.html").includes("git clone https://github.com/Patchoulis/Constellate\ncd Constellate\nnpm run setup\nnpm run app"),
			true,
		);

		const offline = await build({ out, minify: false, fetcher: () => assert.fail("the network was used") });
		assert.equal(offline.constellate, pinned.version);
		assert.equal(readFileSync(path.join(out, "index.html"), "utf8"), read("index.html"));
	} finally {
		rmSync(out, { recursive: true, force: true });
	}
});

test("building with --latest fails when the newest release cannot be read", async () => {
	const out = mkdtempSync(path.join(tmpdir(), "site-"));
	try {
		await assert.rejects(build({ latest: true, out, fetcher: async () => ({ ok: false, status: 500 }) }), /answered 500/);
	} finally {
		rmSync(out, { recursive: true, force: true });
	}
});
