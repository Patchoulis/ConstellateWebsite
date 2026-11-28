# Security policy

This is the policy of Constellate's website. A vulnerability in the app itself is reported to
[Constellate](https://github.com/Patchoulis/Constellate/security/policy).

## Supported versions

The site is published from its newest release. Fixes go into the next release only.

## Reporting a vulnerability

**Please do not open a public issue for a security problem.**

Report it privately through GitHub: on the repository's **Security** tab, choose **Report a vulnerability**
([direct link](https://github.com/Patchoulis/ConstellateWebsite/security/advisories/new)). Only the maintainers
see the report. If you cannot use that form, open an issue that says only "I have a security report" and a private
channel will be arranged; put no details in the issue.

What to expect: an acknowledgement within 7 days, an assessment within 14, and a fix or a stated plan within 90
days of the report, sooner for anything being exploited. Please give us that time before publishing.

## What counts

The site is static: it has no accounts, no server of its own and stores nothing about its visitors. What it does
is tell people which file to download and run. In scope, for example:

- a way to make a download link, on the published site, point anywhere but a file of
  `github.com/Patchoulis/Constellate`'s own releases;
- a way for a workflow of this repository to publish something that is not a released version of the site, or to
  be run with more than it needs by someone who may not;
- script from anywhere else running on the page;
- a secret or personal data in the repository, its history or a screenshot.

Out of scope: what GitHub Pages itself does, and findings that need a modified copy of the site.

## How the project guards against these

- The download links are read from GitHub's API for one named repository, and a release is refused unless every
  file is at that repository's own release address (`scripts/release.mjs`, with tests). The page's own script
  checks the same before using what it is told.
- The page loads nothing from another site, and a check refuses a change that would (`scripts/site.mjs`).
- Commit hooks and CI refuse anything shaped like a secret (`.githooks/secrets.txt`).
- Dependencies are checked against the advisory database on every pull request and every week, Dependabot opens
  the updates, and CodeQL scans the code and the workflows.
- Every change reaches `main` through a pull request whose checks must pass; nobody pushes to `main` directly.
- Workflows pin every action to a commit, give each job the least it needs, and only the job that publishes may
  write.
