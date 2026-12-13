#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 1 ]]; then
  echo "Uso: $0 imagem:tag" >&2
  exit 2
fi
scanner='aquasec/trivy:0.77.0@sha256:6c905f47039ccead7e05e9c452b9a880e02d5a410d7eb6b70fa71fd9f7f54a36'
docker image save "$1" | docker run --rm -i --entrypoint sh "$scanner" -ec '
  cat > /tmp/site.tar
  trivy image --scanners vuln --severity HIGH,CRITICAL --exit-code 1 --no-progress --input /tmp/site.tar
'
