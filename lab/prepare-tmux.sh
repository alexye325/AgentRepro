#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p targets/tmux
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
dest="$PWD/targets/tmux"
cd case71611/tui
sqv --keyring /usr/share/keyrings/debian-archive-keyring.gpg --cleartext --output "$d/Release" InRelease
awk 'length($1)==64 && $3=="main/binary-amd64/Packages.xz"{print $1"  Packages.xz"}' "$d/Release" | sha256sum -c -
xzcat Packages.xz | awk 'BEGIN{RS=""}/^Package: tmux\n/{print}' > "$d/pkg"
cmp "$d/pkg" tmux.txt
awk '/^SHA256:/{print $2"  tmux.deb"}' tmux.txt |sha256sum -c -
dpkg-deb -x tmux.deb "$dest"
echo "2967b531cb415b19afbc153bc19eff1c2e461726781a36c27c855a166bb36d4b  $dest/usr/bin/tmux"|sha256sum -c -
