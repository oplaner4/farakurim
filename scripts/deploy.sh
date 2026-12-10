#!/usr/bin/env bash
# The server side of a release: the one place that knows the SSH target, the web root, the rsync flags and the
# folders that live only on the server. Used by scripts/release.sh (`pnpm release`), which runs every command below
# from this machine with the local SSH key; run them by hand only after building out/ with .env.local in place.
#
# Usage: scripts/deploy.sh uploads [--dry-run]        new staged files to the server (never overwrites or deletes)
#        scripts/deploy.sh pull-uploads [--dry-run]   new files from the server to the staging folder (never overwrites or deletes)
#        scripts/deploy.sh check-uploads [<list>]     fail if the site links an uploaded file that is not on the server
#                                                     (<list>: the saved output of pnpm uploads linked; else it runs it)
#        scripts/deploy.sh list-uploads               print each uploaded file on the server with its size (read-only)
#        scripts/deploy.sh out [--dry-run]            sync out/ to the web root (--delete, server-only folders excluded)
#        scripts/deploy.sh cron [--dry-run]           each folder of cron-scripts/ to its cron's folder on the hosting
#        scripts/deploy.sh verify                     check that the live site answers
set -euo pipefail

SSH_TARGET=farakurim_cz@91.239.200.63
WEB_ROOT=/farakurim.cz
SITE=https://farakurim.cz
# The folder of the uploaded files, in the repo and in WEB_ROOT: UPLOADS_PATH (src/lib/shared/uploads.ts) without
# its slashes; a test checks it.
UPLOADS=uploads
# Not in out/ and only on the server: uploaded files, the old site's files (kept so old links keep working), the old
# site's virtual tour, the last vira.cz verse.
SERVER_ONLY=("/$UPLOADS/" /nahrane/ /virtualni_prohlidka/ /cache/)
# Days an old build's _next/static/ file stays on the server, so a tab opened before a release still loads the
# chunks it asks for later (the lightbox, the next page).
KEEP_STATIC_DAYS=30
# Each cron on the server runs the executable scripts of its own folder, CRON_PREFIX and the cron's name (its
# schedule is set only on the hosting), outside WEB_ROOT: cron-scripts/<name>/ goes to $CRON_PREFIX<name>/, with
# the shared PHP files directly in cron-scripts/ (github.inc.php). The log of the workflow dispatch lives next to the
# scripts, its token in PRIVATE_DIR (cron-scripts/github.inc.php), both only on the server.
CRON_PREFIX=/CRON.

cd "$(dirname "$0")/.."
# The temporary folder of check-uploads or prune_static, removed however the script ends.
tmp=
trap '[ -z "$tmp" ] || rm -rf "$tmp"' EXIT

warn() {
  echo "warning: $1" >&2
}
fail() {
  echo "error: $1" >&2
  exit 1
}
# Sets n to rsync's -n for --dry-run.
parse_dry_run() {
  n=()
  case "${1:-}" in
    "") ;;
    --dry-run) n=(-n) ;;
    *) fail "unknown option $1" ;;
  esac
}

cmd_uploads() {
  local n
  parse_dry_run "$@"
  if [ -z "$(find "$UPLOADS" -type f 2>/dev/null | head -1)" ]; then
    echo "$UPLOADS/ is empty: nothing to upload."
    return
  fi
  # --ignore-existing and no --delete: the server holds the only copy of earlier uploads.
  rsync -az "${n[@]}" --itemize-changes --ignore-existing --chmod=D755,F644 \
    "$UPLOADS/" "$SSH_TARGET:$WEB_ROOT/$UPLOADS/" | { grep '^<f' || true; } | sed "s|^[^ ]* |/$UPLOADS/|"
}

cmd_pull_uploads() {
  local n
  parse_dry_run "$@"
  mkdir -p "$UPLOADS"
  # --ignore-existing and no --delete: files staged but not released yet stay as they are.
  rsync -az "${n[@]}" --itemize-changes --ignore-existing \
    "$SSH_TARGET:$WEB_ROOT/$UPLOADS/" "$UPLOADS/" | { grep '^>f' || true; } | sed "s|^[^ ]* |$UPLOADS/|"
}

cmd_check_uploads() {
  tmp=$(mktemp -d)
  # Every upload the content links (pnpm uploads linked: also the paths the code derives, such as each album photo
  # width, which out/ never spells out): from the file the check job saved, or made here in the repo. A failing list
  # stops here (pipefail), and an empty one is refused. Sorted and compared in the C locale: in another, comm can call
  # sort's order unsorted and stop before it names the missing files.
  if [ -n "${1:-}" ]; then
    [ -f "$1" ] || fail "$1 is missing: the list of pnpm uploads linked."
    LC_ALL=C sort -u "$1" > "$tmp/linked"
  else
    pnpm --silent uploads linked | LC_ALL=C sort -u > "$tmp/linked"
  fi
  [ -s "$tmp/linked" ] || fail "pnpm uploads linked listed no file."
  ssh "$SSH_TARGET" "cd $WEB_ROOT && find $UPLOADS -type f" | sed 's|^|/|' | LC_ALL=C sort -u > "$tmp/on-server"
  LC_ALL=C comm -23 "$tmp/linked" "$tmp/on-server" > "$tmp/missing"
  if [ -s "$tmp/missing" ]; then
    cat "$tmp/missing"
    fail "The build links files that are not in $WEB_ROOT/$UPLOADS/ yet. Upload them first (pnpm release)."
  fi
  echo "All $(wc -l < "$tmp/linked") linked uploads are on the server."
}

