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
    python3 - "$CATALOG_JSON" "$w/assets/bundled.js" "$w/assets" <<'PY'
import html, json, os, pathlib, re, shutil, sys
raw=pathlib.Path(sys.argv[1]); assert raw.stat().st_size <= 4_000_000
x=json.loads(raw.read_text(encoding='utf-8'))
ids={s['score']['id'] for s in x.get('songs',[]) if s.get('score')}
if ids:
    folder=pathlib.Path(os.environ.get('SCORE_DIR','private/source-pdfs')).resolve()
    if not folder.is_relative_to((pathlib.Path.cwd()/'private').resolve()): raise SystemExit('Scores must come from private/')
    dst=pathlib.Path(sys.argv[3])/'scores'; dst.mkdir()
    for key in sorted(ids):
        if not re.fullmatch(r'[1-9][0-9]{0,2}-[1-9][0-9]{0,2}',key):raise SystemExit('Invalid score ID')
        normal=folder/(key+'.pdf'); duplicate=folder/(key+' (1).pdf')
        f=normal if normal.is_file() else duplicate
        with f.open('rb') as src:
            if src.read(5)!=b'%PDF-':raise SystemExit('Invalid score PDF: '+key)
        shutil.copyfile(f,dst/(key+'.pdf'))
    print('Bundled source volumes:',len(ids))
    assets=pathlib.Path(sys.argv[3]); shared=pathlib.Path('docs/read')
    ui=(shared/'index.html').read_text(encoding='utf-8').replace('<body>','<body data-platform="android">')
    ui=ui.replace('../mark.svg','mark.svg').replace('<a id="home" href="../" aria-label="Akha Hymns homepage">','<span class="brand-static">').replace('<span>Akha Hymns</span></a>','<span>Akha Hymns</span></span>')
    (assets/'index.html').write_text(ui,encoding='utf-8')
    for name in ('reader.css','reader.mjs','hymn-crops.mjs'):shutil.copyfile(shared/name,assets/name)
    shutil.copyfile('docs/mark.svg',assets/'mark.svg')
    entries=[{k:s.get(k) for k in ('number','title','score')} for s in x['songs']]
    canonical=(shared/'songbook.mjs').read_text(encoding='utf-8')
    dev=json.loads(canonical.removeprefix('export const songs = ').strip().removesuffix(';'))
    def identity(s):
        r=s.get('score') or {}
        return s['number'],s['title'],r.get('id'),r.get('pages')
    if list(map(identity,entries))!=list(map(identity,dev)):
        raise SystemExit('Regenerate score assets and catalog for the supplied edition')
    shutil.copyfile(shared/'songbook.mjs',assets/'songbook.mjs')
    rendered=pathlib.Path('private/rendered/score')
    if rendered.is_dir():
        rs=pathlib.Path(sys.argv[3])/'score'
        for key in sorted(ids):
            pages=next(s['score']['pages'] for s in x['songs'] if s.get('score') and s['score']['id']==key)
            (rs/key).mkdir(parents=True)
            for i in range(1,pages+1):
                f=rendered/key/(str(i)+'.png')
                if not f.is_file() or f.stat().st_size<4096:raise SystemExit('Rendered score missing: '+key+'/'+str(i))
                shutil.copyfile(f,rs/key/f.name)
pathlib.Path(sys.argv[2]).write_text('window.BUNDLED_CATALOG = '+json.dumps(x,ensure_ascii=True)+';\n')
PY
    output=private/Akha-Hymns-1.2.0.apk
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
