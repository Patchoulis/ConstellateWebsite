/**
 * `npm run setup`, once after cloning: the npm packages (Prettier, the only one) and the git hooks that check
 * commit messages and refuse anything shaped like a secret (.githooks).
 */
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function run(what, command, args) {
	console.log(`setup: ${what}`);
	// npm is a script on Windows, which only a shell can start (as one line: the arguments here are fixed words)
	const options = { cwd: root, stdio: "inherit" };
	const result =
		process.platform === "win32" ? spawnSync([command, ...args].join(" "), { ...options, shell: true }) : spawnSync(command, args, options);
	if (result.status !== 0) {
		console.error(`setup: could not ${what}`);
		process.exit(1);
	}
}

run("install the npm packages", "npm", ["ci"]);
run("switch the git hooks on", "git", ["config", "core.hooksPath", ".githooks"]);
console.log("setup: done. `npm run pr` runs everything a pull request must pass.");
