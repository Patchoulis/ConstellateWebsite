/**
 * `npm run pr`: everything a pull request must pass, and exactly what CI runs.
 *
 *   format       Prettier agrees with every file it formats (--fix: it formats them)
 *   site         the page's own rules (scripts/site.mjs) and that its script parses
 *   tests        every scripts/*.test.mjs, with node's test runner
 *   advisories   npm audit of the lockfile (needs the network)
 *
 *   npm run pr -- --fix                 format, then check
 *   npm run pr -- --only=tests,site     only these steps
 *   npm run pr -- --skip=advisories     all but these
 */
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { problems } from "./site.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const STEPS = ["format", "site", "tests", "advisories"];

/** Which steps to run, from the command's arguments; throws on an argument or a step it does not know. */
export function chosen(args) {
	let steps = [...STEPS];
	let fix = false;
	for (const argument of args) {
		const [flag, value = ""] = argument.split("=");
		const named = value.split(",").filter(Boolean);
		const unknown = named.filter((step) => !STEPS.includes(step));
		if (unknown.length) throw new Error(`no such step: ${unknown.join(", ")} (there are: ${STEPS.join(", ")})`);
		if (flag === "--fix" && !value) fix = true;
		else if (flag === "--only" && named.length) steps = STEPS.filter((step) => named.includes(step));
		else if (flag === "--skip" && named.length) steps = steps.filter((step) => !named.includes(step));
		else throw new Error(`unknown argument: ${argument}`);
	}
	return { steps, fix };
}

/** Run a program of the project and say whether it succeeded. Its output is the user's to read. */
function ran(command, args) {
	// npm and npx are scripts on Windows, which only a shell can start (as one line: the arguments here are fixed words)
	const options = { cwd: root, stdio: "inherit" };
	const result =
		process.platform === "win32" ? spawnSync([command, ...args].join(" "), { ...options, shell: true }) : spawnSync(command, args, options);
	return result.status === 0;
}

const run = {
	format: ({ fix }) => ran("npx", ["--no-install", "prettier", fix ? "--write" : "--check", "."]),
	site: () => {
		const read = (name) => readFileSync(path.join(root, name), "utf8");
		const found = problems({
			html: read("index.html"),
			script: read("script.js"),
			release: JSON.parse(read("release.json")),
			exists: (file) => existsSync(path.join(root, file)),
		});
		for (const problem of found) console.error(`site: ${problem}`);
		return found.length === 0 && ran("node", ["--check", "script.js"]);
	},
	tests: () => {
		const files = readdirSync(path.join(root, "scripts"))
			.filter((name) => name.endsWith(".test.mjs"))
			.map((name) => `scripts/${name}`);
		return files.length > 0 && ran("node", ["--test", ...files]);
	},
	advisories: () => ran("npm", ["audit", "--audit-level=moderate"]),
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	let plan;
	try {
		plan = chosen(process.argv.slice(2));
	} catch (error) {
		console.error(`pr: ${error.message}`);
		process.exit(2);
	}
	const failed = [];
	for (const step of plan.steps) {
		console.log(`\n── ${step} ──`);
		if (!run[step](plan)) failed.push(step);
	}
	if (failed.length) {
		console.error(`\npr: failed: ${failed.join(", ")}`);
		process.exit(1);
	}
	console.log(`\npr: passed: ${plan.steps.join(", ")}`);
}
