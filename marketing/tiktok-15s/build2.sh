#!/usr/bin/env bash
# にゃっコレ TikTok 15秒縦動画 第2弾「4年に1度しか会えない猫」(ベタ塗り＋ステッカー猫の大胆デザイン)
set -e
ROOT=/d/mobby-cat
HERE=$(cd "$(dirname "$0")" && pwd)
WORK=${WORK:-$HERE/work2}
mkdir -p "$WORK"; cd "$WORK"
A=$ROOT/app/assets
cp "$A/ui/bg/app-cream.png" "$A/ui/brand/logo-nekomobby.png" .
cp /c/Windows/Fonts/meiryob.ttc mb.ttc
ffmpeg -loglevel error -y -i "$ROOT/docs/ui-reference/03-deai.webp" 03-deai.png
FF="ffmpeg -loglevel error -y"
ENC="-c:v libx264 -pix_fmt yuv420p -r 30 -crf 17 -preset medium"
F="fontfile=mb.ttc"
# tx "text" y size color [enable] : 中央寄せ大文字。黒い立体影
tx() { local en=""; [ -n "$6" ] && en=":enable='$6'"; local t="${1//%/％}"
  echo "drawtext=$F:text='$t':x=(w-text_w)/2:y=$2:fontsize=$3:fontcolor=$4:shadowx=10:shadowy=10:shadowcolor=$5$en"; }
POP='min(1,(t-T0)*6)+0.12*sin(3.14159*min(1,(t-T0)*6))'
OUT=$(printf 'dilation,%.0s' 1 2 3 4 5 6 7 8 9 10)
# sticker: 白フチ付きの猫 [in]->[out]  size angle t0
sticker() { echo "format=rgba,scale=$1:-1,split[c_$4][o_$4];[o_$4]lutrgb=r=255:g=255:b=255,format=gbrap,${OUT}format=rgba[w_$4];[w_$4][c_$4]overlay=(W-w)/2:(H-h)/2,rotate=a=$2:ow=1100:oh=1100:c=none,scale=w='max(2,1100*(${POP//T0/$3}))':h=-1:eval=frame"; }

# ---------- A: フック 3s (0-2 黒地 / 2-3 黄地) ----------
cat > a.fc <<FC
[0]drawbox=x=0:y=0:w=1080:h=1920:color=0xFFD400:t=fill:enable='gte(t,2.0)'[bg];
[1]colorchannelmixer=rr=0:rg=0:rb=0:gr=0:gg=0:gb=0:br=0:bb=0:bg=0,$(sticker 760 0 -1 s)[sil];
[2]$(sticker 800 -0.1 2.0 k)[cat];
[bg][sil]overlay=x='(W-w)/2+10*sin(t*55)':y=1000-h/2:enable='lt(t,2.0)'[a1];
[a1][cat]overlay=x=(W-w)/2:y=1000-h/2:enable='gte(t,2.0)'[a2];
[a2]drawbox=x=300:y=1500:w=480:h=210:color=0xFF2D55:t=fill:enable='lt(t,2.0)',
$(tx "4年に1度" 110 220 0xFFD400 black "lt(t,2.0)"),
$(tx "しか会えない猫" 380 120 white black "lt(t,2.0)"),
drawtext=$F:text='2/29':x=(w-text_w)/2:y=1520:fontsize=170:fontcolor=white:enable='lt(t,2.0)',
$(tx "4年に1度" 110 220 black white "gte(t,2.0)"),
$(tx "うるう日の猫" 380 130 0xFF2D55 white "gte(t,2.0)"),
drawbox=x=0:y=0:w=1080:h=1920:color=white@0.9:t=fill:enable='between(t,2.0,2.1)'[out]
FC
$FF -f lavfi -t 3 -i color=c=black:s=1080x1920:r=30 -loop 1 -t 3 -i $A/cats/uruu.webp -loop 1 -t 3 -i $A/cats/uruu.webp \
 -filter_complex_script a.fc -map "[out]" $ENC a.mp4

