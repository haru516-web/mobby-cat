#!/usr/bin/env bash
# にゃっコレ TikTok 15秒 第3弾「222歩で猫に会える」(チャット風ギャグ + 実アプリ画面 + 実在猫)
# 実画面は shots/（Expo Web版の実機同等UIを撮影）。猫は catalog.ts の実在猫、名前も正式名。
set -e
ROOT=/d/mobby-cat
HERE=$(cd "$(dirname "$0")" && pwd)
WORK=${WORK:-$HERE/work3}
mkdir -p "$WORK"; cd "$WORK"
A=$ROOT/app/assets
cp "$A/ui/brand/logo-nekomobby.png" .
cp /c/Windows/Fonts/meiryob.ttc mb.ttc
FF="ffmpeg -loglevel error -y"
ENC="-c:v libx264 -pix_fmt yuv420p -r 30 -crf 17 -preset medium"
F="fontfile=mb.ttc"
tx() { local en=""; [ -n "$6" ] && en=":enable='$6'"; local t="${1//%/％}"
  echo "drawtext=$F:text='$t':x=(w-text_w)/2:y=$2:fontsize=$3:fontcolor=$4:shadowx=8:shadowy=8:shadowcolor=$5$en"; }
# txl: 左揃え text x y size color [enable]
txl() { local en=""; [ -n "$6" ] && en=":enable='$6'"; echo "drawtext=$F:text='$1':x=$2:y=$3:fontsize=$4:fontcolor=$5$en"; }
POP='min(1,(t-T0)*6)+0.12*sin(3.14159*min(1,(t-T0)*6))'
OUT=$(printf 'dilation,%.0s' 1 2 3 4 5 6 7 8 9 10)
sticker() { echo "format=rgba,scale=$1:-1,split[c_$4][o_$4];[o_$4]lutrgb=r=255:g=255:b=255,format=gbrap,${OUT}format=rgba[w_$4];[w_$4][c_$4]overlay=(W-w)/2:(H-h)/2,rotate=a=$2:ow=1100:oh=1100:c=none,scale=w='max(2,1100*(${POP//T0/$3}))':h=-1:eval=frame"; }
# bubble x y w h fill enable
bub() { echo "drawbox=x=$1:y=$2:w=$3:h=$4:color=black:t=fill:enable='$6',drawbox=x=$1+8:y=$2+8:w=$3-16:h=$4-16:color=$5:t=fill:enable='$6'"; }

# ---------- A: フック 0-2.6s 「222歩」 ----------
cat > a.fc <<FC
[0]$(tx "今日の歩数" 130 120 black white),
$(tx "222歩" 280 290 0xE5322D black),
drawbox=x=250:y=780:w=580:h=170:color=0xE5322D:t=14,
$(tx "運動不足" 810 110 0xE5322D white),
$(tx "(ベッド→冷蔵庫→ベッド)" 1010 62 black white "gte(t,0.8)"),
drawbox=x=0:y=1250:w=1080:h=420:color=black:t=fill:enable='gte(t,1.5)',
$(tx "それでも猫に会える" 1310 110 white black "gte(t,1.5)"),
$(tx "アプリがあります" 1470 110 0xFFD400 black "gte(t,1.5)")[out]
FC
$FF -f lavfi -t 2.6 -i color=c=white:s=1080x1920:r=30 -filter_complex_script a.fc -map "[out]" $ENC a.mp4

# ---------- B: チャット 3.6s ----------
cat > b.fc <<FC
[1]$(sticker 640 -0.05 0.9 n)[cat];
[0][cat]overlay=x=300-w/2:y=1330-h/2,
$(tx "チャット風にいくにゃ" 0 1 black black "0"),
$(bub 190 170 840 190 0x8DE055 "gte(t,0.1)"),
$(txl "今日222歩しか" 240 200 62 black "gte(t,0.1)"),
$(txl "歩いてないんだけど…" 240 275 62 black "gte(t,0.1)"),
$(bub 330 560 700 190 white "gte(t,1.0)"),
$(txl "それ、条件ぴったりにゃ" 370 640 56 black "gte(t,1.0)"),
$(bub 330 800 700 190 white "gte(t,1.9)"),
$(txl "にゃんぽモビー、参上" 370 880 56 black "gte(t,1.9)"),
drawbox=x=300:y=1500:w=520:h=130:color=0xFF8A00:t=fill:enable='gte(t,2.5)',
$(tx "条件：1日222歩" 1520 70 white black "gte(t,2.5)")[out]
FC
$FF -f lavfi -t 3.6 -i color=c=0xBFE3FF:s=1080x1920:r=30 -loop 1 -t 3.6 -i $A/cats/nyanpo.webp -filter_complex_script b.fc -map "[out]" $ENC b.mp4

