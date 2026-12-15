# Repository security

There are two repositories. The working one, `github.com/hristov111/raiskigaz-3d`, is private and holds the
history. `github.com/hristov111/raiskigaz-3d-public` is a public copy of the current files, set up on
15.12.2026. The first part of this document is the working repository as set up on 10.12.2026.

## In place

| Setting | State |
|---|---|
| Visibility | private |
| People with access | the owner only; no collaborators, deploy keys or webhooks |
| Dependabot alerts | on |
| Dependabot security updates | on (pull requests when a dependency has an advisory) |
| Dependabot version updates | weekly, `.github/dependabot.yml` |
| GitHub Actions | off for this repository, so nothing in it can run code on GitHub |
| Wiki, Projects, Discussions | off |
| Merging | squash only; merged branches are deleted |
| Commit address | GitHub's no-reply address. It is a per-clone setting: the owner's working copy has it, a new clone needs the two `git config user.*` lines in `AGENTS.md` |
| Credential check before commit | `scripts/hooks/pre-commit`; enable per clone with `git config core.hooksPath scripts/hooks` |
| Ignore list | `.env*`, key and certificate files, local tool state |

Checked before the first push: no credentials in the working tree or in the history, and the preview server's
address was taken out of the scripts and documents.

## Not available on the free plan

GitHub refused these for a private repository on this account:

| Setting | What it needs |
|---|---|
| Branch protection and rulesets on `main` (no force push, no deletion) | GitHub Pro |
| Secret scanning and push protection | GitHub Secret Protection (paid) |

Until then the local pre-commit hook is the only credential check, and nothing on GitHub stops a force push
to `main`.

## For the owner to do by hand

- Turn on two-factor authentication for the GitHub account if it is not on (Settings, Password and
  authentication). This could not be read with the token used for the setup.
- Review the SSH keys and personal access tokens on the account and remove those not in use. The command-line
  token used here has `repo`, `gist`, `read:org` and `admin:public_key`.
- Do not add collaborators or deploy keys unless needed, and prefer read-only deploy keys.
- If GitHub Actions is ever switched on: pin actions by commit SHA, keep the default token read-only, and use
  short-lived deploy credentials (see `SECURITY.md`).

## Known in the history

The first eight commits were made on the VPS and carry its hostname in the author address. Rewriting them
would change every commit id; they were left as they are.

## The public copy

`github.com/hristov111/raiskigaz-3d-public`, set up on 15.12.2026 so that other people can get the project.

Why a copy and not the working repository made public: a scan of every commit on 15.12.2026 found no
credentials, but two early commits contain the address of the owner's server, and the first eight carry its
hostname and login name in the author line. GitHub keeps old commits reachable through pull requests even after
a history rewrite, so the working repository must never be made public.

| Setting | State |
|---|---|
| Contents | the files git tracks in the working repository, without `.github/`; one commit per refresh, no history |
| How it is refreshed | `scripts/publish-public.sh`, from a clean `main`, only when the owner asks |
| Checks before each refresh | no server hostname, no web address made of numbers, no personal mail address, the credential patterns of the pre-commit hook, and a GitHub no-reply commit address |
| People with access | the owner only |
| GitHub Actions, Wiki, Projects, Issues, Discussions | off |
| Secret scanning and push protection | on (free for public repositories) |
| Dependabot alerts | on; no version-update pull requests, because `.github/` is not copied |
| `main` | no force push, no deletion |

Anything written into the working tree is published by the next refresh. Keep server addresses, personal
addresses and credentials out of it, as before.
