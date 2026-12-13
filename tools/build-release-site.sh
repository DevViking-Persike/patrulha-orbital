#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."
export QUEST_APK_PATH="${QUEST_APK_PATH:-$PWD/releases/PatrulhaOrbital-Quest-release.apk}"
export QUEST_RELEASE_CERT_SHA256="${QUEST_RELEASE_CERT_SHA256:-$(cat releases/PatrulhaOrbital-Quest-release.cert.sha256)}"
tools/check-quest-apk.sh public
npm run build
