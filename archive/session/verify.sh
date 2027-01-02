#!/bin/sh
# Run from the repository root with the existing project dependencies.
set -eu
mkdir -p build/session
node archive/781a/cold/build.mjs --installation
node archive/installation/site.mjs --check
node archive/781a/cold/build.mjs --session
node archive/781a/cold/build.mjs --session --check
node --test --test-concurrency=2 mps74-tests.mjs archive/installation/*tests.mjs archive/rotating/*tests.mjs archive/session/*tests.mjs
EMAS_SESSION=1 node --test --test-concurrency=2 781a-day-tests.mjs 781a-day-reader-tests.mjs 781a-day-restart-tests.mjs 781a-day-accounts-tests.mjs
for name in pressure shared wide transfer tape-limit night
do
 node "archive/session/$name.mjs"
done
node archive/native/rebuild.mjs --session --tracks
node archive/session/audit.mjs
