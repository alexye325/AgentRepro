#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
v=$1
shift
mounts=()
for f in libdl.so.2 libstdc++.so.6 libgcc_s.so.1 libm.so.6 libpthread.so.0 libc.so.6; do
  mounts+=(--ro-bind "/lib/x86_64-linux-gnu/$f" "/lib/x86_64-linux-gnu/$f")
done
case "$v" in
  probe) ;;
  0.180.0)
    [[ $1 == identify || $1 == tui71611 ]] && [[ -f targets/0.180.0/codex ]] || exit 2
    if [[ $1 == tui71611 ]]; then source lab/tui-mounts.sh; fi
    pin=$(cat targets/0.180.0/sha256)
    [[ $pin == 046cfe6da4cb02263537141873d63f8a7b457062aabc4a47d99a08c37ccec51b ]] || exit 2
    [[ $pin =~ ^[a-f0-9]{64}$ ]] || exit 2
    echo "$pin  targets/$v/codex" | sha256sum --check --status -
    mounts+=(--ro-bind "$PWD/targets/$v/codex" /bin/codex);;
  0.172.0|0.173.0|0.174.0)
    grep -F "  targets/$v/codex" stage/fetch.txt | sha256sum --check --status -
    mounts+=(--ro-bind "$PWD/targets/$v/codex" /bin/codex);;
  *) exit 2;;
esac
hostnet=$(readlink /proc/self/ns/net)
hostpid=$(readlink /proc/self/ns/pid)
exec env -i PATH=/usr/bin:/bin /usr/bin/timeout -k 3 90 /usr/bin/bwrap --unshare-all --unshare-user --disable-userns --die-with-parent --new-session --cap-drop ALL \
 --clearenv --setenv PATH /bin --setenv HOME /home/lab --setenv CODEX_HOME /home/lab/.codex --setenv TMPDIR /tmp \
 --ro-bind "$(command -v node)" /bin/node --ro-bind /lib64/ld-linux-x86-64.so.2 /lib64/ld-linux-x86-64.so.2 "${mounts[@]}" \
 --ro-bind "$PWD/lab" /lab --ro-bind "$PWD/src" /src --dev /dev --proc /proc --remount-ro /proc \
 --tmpfs /tmp --tmpfs /home --dir /home/lab --dir /home/lab/.codex --tmpfs /work --chdir /work --remount-ro / \
 /bin/node /lab/gate.mjs "$hostnet" "$hostpid" "$v" "$@" </dev/null
