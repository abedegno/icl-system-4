#!/bin/sh
# From the repository root. Existing project dependencies and source decks.
set -eu
mkdir -p build/residency
for variant in installation session residency integer-input
do
 node archive/781a/cold/build.mjs --"$variant"
 node archive/781a/cold/build.mjs --"$variant" --check
done
node archive/installation/site.mjs --check
node --test --test-name-pattern='4/75|eight associative|page turning|P1 privilege|masked clock|LSP and SSP|saved process' test.mjs
node --test archive/residency/table-tests.mjs
export EMAS_RESIDENCY=1
node --test --test-concurrency=2 archive/session/*tests.mjs archive/native/hardware-tests.mjs mps74-tests.mjs archive/rotating/guest-tests.mjs
node --test --test-concurrency=2 781a-day-tests.mjs 781a-day-reader-tests.mjs 781a-day-restart-tests.mjs 781a-day-accounts-tests.mjs
for name in pressure shared wide transfer tape-limit night
do
 node "archive/session/$name.mjs"
done
node archive/native/rebuild.mjs --residency --tracks
node archive/residency/checked.mjs
node archive/residency/workload.mjs
node archive/residency/compile.mjs
node archive/residency/audit.mjs
if [ "${1:-}" = "--measure" ]; then
 sh archive/residency/compare.sh
 node archive/session/measure.mjs --traffic --residency --references >build/residency/markers.json
 node archive/session/measure.mjs --traffic --residency --full >build/residency/full.json
 node archive/residency/audit.mjs --fresh
fi
