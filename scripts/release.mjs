/**
 * The release of Constellate the site's download links point at.
 *
 * `release.json` holds the one the repository is pinned to, and `index.html` and `script.js` say the same (a check
 * holds them to it: scripts/site.mjs). When the site is built for publishing, the newest release is read from
 * GitHub and written over the pinned one in the built copies (`pin`), so a new release of Constellate needs no
 * change here.
 *
 * Nothing in this file touches the network or the disk except `fetchLatest`.
 */

/** The repository whose releases are linked. */
export const APP_REPOSITORY = "Patchoulis/Constellate";

/** The files of a release, by the name the site knows them by. */
export const ASSETS = {
	win: /^Constellate-Setup-\d+\.\d+\.\d+\.exe$/,
	appimage: /^Constellate-\d+\.\d+\.\d+-x86_64\.AppImage$/,
	deb: /^Constellate-\d+\.\d+\.\d+-amd64\.deb$/,
};

const megabytes = (bytes) => `${Math.round(bytes / 1e6)} MB`;

/**
 * A release as the site holds it, checked: a version, and for each file an address among the app's own releases
 * and a size. Throws with what is wrong, so that nothing half-read is ever published.
 */
export function checked(release) {
	if (!release || typeof release !== "object") throw new Error("the release is not an object");
	if (typeof release.version !== "string" || !/^\d+\.\d+\.\d+$/.test(release.version)) {
		throw new Error(`the release's version is not X.Y.Z: ${JSON.stringify(release.version)}`);
	}
	const prefix = `https://github.com/${APP_REPOSITORY}/releases/download/v${release.version}/`;
	const kept = { version: release.version };
	for (const kind of Object.keys(ASSETS)) {
		const asset = release[kind];
		if (!asset || typeof asset.url !== "string" || !asset.url.startsWith(prefix)) {
			throw new Error(`the release's ${kind} file is not at ${prefix}`);
		}
		if (!ASSETS[kind].test(asset.url.slice(prefix.length)))
			throw new Error(`the release's ${kind} file has an unexpected name: ${asset.url}`);
		if (!Number.isInteger(asset.size) || asset.size < 1_000_000) throw new Error(`the release's ${kind} file has no believable size`);
		kept[kind] = { url: asset.url, size: asset.size };
	}
	return kept;
}

/** The release in GitHub's answer to `GET /repos/<repository>/releases/latest`, as the site holds it. */
export function fromGitHub(answer) {
	const version = String(answer?.tag_name ?? "").replace(/^v/, "");
	const release = { version };
	for (const [kind, name] of Object.entries(ASSETS)) {
		const asset = (answer?.assets ?? []).find((file) => name.test(file.name));
		if (!asset) throw new Error(`the newest release (${answer?.tag_name}) has no ${kind} file`);
		release[kind] = { url: asset.browser_download_url, size: asset.size };
	}
	return checked(release);
}

/** The newest release of Constellate, asked of GitHub (with `token`, when there is one, for its higher limits). */
export async function fetchLatest({ token, fetcher = fetch } = {}) {
	const response = await fetcher(`https://api.github.com/repos/${APP_REPOSITORY}/releases/latest`, {
		headers: { Accept: "application/vnd.github+json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
	});
	if (!response.ok) throw new Error(`GitHub answered ${response.status} when asked for the newest release`);
	return fromGitHub(await response.json());
}

/** Every occurrence of `from` in `text` replaced by `to`; throws when there is none, so a changed page is noticed. */
function replaced(text, from, to, what) {
	if (!text.includes(from)) throw new Error(`${what} is not in the file as expected: ${from}`);
	return text.split(from).join(to);
}

/**
 * `index.html` and `script.js` with the release `from` written over by the release `to`: the links (and those of
 * their checksums, which are the same addresses with `.sha256` after them), the sizes shown, and the version.
 */
export function pin({ html, script }, from, to) {
	from = checked(from);
	to = checked(to);
	for (const kind of Object.keys(ASSETS)) {
		html = replaced(html, from[kind].url, to[kind].url, `the ${kind} link`);
		html = replaced(
			html,
			`data-size="${kind}">${megabytes(from[kind].size)}<`,
			`data-size="${kind}">${megabytes(to[kind].size)}<`,
			`the ${kind} size`,
		);
	}
	html = replaced(html, `id="dl-version" class="ver">${from.version}<`, `id="dl-version" class="ver">${to.version}<`, "the version");
	const block = /const release = \{[\s\S]*?\n\t\};/;
	if (!block.test(script)) throw new Error("script.js has no `const release = {…};` to write the release into");
	script = script.replace(block, () => `const release = ${JSON.stringify(to)};`);
	return { html, script };
}

/** The release `script.js` holds, read from its `const release = {…};`. */
export function inScript(script) {
	const block = /const release = (\{[\s\S]*?\n\t\}|\{.*\});/.exec(script);
	if (!block) throw new Error("script.js has no `const release = {…};`");
	// the object is written as JavaScript: keys without quotes, a comma after the last entry
	const json = block[1].replace(/([{,]\s*)([a-z]+):/g, '$1"$2":').replace(/,(\s*\})/g, "$1");
	return checked(JSON.parse(json));
}
