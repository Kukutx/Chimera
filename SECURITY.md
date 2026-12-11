# Security

## Reporting a vulnerability

Report vulnerabilities privately through GitHub: open the repository's **Security** tab and choose **Report a vulnerability** ([direct link](https://github.com/Kukutx/Chimera/security/advisories/new)). Do not open a public issue, and do not include real credentials, tokens, personal data or private tag payloads in the report; describe them or redact them.

Please name the folder (for example `apps/tagverity`), the version or commit, and the steps that show the problem. You will get an answer as soon as I can look at it; a fix ships from `main` of the affected folder.

## Scope

Each folder is a separate project. Only the current `main` of each folder is maintained; old releases and tags are not patched.

- `apps/tagverity`: see [apps/tagverity/SECURITY.md](apps/tagverity/SECURITY.md) for its read-only safety boundary and privacy model.
- `apps/nexora`: a prototype that runs on local fixture data, with no backend, accounts or real money.
- `apps/roomrover`: kept as imported until its rewrite lands; reports about its current code are still welcome.
- `labs/php-lab`: exercises and demos meant for local development and Codespaces, never for production use.

## Secrets

The repository is public. Tokens, passwords, keys and other secrets are never committed: GitHub secret scanning and push protection are enabled, `chimera.yml` runs gitleaks on every pull request, and an optional gitleaks pre-commit hook (`.pre-commit-config.yaml`) scans staged changes. `security.yml` adds dependency review and a workflow audit (zizmor); CodeQL runs through the repository's default code scanning setup.
