#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
sdk="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/Library/Android/sdk}}"
tools="$sdk/build-tools/36.0.0"
platform="$sdk/platforms/android-36/android.jar"
output="$PWD/android/build"
java_bin="${JAVA_HOME:+$JAVA_HOME/bin/}"

if [[ ! -x "$tools/aapt2" || ! -f "$platform" ]]; then
  echo "Android SDK Platform 36 ve Build-Tools 36.0.0 gerekli. SDK yolunu ANDROID_HOME ile belirtin." >&2
  exit 1
fi

mkdir -p "$output"
work="$(mktemp -d "$output/.work.XXXXXXXX")"
trap 'rm -rf "$work"' EXIT
mkdir -p "$work/assets/styles" "$work/classes" "$work/dex"

sed -E '/fonts\.googleapis\.com|fonts\.gstatic\.com/d; /<\/head>/i\
  <link rel="stylesheet" href="./styles/android.css" />
' index.html > "$work/assets/index.html"
cp -R src "$work/assets/"
cp styles/*.css "$work/assets/styles/"
cp android/game.css "$work/assets/styles/android.css"

"$tools/aapt2" compile --dir android/res -o "$work/resources.zip"
"$tools/aapt2" link -I "$platform" --manifest android/AndroidManifest.xml \
  -A "$work/assets" -o "$work/unsigned.apk" "$work/resources.zip"
"${java_bin}javac" --release 8 -classpath "$platform" -d "$work/classes" \
  android/src/com/patinobeti/game/MainActivity.java
"$tools/d8" --lib "$platform" --min-api 24 --output "$work/dex" \
  "$work/classes/com/patinobeti/game/"*.class
zip -q -j "$work/unsigned.apk" "$work/dex/classes.dex"
"$tools/zipalign" -f 4 "$work/unsigned.apk" "$work/aligned.apk"

keystore="$output/debug.keystore"
if [[ ! -f "$keystore" ]]; then
  "${java_bin}keytool" -genkeypair -keystore "$work/debug.keystore" -storepass android \
    -keypass android -alias androiddebugkey -keyalg RSA -keysize 2048 \
    -validity 10000 -dname 'CN=Android Debug,O=Android,C=US'
  ln "$work/debug.keystore" "$keystore" || [[ -f "$keystore" ]]
fi

"$tools/apksigner" sign --ks "$keystore" --ks-pass pass:android \
  --out "$work/pati-nobeti-debug.apk" "$work/aligned.apk"
"$tools/apksigner" verify "$work/pati-nobeti-debug.apk"
mv -f "$work/pati-nobeti-debug.apk" "$output/"
echo "$output/pati-nobeti-debug.apk"
