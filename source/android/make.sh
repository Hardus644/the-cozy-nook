set -e
cd "$(dirname "$0")"; J=$1; unset JAVA_TOOL_OPTIONS
python3 - <<'P'
from PIL import Image,ImageDraw
def art(S,k,bg):
    im=Image.new('RGBA',(S,S),bg);d=ImageDraw.Draw(im);q=S/256*k;o=S/2-128*q-0*q;oy=S/2-129*q
    for c,x,y in [('#c81e56',56,70),('#2b8c93',96,46),('#7456b5',136,62),('#e8834a',172,86)]:d.rectangle((o+x*q,oy+y*q,o+(x+34)*q,oy+196*q),fill=c)
    d.rectangle((o+40*q,oy+196*q,o+216*q,oy+212*q),fill='#8a3f2a');return im
art(432,.78,(0,0,0,0)).save('res/mipmap-xxxhdpi/front.png');art(768,.95,'#ffd3c4').resize((192,192),Image.LANCZOS).save('res/mipmap-xxxhdpi/icon.png')
P
B=$(mktemp -d /tmp/cozyapk.XXXX); DEST=$2; mkdir -p $B/c $B/assets/game "$DEST"; for f in index.html local.js link.js update.js online.js version.txt three.slim.js fredoka.woff2 icon-192.png icon-512.png manifest.webmanifest; do cp ../web/$f $B/assets/game/; done; echo "assets $B/assets"
javac -nowarn -source 8 -target 8 -bootclasspath $J -d $B/c src/nook/cozy/*.java 2>&1 | grep -v warning || true
dalvik-exchange --dex --min-sdk-version=24 --output=$B/classes.dex $B/c
aapt package -f -M AndroidManifest.xml -S res -A $B/assets -I $J -0 arsc -F $B/a.apk
(cd $B && zip -q a.apk classes.dex)
zipalign -f 4 $B/a.apk $B/b.apk
apksigner sign --v1-signing-enabled true --v2-signing-enabled true --v3-signing-enabled true --v4-signing-enabled false --min-sdk-version 21 --ks key.jks --ks-pass "pass:$COZY_PASS" --out "$DEST/The Cozy Nook.apk" $B/b.apk
apksigner verify -v "$DEST/The Cozy Nook.apk" | head -5; zipalign -c 4 "$DEST/The Cozy Nook.apk" && echo aligned
aapt dump badging "$DEST/The Cozy Nook.apk" | head -20; aapt list "$DEST/The Cozy Nook.apk"; ls -la "$DEST"
