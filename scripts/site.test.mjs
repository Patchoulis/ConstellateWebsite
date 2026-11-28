import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { chosen, STEPS } from "./pr.mjs";
import { problems } from "./site.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (name) => readFileSync(path.join(root, name), "utf8");
const real = () => ({
	html: read("index.html"),
	script: read("script.js"),
	release: JSON.parse(read("release.json")),
	exists: (file) => existsSync(path.join(root, file)),
});

test("the page as it is has no problems", () => {
	assert.deepEqual(problems(real()), []);
});

test("a file that is not there, and a link to a part that is not on the page, are found", () => {
	const page = real();
	page.html = page.html
		.replace('src="assets/shots/zoom.jpg"', 'src="assets/shots/missing.jpg"')
		.replace('href="#features"', 'href="#nowhere"');
	const found = problems(page);
	assert.equal(
		found.some((problem) => problem.includes("assets/shots/missing.jpg, which is not in the repository")),
		true,
	);
	assert.equal(
		found.some((problem) => problem.includes("#nowhere, which is not on the page")),
		true,
	);
});

test("anything loaded from another site is found; a link to one is not", () => {
	const page = real();
	page.html = page.html.replace(
		"</head>",
		'<link rel="stylesheet" href="https://fonts.example/css"><script src="//cdn.example/x.js"></script></head>',
	);
	const found = problems(page);
	assert.equal(found.filter((problem) => problem.includes("from another site")).length, 2);
	// and nothing else: the page's many links to other sites are not problems
	assert.equal(found.length, 2);
});

test("a picture without alt text or without its size is found", () => {
	const page = real();
	page.html = page.html.replace("</main>", '<img src="assets/icon.svg"></main>');
	const found = problems(page);
	assert.equal(
		found.some((problem) => problem.includes("no alt text")),
		true,
	);
	assert.equal(
		found.some((problem) => problem.includes("width and height")),
		true,
	);
});

test("a page or a script that holds another release than release.json is found", () => {
	const page = real();
	page.release = structuredClone(page.release);
	page.release.win.size += 5_000_000;
	const found = problems(page);
	assert.equal(found.length > 0, true);
	assert.equal(
		found.some((problem) => /release|size/.test(problem)),
		true,
	);
});

test("npm run pr: every step by default, --only and --skip choose, anything unknown is refused", () => {
	assert.deepEqual(chosen([]), { steps: STEPS, fix: false });
	assert.deepEqual(chosen(["--fix", "--only=tests,format"]), { steps: ["format", "tests"], fix: true });
	assert.deepEqual(chosen(["--skip=advisories"]).steps, ["format", "site", "tests"]);
	assert.throws(() => chosen(["--only=lint"]), /no such step: lint/);
	assert.throws(() => chosen(["--quick"]), /unknown argument/);
	assert.throws(() => chosen(["--only="]), /unknown argument/);
});

test("the shapes of secrets: no empty line (it would match everything), and they do find a key", () => {
	const lines = read(".githooks/secrets.txt").replace(/\n$/, "").split("\n");
	assert.equal(lines.includes(""), false);
	// put together here, so that this file holds nothing shaped like a key
	const sample = `value = "AK${"IA"}${"ABCDEFGHIJKLMNOP"}"`;
	assert.equal(
		lines.some((line) => new RegExp(line).test(sample)),
		true,
	);
});
