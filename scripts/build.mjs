/**
 * `npm run build`: the site as it is published, in `dist/`.
 *
 * The site needs no build to be looked at: its files work as they are. What building adds is the release of
 * Constellate the download links point at, and files made small (the script and the stylesheet minified).
 *
 *   node scripts/build.mjs            the release pinned in release.json (no network)
 *   node scripts/build.mjs --latest   the newest release, asked of GitHub; fails when it cannot be read
 *
 * `dist/version.json` says what was built (the site's version and the release it links), so that a scheduled
 * build can tell that nothing changed and publish nothing.
 */
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checked, fetchLatest, pin } from "./release.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/** What is published, and nothing else: no scripts, no workflows, no notes for contributors. */
export const PUBLISHED = ["index.html", "styles.css", "script.js", "assets", ".nojekyll"];

/**
 * The page with what a browser has no use for taken out: comments, and the spaces lines begin with. What is inside
 * a `<pre>` is kept as it is written, since there every space is shown.
 */
export function leanPage(html) {
	return html
		.split(/(<pre[\s\S]*?<\/pre>)/)
		.map((part, index) =>
			index % 2
				? part
				: withoutComments(part)
						.replace(/\n[ \t]+/g, "\n")
						.replace(/\n{2,}/g, "\n"),
		)
		.join("");
}

/** `text` with every HTML comment taken out: again and again until none is left, since taking one out can leave another. */
function withoutComments(text) {
	let before;
	do {
		before = text;
		text = text.replace(/<!--[\s\S]*?-->/g, "");
	} while (text !== before);
	// a comment that is opened and never closed would hide the rest of the page: the page is refused instead
	if (text.includes("<!--")) throw new Error("index.html has a comment that is never closed");
	return text;
}

/** The script and the stylesheet made as small as they go (esbuild): the same behaviour, a fraction of the bytes. */
async function small(code, loader) {
	const { transform } = await import("esbuild");
	return (await transform(code, { loader, minify: true, legalComments: "none", target: "es2020" })).code;
}

export async function build({
	latest = false,
	minify = true,
	out = path.join(root, "dist"),
	token = process.env.GITHUB_TOKEN,
	fetcher,
} = {}) {
	const read = (name) => readFileSync(path.join(root, name), "utf8");
	const pinned = checked(JSON.parse(read("release.json")));
	const release = latest ? await fetchLatest({ token, fetcher }) : pinned;
	const { html, script } = pin({ html: read("index.html"), script: read("script.js") }, pinned, release);

	rmSync(out, { recursive: true, force: true });
	mkdirSync(out, { recursive: true });
	for (const name of PUBLISHED) cpSync(path.join(root, name), path.join(out, name), { recursive: true });
	writeFileSync(path.join(out, "index.html"), minify ? leanPage(html) : html);
	writeFileSync(path.join(out, "script.js"), minify ? await small(script, "js") : script);
	if (minify) writeFileSync(path.join(out, "styles.css"), await small(read("styles.css"), "css"));
	const version = { site: JSON.parse(read("package.json")).version, constellate: release.version };
	writeFileSync(path.join(out, "version.json"), JSON.stringify(version) + "\n");
	return version;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	const unknown = process.argv.slice(2).filter((argument) => argument !== "--latest");
	if (unknown.length) {
		console.error(`build: unknown argument ${unknown.join(" ")}\n  node scripts/build.mjs [--latest]`);
		process.exit(2);
	}
	try {
		const version = await build({ latest: process.argv.includes("--latest") });
		console.log(`dist/: the site ${version.site}, linking Constellate ${version.constellate}`);
	} catch (error) {
		console.error(`build: ${error.message}`);
		process.exit(1);
	}
}
