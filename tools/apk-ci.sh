#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

# Atualizar esta referência junto com uma nova publicação do APK assinado.
esperado=f99aeae94690483947be9aebdeb36a05d441de274d5b39bfc947467599c1baf9
alvo=releases/PatrulhaOrbital-Quest-release.apk
conferir() {
  printf '%s  %s\n' "$esperado" "$1" | shasum -a 256 -c -
}

if [[ -e "$alvo" ]]; then
  conferir "$alvo"
  exit 0
fi

temporario=$(mktemp releases/apk-ci.XXXXXXXX)
trap 'rm -f "$temporario"' EXIT
curl --proto '=https' --fail --silent --show-error --retry 2 \
  --max-filesize 104857600 --connect-timeout 12 --max-time 180 \
  'https://orbita.victorpersike.dev.br/downloads/PatrulhaOrbital-Quest.apk' \
  --output "$temporario"
conferir "$temporario"
mv -n "$temporario" "$alvo"
conferir "$alvo"
