#!/bin/sh
# Run from the repository root. No media, packs or archives are downloaded.
set -eu
dir=archive/admission
out=build/admission/verification
mkdir -p "$out"
node "$dir/build.mjs" --check
run(){
  script=$1
  file=$2
  shift 2
  node "$dir/$script.mjs" "$@" >"$out/$file"
  cmp "$dir/results/$file" "$out/$file"
  echo "$file verified"
}
run pressure pressure.txt
run native native.json 5
if [ "${1:-}" = --full ]; then
  run sweep sweep.jsonl
  run replay replay.jsonl
  run fast fast.jsonl
  run erte erte.jsonl
  run native 25.json 25
  run figure6 figure6.jsonl
  node archive/781a/cold/build.mjs --pool
  run ports ports.jsonl
fi
node "$dir/register.mjs"
