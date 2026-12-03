# Contributing to Orderly

Thanks for helping. Bug reports, fixes and focused features are welcome.

## Setup

You need Node.js 24 or later (`nvm use` reads `.nvmrc`).

```bash
npm install
npm --prefix web install
DEV_LOGIN=1 npm run dev        # server on http://localhost:3000
npm --prefix web run dev       # optional: Vite dev server with hot reload
```

Copy `.env.example` to `.env` for local settings. Installing also sets up Git hooks (husky): staged files are formatted and linted, commit messages are checked, and staged changes are scanned for secrets if [gitleaks](https://github.com/gitleaks/gitleaks) is installed (`brew install gitleaks`).

## Before you open a pull request

```bash
npm run check                  # format check, lint, typecheck, tests
npm run build && npm --prefix web run build
```

CI runs the same checks. Add or update tests for behaviour changes.

## Commits and pull requests

- Branch from `main`, keep each PR focused, and fill in the PR template.
- Use [Conventional Commits](https://www.conventionalcommits.org/) for commit messages and the PR title, for example `fix(queue): keep places when a ticket leaves`. Types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`.
- Squash merge is preferred, so the PR title becomes the release note.

## Releases

Versions are automated with [release-please](https://github.com/googleapis/release-please). Merging to `main` updates a release PR with the next version and changelog, based on commit types (`fix` is a patch, `feat` is a minor, a `!` or `BREAKING CHANGE` is a major). Merging that release PR tags the version, publishes a GitHub Release and deploys. Do not edit `CHANGELOG.md` or the version by hand.

## Reporting bugs and ideas

Use the issue templates. For security problems, follow [SECURITY.md](SECURITY.md) and do not open a public issue.

By contributing you agree your work is licensed under the [Apache License 2.0](LICENSE) and that you follow the [Code of Conduct](CODE_OF_CONDUCT.md).
