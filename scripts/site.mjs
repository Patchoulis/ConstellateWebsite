/**
 * What must hold of the page itself, checked without a browser (`npm run pr`, the "site" step):
 *
 *   - every file the page names is in the repository, and every link to a part of the page finds that part;
 *   - nothing is loaded from another site: no script, stylesheet, font or picture (the page tells its reader that
 *     Constellate sends nothing anywhere, and should not itself call home to anyone);
 *   - every picture says what it shows and how big it is, so the page does not jump while it loads;
 *   - the download links are those of the release pinned in release.json, in the page and in its script alike;
 *   - a link to the page pasted into another app shows a proper preview: the title, the words and the picture are
 *     there, written as whole https addresses (apps that draw a preview do not resolve relative ones), and the
 *     picture is a file of this repository.
 *
 * `problems` is a plain function of the files' text, so its tests need no disk.
 */
import { checked, inScript, pin } from "./release.mjs";

const attribute = (tag, name) => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1];

/** Where the site is published: the address a preview's own address and picture must begin with. */
export const SITE = "https://constellate.patchoulis.ca/";
/** What an app needs to draw a preview of a link to the page: Open Graph's tags, and the large-picture card. */
const PREVIEW = [
	["property", "og:title"],
	["property", "og:description"],
	["property", "og:url"],
	["property", "og:image"],
	["property", "og:image:width"],
	["property", "og:image:height"],
	["property", "og:image:alt"],
	["name", "twitter:card"],
	["name", "twitter:image"],
];
/** The tags of PREVIEW whose content is an address. */
const ADDRESSES = new Set(["og:url", "og:image", "twitter:image"]);

/** What is wrong with the page's preview in other apps. */
function previewProblems(tags, exists) {
	const found = [];
	const metas = tags.filter((tag) => /^<meta\b/i.test(tag));
	for (const [by, key] of PREVIEW) {
		const content = attribute(metas.find((tag) => attribute(tag, by) === key) ?? "", "content");
		if (!content) {
			found.push(`the page has no ${key}, which a preview of a link to it needs`);
			continue;
		}
		if (!ADDRESSES.has(key)) continue;
		if (!content.startsWith(SITE)) {
			found.push(`${key} is ${content}: a preview needs the whole address, beginning ${SITE}`);
		} else if (key !== "og:url" && !exists(content.slice(SITE.length))) {
			found.push(`${key} names ${content.slice(SITE.length)}, which is not in the repository`);
		}
	}
	return found;
}

/** The problems found, each one sentence; none when the page is as it should be. `exists(path)` says whether a file is there. */
export function problems({ html, script, release, exists }) {
	const found = [];
	const tags = html.match(/<[a-zA-Z][^>]*>/g) ?? [];
	const ids = new Set(tags.map((tag) => attribute(tag, "id")).filter(Boolean));

	for (const tag of tags) {
		const name = /^<([a-zA-Z0-9]+)/.exec(tag)[1].toLowerCase();
		for (const from of ["src", "href"]) {
			const address = attribute(tag, from);
			if (address === undefined) continue;
			// the page's own address, said to search engines and previews, is a link the reader's browser never loads
			const loads = from === "src" || (name === "link" && attribute(tag, "rel") !== "canonical");
			if (/^(https?:)?\/\//.test(address)) {
				if (loads) found.push(`<${name}> loads ${address} from another site`);
			} else if (address.startsWith("#")) {
				if (address.length > 1 && !ids.has(address.slice(1))) found.push(`a link goes to ${address}, which is not on the page`);
			} else if (!/^(mailto:|data:)/.test(address) && !exists(address.split(/[?#]/)[0])) {
				found.push(`<${name}> names ${address}, which is not in the repository`);
			}
		}
		if (name === "img") {
			const file = attribute(tag, "src") ?? "an image";
			if (attribute(tag, "alt") === undefined) found.push(`${file} has no alt text (alt="" when it is decoration)`);
			// a picture the script fills in later (the enlarged screenshot) has no file yet, and so no size to say
			const filled = attribute(tag, "src") !== undefined;
			if (filled && (!attribute(tag, "width") || !attribute(tag, "height"))) found.push(`${file} does not say its width and height`);
		}
		if (name === "a" && /^https?:/.test(attribute(tag, "href") ?? "") && !attribute(tag, "href").startsWith("https://")) {
			found.push(`a link is not https: ${attribute(tag, "href")}`);
		}
	}

	found.push(...previewProblems(tags, exists));

	try {
		const pinned = checked(release);
		if (JSON.stringify(inScript(script)) !== JSON.stringify(pinned)) found.push("script.js holds another release than release.json");
		// written over by itself, the page must not change: every link, size and the version are the pinned release's
		if (pin({ html, script }, pinned, pinned).html !== html) found.push("index.html does not hold the release in release.json");
	} catch (error) {
		found.push(error.message);
	}
	return found;
}
