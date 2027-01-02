#!/bin/sh
set -eu
dir=archive/cohort
out=build/cohort/replay
mkdir -p "$out"
# Intermediate packs are ignored. Compare the browser assets before writing any.
for variant in cohort six-lines; do
  node archive/781a/cold/build.mjs "--$variant"
  node archive/781a/cold/build.mjs "--$variant" --check
done
node "$dir/site.mjs" --check
node --test "$dir"/*-tests.mjs
node "$dir/register.mjs"
if [ "${1:-}" = --full ]; then
  export EMAS_COHORT=1
  node --test --test-concurrency=3 archive/session/*tests.mjs 781a-day-tests.mjs 781a-day-accounts-tests.mjs 781a-day-reader-tests.mjs 781a-day-restart-tests.mjs
  node archive/native/rebuild.mjs --cohort --tracks >"$out/rebuild"
  grep -v '^Pack build' "$out/rebuild" >"$out/rebuild.txt"
  node archive/session/night.mjs >"$out/night.txt"
  node "$dir/work.mjs" >"$out/work.json"
  node "$dir/shift.mjs" >"$out/shift.txt"
  node "$dir/mix.mjs" >"$out/mix.json"
  node "$dir/mix.mjs" --advance >"$out/advance.json"
  for n in 6 25 55; do node "$dir/shared.mjs" "$n"; done >"$out/shared.jsonl"
  for file in rebuild.txt night.txt work.json shift.txt mix.json advance.json shared.jsonl; do
    cmp "$dir/results/$file" "$out/$file"
    echo "$file verified"
  done
fi