# ---------- B: 日付カット 6s (1.2s x5) ----------
bcut() { # name cat color date line angle
cat > b.fc <<FC
[1]$(sticker 800 $6 0 b)[cat];
[0][cat]overlay=x=(W-w)/2:y=1010-h/2,
$(tx "$4" 100 290 white black),
$(tx "$5" 1540 110 black white)[out]
FC
$FF -f lavfi -t 1.2 -i color=c=$3:s=1080x1920:r=30 -loop 1 -t 1.2 -i $A/cats/$2.webp -filter_complex_script b.fc -map "[out]" $ENC $1.mp4
}
bcut b1 tanabata 0x3D3BFF "7/7" "七夕の夜だけ" -0.08
bcut b2 santa 0xE5322D "12/25" "クリスマスだけ" 0.08
bcut b3 toshikoshi 0x00B3A4 "12/31" "大みそかだけ" -0.06
bcut b4 hatsuhinode 0xFF4F9A "1/1" "元日だけ" 0.07
bcut b5 nyannyan 0xFF8A00 "2/22" "猫の日だけ" -0.07

# ---------- C: 出会い画面 2.5s ----------
cat > c.fc <<FC
[1]crop=863:960:0:140,scale=860:-1,pad=iw+30:ih+30:15:15:color=black,format=rgba,rotate=a='-0.07':ow=1100:oh=1100:c=none[ph];
[0][ph]overlay=x=(W-w)/2:y='if(lt(t,0.2),1920-(1920-560)*t/0.2,560)',
$(tx "毎晩20時" 70 200 black white),
$(tx "今日の猫が届く" 300 110 black white),
$(tx "1匹は無料でお迎え" 1775 90 white black)[out]
FC
$FF -f lavfi -t 2.5 -i color=c=0xC6FF3D:s=1080x1920:r=30 -loop 1 -t 2.5 -i 03-deai.png -filter_complex_script c.fc -map "[out]" $ENC c.mp4

# ---------- D: 270匹 1.5s ----------
cats=($(ls $A/cats/*.webp | awk 'NR%23==3' | head -12)); n=${#cats[@]}
inp="-f lavfi -t 1.5 -i color=c=black:s=1080x1920:r=30"; for c in "${cats[@]}"; do inp="$inp -loop 1 -t 1.5 -i $c"; done
fc="[0]null[v0];"; prev=v0
for ((i=0;i<n;i++)); do
  col=$((i%3)); row=$((i/3)); x=$((95+col*300)); y=$((1000+row*0)); y=$((720+row*290)); st=$(awk "BEGIN{print $i*0.06}")
  fc="$fc[$((i+1))]format=rgba,scale=w='max(2,270*(${POP//T0/$st}))':h=-1:eval=frame[k$i];[$prev][k$i]overlay=x=$x+(270-w)/2:y=$y+(270-h)/2:enable='gte(t,$st)'[v$((i+1))];"
  prev=v$((i+1))
done
fc="$fc[$prev]drawtext=$F:text='%{eif\:min(270\,round(t*400))\:d}':x=(w-text_w)/2:y=170:fontsize=330:fontcolor=0xFFD400:shadowx=10:shadowy=10:shadowcolor=0xFF2D55,$(tx "匹の猫が待ってる" 540 100 white 0xFF2D55)[out]"
echo "$fc" > d.fc
$FF $inp -filter_complex_script d.fc -map "[out]" $ENC d.mp4

# ---------- E: CTA 2s ----------
cat > e.fc <<FC
[1]scale=900:-1[logo];
[2]$(sticker 600 -0.1 0.05 e)[c1];
[3]$(sticker 600 0.1 0.15 f)[c2];
[0][logo]overlay=x=(W-w)/2:y=620[e1];
[e1][c1]overlay=x=270-w/2:y=1420-h/2[e2];[e2][c2]overlay=x=810-w/2:y=1420-h/2,
$(tx "次に会える猫は" 150 100 black white),
$(tx "どの子？" 290 220 0xFF2D55 black),
$(tx "無料で遊べるiOSアプリ" 1720 64 black white)[out]
FC
$FF -f lavfi -t 2 -i color=c=0xFFD400:s=1080x1920:r=30 -loop 1 -t 2 -i logo-nekomobby.png -loop 1 -t 2 -i $A/cats/uruu.webp -loop 1 -t 2 -i $A/cats/santa.webp -filter_complex_script e.fc -map "[out]" $ENC e.mp4

printf "file '%s'\n" a.mp4 b1.mp4 b2.mp4 b3.mp4 b4.mp4 b5.mp4 c.mp4 d.mp4 e.mp4 > list.txt
$FF -f concat -safe 0 -i list.txt -c copy video_silent.mp4
node "$HERE/make-audio2.js" audio.wav
$FF -i video_silent.mp4 -i audio.wav -c:v copy -c:a aac -b:a 192k -shortest "$HERE/nyakkore-tiktok-15s-v2.mp4"
echo done
