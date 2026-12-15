#!/usr/bin/env bash
# Refreshes the public copy of this repository: the files git tracks here, as one new commit, with no history.
#
# The working repository must never be made public and its history must never be pushed anywhere public:
# old commits contain the owner's server details (docs/REPOSITORY-SECURITY.md). This script only ever copies
# files; it never pushes a commit of this repository.
#
#   scripts/publish-public.sh            from a clean main
#   ALLOW_DIRTY=1 scripts/publish-public.sh    also publish uncommitted changes (first publication only)
#   DRY_RUN=1 scripts/publish-public.sh        do everything except the push
#   MESSAGE="..." scripts/publish-public.sh    commit message for the public commit
set -euo pipefail
cd "$(dirname "$0")/.."

PUBLIC_URL="${PUBLIC_URL:-git@github.com:hristov111/raiskigaz-3d-public.git}"
name="$(git config user.name || true)"
email="$(git config user.email || true)"
sha="$(git rev-parse --short HEAD)"

fail() { echo "publish-public: $*" >&2; exit 1; }

[[ "$email" == *@users.noreply.github.com ]] || fail "this clone's commit address is not a GitHub no-reply address (see AGENTS.md, section 3)"
if [ -z "${ALLOW_DIRTY:-}" ]; then
  [ "$(git branch --show-current)" = "main" ] || fail "not on main"
  [ -z "$(git status --porcelain)" ] || fail "the working tree has uncommitted changes"
fi

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
mkdir "$work/files"

# The files git tracks, plus new ones it does not ignore; never .github/ (no Dependabot or workflows on the copy).
git ls-files -co --exclude-standard -z | grep -zv '^\.github/' | while IFS= read -r -d '' f; do
  [ -e "$f" ] && printf '%s\0' "$f"
done | tar --null -T - -cf - | tar -xf - -C "$work/files"

# Nothing that points at a machine or a person, and nothing shaped like a credential.
cd "$work/files"
bad=0
check() {  # check <what> <extended regex> [<extended regex of matches that are fine>]
  local hits
  hits="$(grep -rIoE --exclude=pnpm-lock.yaml --exclude=pre-commit --exclude=publish-public.sh -e "$2" . || true)"
  if [ -n "${3:-}" ]; then hits="$(printf '%s\n' "$hits" | grep -vE -- "$3" || true)"; fi
  if [ -n "$hits" ]; then echo "found $1:"; printf '%s\n' "$hits" | cut -c1-120 | sort -u | sed 's/^/  /'; bad=1; fi
}
check "a server hostname"                  '[a-z0-9-]+\.(hstgr\.cloud|contaboserver\.net|vultrusercontent\.com|linodeusercontent\.com|amazonaws\.com)'
check "a web address made of numbers"      '(https?|ssh|ftp)://([^/@ ]+@)?([0-9]{1,3}\.){3}[0-9]{1,3}' '://(127\.0\.0\.1|0\.0\.0\.0)$'
check "a login at a numbered address"      '[A-Za-z0-9._-]+@([0-9]{1,3}\.){3}[0-9]{1,3}'
check "a personal mail address"            '[A-Za-z0-9._%+-]+@(gmail|googlemail|yahoo|outlook|hotmail|icloud|proton|protonmail|abv|mail)\.[a-z.]{2,}'
check "something shaped like a credential" '(-----BEGIN [A-Z ]*PRIVATE KEY-----|ghp_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|sk-[A-Za-z0-9_-]{24,}|AKIA[0-9A-Z]{16}|xox[baprs]-[A-Za-z0-9-]{10,}|[0-9]{8,10}:AA[A-Za-z0-9_-]{30,})'
names="$(find . -type f | grep -E '(^|/)(\.env(\..*)?|id_rsa.*|id_ed25519.*|.*\.pem|.*\.key|.*\.p12|credentials\.json)$' | grep -v '\.env\.example$' || true)"
if [ -n "$names" ]; then echo "found credential-like file names:"; echo "$names" | sed 's/^/  /'; bad=1; fi
[ "$bad" -eq 0 ] || fail "stopped before publishing; nothing was pushed"
cd - >/dev/null

git clone -q "$PUBLIC_URL" "$work/public" 2>/dev/null || fail "cannot clone $PUBLIC_URL"
cd "$work/public"
git config user.name "$name"; git config user.email "$email"
git symbolic-ref HEAD refs/heads/main 2>/dev/null || true
git rm -rq --ignore-unmatch . >/dev/null 2>&1 || true
git clean -fdxq
cp -a "$work/files/." .
git add -A
if git rev-parse -q --verify HEAD >/dev/null && git diff --cached --quiet; then echo "publish-public: the public copy is already up to date"; exit 0; fi
git commit -q -m "${MESSAGE:-Snapshot of the working repository at $sha}"
echo "publish-public: $(git diff --stat HEAD~1 2>/dev/null | tail -1 || git show --stat --format= | tail -1)"
if [ -n "${DRY_RUN:-}" ]; then echo "publish-public: dry run, not pushed"; exit 0; fi
git push -q origin main
echo "publish-public: pushed $(git rev-parse --short HEAD) to $PUBLIC_URL"
