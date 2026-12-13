#!/usr/bin/env bash
# Install the Devin CLI from the release manifest (checksum-verified).
#
# The published install script (cli.devin.ai/install.sh) ends by running
# `devin setup`, an interactive wizard that exits non-zero without a TTY, so
# CI installs straight from the manifest instead.
set -euo pipefail

TARGET="${DEVIN_CLI_TARGET:-x86_64-unknown-linux}"

MANIFEST=$(curl -fsSL https://static.devin.ai/cli/current/manifest.json)
VERSION=$(echo "$MANIFEST" | jq -r '.version')
URL=$(echo "$MANIFEST" | jq -r --arg t "$TARGET" '.platforms[$t].url')
SHA=$(echo "$MANIFEST" | jq -r --arg t "$TARGET" '.platforms[$t].sha256')

curl -fsSL "$URL" -o /tmp/devin-cli.tar.gz
echo "$SHA  /tmp/devin-cli.tar.gz" | sha256sum -c -

DEST="$HOME/.local/share/devin/cli/_versions/$VERSION"
mkdir -p "$DEST" "$HOME/.local/bin"
tar xzf /tmp/devin-cli.tar.gz -C "$DEST"
ln -sf "$DEST/bin/devin" "$HOME/.local/bin/devin"
rm /tmp/devin-cli.tar.gz

echo "Installed devin v$VERSION to $HOME/.local/bin/devin"
