#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
root="$PWD/.toolcache/root"
path="${ANDROID_JAR:-$(find "$PWD/.toolcache/platform" -name android.jar -print -quit 2>/dev/null || true)}"
r8="${R8_JAR:-$PWD/.toolcache/r8.jar}"
aapt="${AAPT:-$root/usr/bin/aapt}"
align="${ZIPALIGN:-$root/usr/bin/zipalign}"
apksigner="${APKSIGNER_JAR:-$root/usr/share/java/apksigner.jar}"
export JAVA_HOME="${JAVA_HOME:-$PWD/.toolcache/jdk}"
export PATH="$JAVA_HOME/bin:$PATH"
export LD_LIBRARY_PATH="$root/usr/lib:$root/usr/lib/aarch64-linux-gnu/android:$root/usr/lib/aarch64-linux-gnu:$root/lib/aarch64-linux-gnu:${LD_LIBRARY_PATH:-}"
for f in "$path" "$r8" "$apksigner" "$aapt" "$align"; do test -f "$f" || { echo "Missing $f" >&2; exit 1; }; done
umask 077
mkdir -p build keys
w=$(mktemp -d "$PWD/build/.work.XXXXXX")
trap 'rm -rf "$w"' EXIT
mkdir -p "$w"/{classes,dex,assets}
cp web/{index.html,style.css,catalog.js,bundled.js,app.js} "$w/assets/"
output=build/akha-hymns-preview.apk
if [[ -n ${CATALOG_JSON:-} ]]; then
    python3 - "$CATALOG_JSON" "$w/assets/bundled.js" <<'PY'
import json, pathlib, sys
raw=pathlib.Path(sys.argv[1]); assert raw.stat().st_size <= 4_000_000
x=json.loads(raw.read_text(encoding='utf-8'))
pathlib.Path(sys.argv[2]).write_text('window.BUNDLED_CATALOG = '+json.dumps(x,ensure_ascii=True)+';\n')
PY
    output=private/akha-hymns-with-catalog.apk
fi
javac --release 8 -encoding UTF-8 -cp "$path" -d "$w/classes" android/MainActivity.java
jar cf "$w/input.jar" -C "$w/classes" .
java -cp "$r8" com.android.tools.r8.D8 --min-api 23 --lib "$path" --output "$w/dex" "$w/input.jar"
"$aapt" package -f -M android/AndroidManifest.xml -S android/res -A "$w/assets" -I "$path" -F "$w/base.apk"
(cd "$w/dex" && "$aapt" add "$w/base.apk" classes.dex)
"$align" -f 4 "$w/base.apk" "$w/aligned.apk"
if [[ ! -f keys/preview.p12 ]]; then
  keytool -genkeypair -alias akha-preview -keyalg RSA -keysize 2048 -validity 3650 -dname 'CN=Akha Hymns Preview' -storetype PKCS12 -keystore keys/preview.p12 -storepass android -keypass android
fi
mkdir -p "$(dirname "$output")"
java -jar "$apksigner" sign --ks keys/preview.p12 --ks-pass pass:android --out "$output" "$w/aligned.apk"
java -jar "$apksigner" verify --verbose "$output"
"$align" -c 4 "$output"
"$aapt" dump badging "$output" | sed -n '1,12p'
sha256sum "$output"
