# Contributing

Chimera holds independent projects, one per folder; the [README](README.md) lists them with the commands to run each one.

- Work inside the project's folder and follow its README. TagVerity also has [its own contributing notes](apps/tagverity/CONTRIBUTING.md).
- Keep a pull request to one project where you can, and run that project's checks before opening it.
- Every pull request into `main` must pass the `Validation Gate` check: it lints the workflows, scans for secrets and runs the checks of each project the pull request touches.
- Pin any new GitHub Action to a full commit SHA with its version in a comment; Dependabot keeps the pins current.
- Report security problems privately as described in [SECURITY.md](SECURITY.md), not in an issue.