# ---------- C: 歩数エスカレート 3.2s (1.0667 x3) ----------
cbeat() { # name cat color steps place catname
cat > c.fc <<FC
[1]$(sticker 720 $7 0 c)[cat];
[0][cat]overlay=x=(W-w)/2:y=1020-h/2,
$(tx "$4" 160 190 white black),
$(tx "$5" 440 100 black white),
drawbox=x=140:y=1560:w=800:h=140:color=black:t=fill,
$(tx "$6" 1585 80 white black)[out]
FC
$FF -f lavfi -t 1.0667 -i color=c=$3:s=1080x1920:r=30 -loop 1 -t 1.0667 -i $A/cats/$2.webp -filter_complex_script c.fc -map "[out]" $ENC $1.mp4
}
cbeat c1 lucky 0x00B3A4 "777歩" "コンビニ往復" "ラッキーモビー" -0.07
cbeat c2 zorome 0x3D3BFF "2,222歩" "ちょっと遠いスーパー" "ぞろめモビー" 0.07
cbeat c3 tekuteku 0xE5322D "10,000歩" "道に迷った" "てくてくモビー" -0.06

# ---------- D: 実アプリ画面 3s (1.5 x2) ----------
phone() { # name shot dur line1 line2 color angle
cat > d.fc <<FC
[1]scale=720:-1:flags=lanczos,pad=iw+36:ih+36:18:18:color=black,format=rgba,rotate=a=$7:ow=1100:oh=1400:c=none[ph];
[0][ph]overlay=x=(W-w)/2:y='if(lt(t,0.2),1920-(1920-470)*t/0.2,470)',
$(tx "$4" 90 90 white black),
$(tx "$5" 260 90 0xFFD400 black)[out]
FC
$FF -f lavfi -t $3 -i color=c=$6:s=1080x1920:r=30 -loop 1 -t $3 -i $ROOT/marketing/tiktok-15s/shots/$2.jpg -filter_complex_script d.fc -map "[out]" $ENC $1.mp4
}
phone d1 wait 1.5 "最初の出会いまで" "猫は布をかぶって待機" 0xFF4F9A 0.04
phone d2 coll 1.5 "図鑑は全部「？？？」" "全251匹、先は長い" 0x3D3BFF -0.04

# ---------- E: CTA 2.6s ----------
cat > e.fc <<FC
[1]scale=900:-1[logo];
[2]$(sticker 560 -0.1 0.05 e)[c1];
[3]$(sticker 560 0.1 0.15 f)[c2];
[0][logo]overlay=x=(W-w)/2:y=640[e1];
[e1][c1]overlay=x=270-w/2:y=1430-h/2[e2];[e2][c2]overlay=x=810-w/2:y=1430-h/2,
$(tx "歩かなくても" 130 110 black white),
$(tx "猫は来る。" 270 200 0xE5322D black),
$(tx "(222歩で)" 520 80 black white),
$(tx "無料で遊べるiOSアプリ" 1760 64 black white)[out]
FC
$FF -f lavfi -t 2.6 -i color=c=0xFFD400:s=1080x1920:r=30 -loop 1 -t 2.6 -i logo-nekomobby.png -loop 1 -t 2.6 -i $A/cats/nyanpo.webp -loop 1 -t 2.6 -i $A/cats/lucky.webp -filter_complex_script e.fc -map "[out]" $ENC e.mp4

printf "file '%s'\n" a.mp4 b.mp4 c1.mp4 c2.mp4 c3.mp4 d1.mp4 d2.mp4 e.mp4 > list.txt
$FF -f concat -safe 0 -i list.txt -c copy video_silent.mp4
node "$HERE/make-audio3.js" audio.wav
$FF -i video_silent.mp4 -i audio.wav -c:v copy -c:a aac -b:a 192k -shortest "$HERE/nyakkore-tiktok-15s-v3.mp4"
echo done
