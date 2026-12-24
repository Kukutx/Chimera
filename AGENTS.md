# Chimera: notes for agents

Chimera is the monorepo of open-source apps and experiments. Each folder under `apps/` and `labs/` is an independent project with its own README, toolchain, dependencies and license. Start with the project table in the root [README.md](README.md), then read the instructions of the project you are changing.

## Rules

- Run commands inside the project folder. Projects share no dependencies, lockfiles or configuration and do not import each other's code.
- A project's own rules (test commands, versions, release method) are in its folder. CI lives at the root in `.github/workflows/<folder>*.yml`; Dependabot in the root `.github/dependabot.yml`.
- To change a project's CI, edit its root workflow. Workflows enter the project folder with `defaults.run.working-directory`; action inputs that take paths (dependency cache paths, artifact paths, step-level `working-directory`) need the folder prefix. `apps/tagverity/tool/validate_project.dart` reads `.github/workflows/tagverity.yml` and `.github/dependabot.yml` and requires every remote action in every workflow to be pinned to a full commit SHA.
- The default branch is `main`. Changes go through a pull request and merge when `Validation Gate` is green. `chimera.yml` lints the workflows, scans every pull request for secrets (gitleaks, all folders), sees which projects a pull request touches, calls only their workflows and sums them up in one `Validation Gate`. Project workflows trigger by path only on pushes to `main`; on pull requests they run through `workflow_call`.
- CI runs on GitHub-hosted runners only; never add a self-hosted runner to this public repository.
- The repository is public: never commit tokens, passwords, server addresses, email addresses or any other secret or personal information. Backends that stay closed live in a private platform; do not name it or copy its code here.
- Everything on GitHub is in English, whatever language the conversation is in: branch names, commit messages, pull request titles and bodies, reviews, comments, release notes.
- Branches named `import/<folder>/<old-branch>` keep unmerged work from the repositories that were moved in. Do not delete them.

## Deployments

- php-lab showcase: `php-lab-showcase.yml` deploys `labs/php-lab/showcase` to the Cloudflare Pages project `php-lab` on pushes to `main` that touch the showcase or the notes, when the repository secret `CLOUDFLARE_API_TOKEN` is set; without it the deploy step is skipped and the run stays green. `labs/php-lab/showcase/setup-cloudflare.ps1` sets the secret; it needs the owner's Cloudflare sign-in.
- No other project deploys or releases from this repository yet.

To add a project, follow "Adding a project" in the README: add it to the project table, to `changes` and the Validation Gate in `chimera.yml`, and to `.github/dependabot.yml`.
