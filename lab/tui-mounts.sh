sha256sum --quiet -c case71611/tui/original.sha256
echo "2967b531cb415b19afbc153bc19eff1c2e461726781a36c27c855a166bb36d4b  targets/tmux/usr/bin/tmux"|sha256sum --check --status -
for f in libsystemd.so.0 libtinfo.so.6 libevent_core-2.1.so.7 libresolv.so.2 libjemalloc.so.2 libcap.so.2 libexpat.so.1 libz.so.1; do
  mounts+=(--ro-bind "/lib/x86_64-linux-gnu/$f" "/lib/x86_64-linux-gnu/$f")
done
mounts+=(--ro-bind "$PWD/targets/tmux/usr/bin/tmux" /bin/tmux --ro-bind /bin/dash /bin/sh --ro-bind /usr/bin/dirname /bin/dirname
 --ro-bind /usr/bin/python3.13 /bin/python3 --ro-bind /usr/lib/python3.13 /usr/lib/python3.13
 --ro-bind /usr/share/terminfo /usr/share/terminfo --ro-bind "$PWD/lab/tmux-passwd" /etc/passwd
 --ro-bind "$PWD/case71611/tui/original" /path/to)
mounts+=(--ro-bind /usr/lib/locale/C.utf8 /usr/lib/locale/C.utf8)
