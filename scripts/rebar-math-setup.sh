#!/usr/bin/env bash
# The math model, installed where the bundle's server row expects it.
#
# The row in packages/bundle/web-app/cordis.patch.yml starts
# ~/.local/share/rebar-math/prover/serve, so this clones that repository there,
# brings its pinned core submodule with it, and runs the checkout's own setup
# check. It stops at the first thing the machine is missing instead of leaving
# a checkout that looks installed and is not.
#
#   scripts/rebar-math-setup.sh             install, then report what is missing
#   scripts/rebar-math-setup.sh --venv      also build the checkout's .venv with torch
#   scripts/rebar-math-setup.sh --lean      also install Lean through elan into ~/.elan
#   scripts/rebar-math-setup.sh --mathlib   also clone Mathlib and fetch its cache (large)
#   scripts/rebar-math-setup.sh --update    fast-forward an existing checkout
#
# The checkpoint ships in the repository, so there is no model download. Lean
# is what a machine usually lacks, and math_check needs it.
set -euo pipefail

REPO="${REBAR_MATH_REPO:-https://github.com/emiliano-go/rebar-math.git}"
DEST="${REBAR_MATH_HOME:-$HOME/.local/share/rebar-math}"

log() { printf 'rebar-math: %s\n' "$*"; }
die() { printf 'rebar-math: %s\n' "$*" >&2; exit 1; }

usage() {
  sed -n '2,16p' "$0" | sed 's/^# \{0,1\}//'
}

update=0
forward=()
for arg in "$@"; do
  case "$arg" in
    -h|--help) usage; exit 0 ;;
    --update) update=1 ;;
    --venv|--lean|--mathlib) forward+=("$arg") ;;
    *) die "unknown argument: $arg (try --help)" ;;
  esac
done

command -v git >/dev/null 2>&1 || die "git is required"

if [[ -d "$DEST/.git" ]]; then
  if (( update )); then
    log "updating $DEST"
    git -C "$DEST" pull --ff-only
  else
    log "using the existing checkout at $DEST (--update fast-forwards it)"
  fi
else
  log "cloning $REPO into $DEST"
  mkdir -p "$(dirname "$DEST")"
  git clone --recurse-submodules "$REPO" "$DEST"
fi

# The model's core is a pinned submodule; without it the seam refuses to
# import, which is the failure this line exists to prevent.
if [[ -f "$DEST/.gitmodules" ]]; then
  log "bringing the pinned core submodule"
  git -C "$DEST" submodule update --init --recursive
fi

# The venv is built first, so the check that follows runs under the
# interpreter that will actually serve the tools; a check under the machine's
# python3 would report torch missing on a machine where it is installed.
command -v python3 >/dev/null 2>&1 || die "python3 is required"
if [[ " ${forward[*]-} " == *" --venv "* ]]; then
  log "building the interpreter environment (first run downloads torch)"
  python3 "$DEST/prover/setup.py" --venv
  remaining=()
  for flag in "${forward[@]-}"; do
    [[ "$flag" == "--venv" ]] || remaining+=("$flag")
  done
  forward=("${remaining[@]-}")
fi

python="$DEST/.venv/bin/python"
if [[ ! -x "$python" ]]; then
  python="$(command -v python3)"
  log "no .venv in the checkout, checking with $python (--venv builds one)"
else
  log "checking with $python"
fi
"$python" "$DEST/prover/setup.py" --smoke "${forward[@]-}"

cat <<EOF

rebar-math is installed at $DEST.
Start the harness (pnpm dsh web) and the rebar-math tools are in the session:
math_status, math_check, math_ladder, math_prove.
EOF
