#!/bin/bash
set -eu
SDK=${SDK:-/tmp/sdk}
export PATH="$SDK/android-15:$PATH"
jar=$SDK/android-35/android.jar
mkdir -p build/classes build/dex
python3 standalone.py
mkdir -p build/pack
cp HaiScan.html build/pack/index.html
java -jar "$SDK/ecj.jar" -1.8 -proc:none -bootclasspath "$jar" -d build/classes Main.java Photo.java
d8 --min-api 26 --lib "$jar" --output build/dex build/classes/jp/haiscan/mobile/*.class
aapt package -f -M AndroidManifest.xml -I "$jar" -S res -A build/pack -F build/base.apk
(cd build/dex && zip -q ../base.apk classes.dex)
zipalign -f 4 build/base.apk build/aligned.apk
if [ ! -e "$HOME/haiscan.jks" ];then
 openssl rand -hex 24 > "$HOME/.haiscanpw"
 chmod 600 "$HOME/.haiscanpw"
 keytool -genkeypair -keystore "$HOME/haiscan.jks" -storepass:file "$HOME/.haiscanpw" -alias haiscan -keyalg RSA -keysize 3072 -validity 10000 -dname "CN=HaiScan"
fi
apksigner sign --ks "$HOME/haiscan.jks" --ks-pass file:"$HOME/.haiscanpw" --out HaiScan.apk build/aligned.apk
apksigner verify -v HaiScan.apk
aapt dump badging HaiScan.apk | head -8
