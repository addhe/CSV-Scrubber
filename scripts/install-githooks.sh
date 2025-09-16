#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT_DIR="$(cd "$(dirname "$0")"/.. && pwd)"
HOOKS_DIR="${REPO_ROOT_DIR}/.git/hooks"
TEMPLATE_DIR="${REPO_ROOT_DIR}/githooks"

if [[ ! -d "${REPO_ROOT_DIR}/.git" ]]; then
  echo "[hooks] .git directory not found. Initialize git first (git init)."
  exit 0
fi

mkdir -p "${HOOKS_DIR}"

# Install pre-commit hook
if [[ -f "${TEMPLATE_DIR}/pre-commit" ]]; then
  echo "[hooks] Installing pre-commit hook"
  rm -f "${HOOKS_DIR}/pre-commit"
  cp "${TEMPLATE_DIR}/pre-commit" "${HOOKS_DIR}/pre-commit"
  chmod +x "${HOOKS_DIR}/pre-commit"
else
  echo "[hooks] No pre-commit hook template found at ${TEMPLATE_DIR}/pre-commit"
fi

echo "[hooks] Installation complete"
