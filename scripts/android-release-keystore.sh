#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
CERTS="$ROOT/certs"
KEYSTORE="$CERTS/pickandpaint-release.keystore"
PROPS="$CERTS/keystore.properties"
ALIAS="pickandpaint"

mkdir -p "$CERTS"

if [[ -f "$KEYSTORE" ]]; then
  echo "Keystore already exists: $KEYSTORE" >&2
  exit 1
fi

echo "Generating release keystore at $KEYSTORE"
echo "Use a long password. You will copy the same password into certs/keystore.properties."
keytool -genkeypair -v -storetype PKCS12 \
  -keystore "$KEYSTORE" \
  -alias "$ALIAS" \
  -keyalg RSA -keysize 2048 -validity 10000

cat > "$PROPS" <<EOF
storeFile=certs/pickandpaint-release.keystore
storePassword=CHANGE_ME
keyAlias=$ALIAS
keyPassword=CHANGE_ME
EOF

echo
echo "Wrote $PROPS with placeholder passwords."
echo "Replace CHANGE_ME with the store password and key password you just typed."
echo "Then run: npm run keys:push"
echo
echo "SHA-1 (Play App Signing / any Google API that asks for it):"
keytool -list -v -keystore "$KEYSTORE" -alias "$ALIAS" | grep -E 'SHA1:|SHA-1:|Alias name:' || true
