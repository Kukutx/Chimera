# Chimera

Open-source apps and experiments: one folder per app, each built, tested and released on its own. Every folder has its own toolchain, dependencies, license and CI workflow, which runs only when that folder changes. Every imported folder keeps its full Git history, so `git log -- <folder>` and `git blame` go back to its first commit.

| Folder | Project | Stack | Status | License |
| --- | --- | --- | --- | --- |
| [`apps/tagverity/`](apps/tagverity) | TagVerity: a privacy-first, read-only NFC inspector, tag checker and batch scanner for Android and iOS, offline with no account or telemetry | Flutter (Dart), Android, iOS | Active; the v1.0 physical-device acceptance is still open ([#1](../../issues/1)) | [MIT](apps/tagverity/LICENSE) |
| [`apps/nexora/`](apps/nexora) | NEXORA: a social prediction-market prototype with virtual points, market discussions, predictor profiles and an AI market builder, running on a stateful fixture adapter | Expo + React Native, Next.js, TypeScript, pnpm + Turborepo | Prototype, no backend | [MIT](apps/nexora/LICENSE) |
| [`apps/roomrover/`](apps/roomrover) | RoomRover: booking of coworking meeting rooms, from a 2024 ITS Incom project work: an Angular web administration, a Flutter app, design files, project documents and demo videos | Angular, Flutter | Kept as imported; the .NET backend it used was never part of the repository | [MIT](apps/roomrover/LICENSE) |
| [`labs/php-lab/`](labs/php-lab) | php-lab: a learning lab of standalone PHP exercises (plain PHP with PDO, Laravel, Drupal 10, WordPress), notes, a Codespaces demo and a [showcase site](https://php-lab-519.pages.dev) | PHP 8.3, Composer, DDEV, Node.js for the showcase | Learning lab | [MIT](labs/php-lab/LICENSE) |

`apps/` holds apps; `labs/` holds learning labs and exercises.

## Open and closed

Chimera is the open half of my app work: frontends, prototypes and experiments whose code anyone may read, run and reuse. Backends and services that stay closed live in a private platform, and the apps here reach them only through public APIs or, like NEXORA, run on local fixtures instead.

## Working on a project

Open the project's folder and follow its own README. Commands, lockfiles and settings are per project.

```text
cd apps/tagverity    && flutter pub get && dart run tool/validate_project.dart && flutter analyze && flutter test
cd apps/nexora       && pnpm install && pnpm check && pnpm --filter web build   # pnpm dev:web, pnpm dev:mobile
cd labs/php-lab/pdo-crud && composer install && composer test                   # each exercise has its own README
```

RoomRover is kept as it was imported; see [apps/roomrover/README.md](apps/roomrover/README.md). php-lab also runs in GitHub Codespaces with the `php-lab demo` dev container; see [labs/php-lab/README.md](labs/php-lab/README.md).

## Repository layout

- `.github/workflows/<folder>*.yml`: each project's checks and deployments. Checks run on pushes to `main` that touch that folder or the workflow itself.
- `.github/workflows/chimera.yml`: runs on every pull request into `main`, lints the workflows, calls the checks of the projects the pull request touches, and reports one `Validation Gate` check. That is the check branch protection requires.
- `.github/workflows/security.yml`: dependency review of what a pull request adds and a zizmor audit of the workflows, on every pull request, on pushes to `main` and weekly; findings appear under Security → Code scanning, next to CodeQL, which runs through the repository's default setup. It is not part of the `Validation Gate`.
- `.github/dependabot.yml`: dependency updates, one entry per ecosystem and folder; each waits 7 days after a release before proposing it.
- `.devcontainer/php-lab/`: the Codespaces dev container of php-lab.
- `.pre-commit-config.yaml`: an optional gitleaks hook that scans staged changes for secrets (`pip install pre-commit && pre-commit install`).

## Adding a project

Bring a repository in with its history under a new folder, then move its workflow to the root:

```bash
git clone --single-branch https://github.com/Kukutx/<repo> /tmp/<repo>
git -C /tmp/<repo> filter-repo --to-subdirectory-filter apps/<folder>
git fetch /tmp/<repo> HEAD:import/<folder>
git merge --allow-unrelated-histories import/<folder>
git mv apps/<folder>/.github/workflows/<file>.yml .github/workflows/<folder>.yml
```

In the moved workflow keep the `push` trigger for `main` with `paths` filters, replace its `pull_request` trigger with `workflow_call`, and add `defaults.run.working-directory: apps/<folder>`. Also prefix the paths that actions read from the repository root (cache keys and dependency paths, artifact paths). Add the folder to the `changes` job and the gate in `chimera.yml`, to `.github/dependabot.yml` and to the table above. GitHub reads pull request templates, issue forms and other `.github` files only at the root: move the ones the project needs there and delete the rest.

## Names and logos

The licenses cover the code. The names TagVerity, NEXORA, RoomRover and php-lab, and their logos, icons and other brand assets, are not licensed by them; a fork or redistribution must use its own names and artwork.

## Security

Report vulnerabilities privately; see [SECURITY.md](SECURITY.md).
