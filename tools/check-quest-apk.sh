#!/usr/bin/env bash
set -euo pipefail

verification_mode="${1:-test}"
if [[ "$verification_mode" != "test" && "$verification_mode" != "public" ]]; then
  echo "Uso: $0 [test|public]" >&2
  exit 2
fi
apk_file="${QUEST_APK_PATH:-dist/downloads/PatrulhaOrbital-Quest.apk}"
android_sdk="${ANDROID_SDK_ROOT:-${ANDROID_HOME:-$HOME/Library/Android/sdk}}"
android_tools="${ANDROID_BUILD_TOOLS:-$android_sdk/build-tools/36.1.0}"
"$android_tools/apksigner" verify --verbose "$apk_file"
apk_manifest="$("$android_tools/aapt" dump badging "$apk_file")"
if ! grep -Eq "^package: name='br[.]dev[.]patrulhaorbital[.]quest'" <<< "$apk_manifest"; then
  echo 'Pacote Android inesperado.' >&2
  exit 1
fi
if ! grep -Eq "^native-code:.*'arm64-v8a'" <<< "$apk_manifest"; then
  echo 'APK sem biblioteca para arm64-v8a.' >&2
  exit 1
fi
if grep -Eq '^application-debuggable' <<< "$apk_manifest"; then
  echo 'APK com depuração habilitada. Próprio para testes via ADB.'
  [[ "$verification_mode" != "public" ]] || exit 1
fi
if [[ "$verification_mode" == "public" ]]; then
  signer_details="$("$android_tools/apksigner" verify --print-certs "$apk_file")"
  if [[ ! "${QUEST_RELEASE_CERT_SHA256:-}" =~ ^[0-9a-fA-F]{64}$ ]]; then
    echo 'Defina QUEST_RELEASE_CERT_SHA256 com a impressão digital do certificado de release.' >&2
    exit 1
  fi
  if ! grep -Eqi "^Signer #1 certificate SHA-256 digest: ${QUEST_RELEASE_CERT_SHA256}$" <<< "$signer_details"; then
    echo 'O certificado do APK diverge do certificado de release.' >&2
    exit 1
  fi
fi