cmd_list_uploads() {
  ssh "$SSH_TARGET" "cd $WEB_ROOT && find $UPLOADS -type f -printf '%s /%p\n'"
}

cmd_out() {
  local n excludes=()
  parse_dry_run "$@"
  [ -f out/index.html ] || fail "out/ is missing: build first."
  for dir in "${SERVER_ONLY[@]}"; do excludes+=("--exclude=$dir"); done
  # --delete keeps the web root equal to the build (stale pages); the excludes protect the server-only folders
  # from it, and the filter keeps old _next/static/ files for prune_static.
  rsync -az "${n[@]}" --itemize-changes --delete "${excludes[@]}" --filter='P /_next/static/**' --chmod=D755,F644 \
    out/ "$SSH_TARGET:$WEB_ROOT/"
  prune_static "${n[@]}"
}

# Deletes the _next/static/ files that are not in out/ and older than KEEP_STATIC_DAYS, printed like rsync's
# deletions (-n only prints them), then the folders they leave empty (an old build's _next/static/<build id>/).
prune_static() {
  tmp=$(mktemp -d)
  (cd out && find _next/static -type f) | LC_ALL=C sort > "$tmp/current"
  ssh "$SSH_TARGET" "cd $WEB_ROOT && find _next/static -type f -mtime +$KEEP_STATIC_DAYS" | LC_ALL=C sort > "$tmp/old"
  comm -23 "$tmp/old" "$tmp/current" > "$tmp/stale"
  [ -s "$tmp/stale" ] || return 0
  sed 's/^/*deleting   /' "$tmp/stale"
  [ "${1:-}" = -n ] ||
    ssh "$SSH_TARGET" "cd $WEB_ROOT && while IFS= read -r f; do find \"\$f\" -maxdepth 0 -type f -delete; done &&
      find _next/static -mindepth 1 -type d -empty -delete" < "$tmp/stale"
}

cmd_cron() {
  local n dir name scripts shared=(cron-scripts/*.php)
  parse_dry_run "$@"
  [ -e "${shared[0]}" ] || shared=()
  for dir in cron-scripts/*/; do
    name=$(basename "$dir")
    # The cron's name becomes a folder at the root of the hosting space: nothing that could leave it.
    [[ "$name" =~ ^[A-Za-z0-9_-]+$ ]] || fail "cron folder cron-scripts/$name/: use letters, digits, - and _ only"
    scripts=("$dir"*.php)
    [ -e "${scripts[0]}" ] || fail "cron folder cron-scripts/$name/ has no PHP script"
    # The PHP files alone, so the cron folder's own permissions stay; no --delete, so the log next to them stays.
    # The scripts 700: the hosting runs only executable scripts. The shared files 600: the scripts require them, the
    # cron must not run them. Checksums, as a checkout's mtimes differ from the machine that uploaded last:
    # a changed content (<f) or permission (.f...p) is listed, a mere mtime update is not (.f..t).
    {
      rsync -tzc --perms "${n[@]}" --itemize-changes --chmod=F700 "${scripts[@]}" "$SSH_TARGET:$CRON_PREFIX$name/"
      [ ${#shared[@]} -eq 0 ] ||
        rsync -tzc --perms "${n[@]}" --itemize-changes --chmod=F600 "${shared[@]}" "$SSH_TARGET:$CRON_PREFIX$name/"
    } | { grep -E '^(<f|\.f...p)' || true; } | sed "s|^[^ ]* |$CRON_PREFIX$name/|"
  done
}

cmd_verify() {
  local ok=true
  check() {
    local code
    code=$(curl -s -o /dev/null -w '%{http_code}' "$SITE$1")
    echo "$code $SITE$1"
    [ "$code" = "$2" ]
  }
  check / 200 || ok=false
  check /neexistuje/ 404 || ok=false # the Czech 404 page
  check /virtualni_prohlidka/ 200 || warn "The virtual tour is missing on the server."
  check /kontakty/ 200 || ok=false
  $ok || fail "The site does not answer as expected."
}

case "${1:-}" in
  uploads) shift && cmd_uploads "$@" ;;
  pull-uploads) shift && cmd_pull_uploads "$@" ;;
  check-uploads) shift && cmd_check_uploads "$@" ;;
  list-uploads) cmd_list_uploads ;;
  out) shift && cmd_out "$@" ;;
  cron) shift && cmd_cron "$@" ;;
  verify) shift && cmd_verify "$@" ;;
  *) sed -n '6,13p' "$0" | sed 's/^# \{0,1\}//' >&2 && exit 2 ;;
esac
