#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
for v in 0.172.0 0.173.0 0.174.0; do
  d=targets/$v
  mkdir -p "$d"
  verify_cli() { grep -F "  $d/codex" stage/fetch.txt | sha256sum --check -; }
  if test -f "$d/codex"; then verify_cli; chmod 500 "$d/codex"; continue; fi
  if ! test -s "$d/bin.tgz"; then
    curl -q --proto '=https' -fsSL --retry 2 --max-time 180 "https://registry.npmjs.org/@openai/codex/-/codex-$v-linux-x64.tgz" -o "$d/bin.part"
    mv "$d/bin.part" "$d/bin.tgz"
  fi
  node --input-type=module - "$v" <<'JS'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
const v=process.argv[2]
const hash=createHash('sha512')
for await(const chunk of fs.createReadStream('targets/'+v+'/bin.tgz'))hash.update(chunk)
const sri='sha512-'+hash.digest('base64')
if(!fs.readFileSync('stage/fetch.txt','utf8').split('\n').includes(v+' '+sri))throw Error('archive integrity')
console.log(v,sri)
JS
  tar -xOzf "$d/bin.tgz" package/vendor/x86_64-unknown-linux-musl/bin/codex > "$d/codex.part"
  mv "$d/codex.part" "$d/codex"
  verify_cli
  chmod 500 "$d/codex"
done
