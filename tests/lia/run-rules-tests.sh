#!/usr/bin/env bash
# قواعد Realtime Database الحقيقية لـ LIA ON TOP على المُحاكي. المتطلبات: java + مجلد FBEMU فيه firebase-tools و@firebase/rules-unit-testing
set -e
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"; FBEMU="${FBEMU:-/tmp/fbemu}"
RUN="$(mktemp -d)"; cat > "$RUN/firebase.json" <<J
{"database":{"rules":"database.rules.json"},"emulators":{"database":{"port":9006},"ui":{"enabled":false}}}
J
cp "$ROOT/database.rules.json" "$RUN/database.rules.json"
cd "$RUN"
env -u HTTPS_PROXY -u https_proxy -u HTTP_PROXY -u http_proxy "$FBEMU/node_modules/.bin/firebase" emulators:exec --only database --project demo-ehsmaha "FBEMU=$FBEMU node $ROOT/tests/lia/rules.test.mjs"
