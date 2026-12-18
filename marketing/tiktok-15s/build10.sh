#!/usr/bin/env bash
# 第10弾 完全自作: 「猫に『ダメ！』って言うと」4パターン。実在猫(ブリティッシュショートヘア)の動作シート + ネタ構成。画面録画なし
set -e
ROOT=/d/mobby-cat; HERE=$(cd "$(dirname "$0")" && pwd); A=$ROOT/app/assets
WORK=$HERE/work10; mkdir -p "$WORK"; cd "$WORK"
cp /c/Windows/Fonts/HGRPP1.TTC pop.ttc; cp /c/Windows/Fonts/HGRGE.TTC gothic.ttc; cp $A/ui/brand/app-icon.png icon.png
for k in angry sleep fall peekaboo; do cp $A/cat-act/british-shorthair-$k.webp sh_$k.webp; done
FF="ffmpeg -loglevel error -y"; ENC="-c:v libx264 -pix_fmt yuv420p -crf 17 -r 30 -preset medium"

# ---- 背景: 回る集中線 ----
sun() { # name R1 G1 B1 R2 G2 B2 rays
  $FF -f lavfi -i "color=c=black:s=2400x2400,format=rgb24" -vf "geq=r='if(gt(sin(atan2(Y-1200,X-1200)*$8),0),$2,$5)':g='if(gt(sin(atan2(Y-1200,X-1200)*$8),0),$3,$6)':b='if(gt(sin(atan2(Y-1200,X-1200)*$8),0),$4,$7)'" -frames:v 1 $1.png
}
sun bg_red 255 90 54 255 150 60 14
sun bg_blue 160 215 255 205 235 255 10
sun bg_pink 255 170 200 255 205 225 12
sun bg_yel 255 214 74 255 235 140 16
sun bg_dark 70 30 12 100 48 20 12
sun bg_mint 120 214 170 170 235 205 10

# ---- 吹き出し(黒フチ・しっぽ付き) ----
bubble() { # name w h text size
  local w=$2 h=$3 H=$(( $3 + 56 ))
  local ro="lte(hypot(max(abs(X-$w/2)-($w/2-34),0),max(abs(Y-$h/2)-($h/2-34),0)),34)"
  local ri="lte(hypot(max(abs(X-$w/2)-($w/2-42),0),max(abs(Y-$h/2)-($h/2-42),0)),34)"
  local to="gt(Y,$h-8)*lt(Y,$H)*lt(abs(X-$w*0.3),($H-Y)*0.6)"
  local ti="gt(Y,$h-12)*lt(Y,$H-9)*lt(abs(X-$w*0.3),($H-9-Y)*0.6)"
  $FF -f lavfi -i "color=c=white:s=${w}x${H},format=rgba" -vf "geq=r='if(gt($ri+$ti,0),255,20)':g='if(gt($ri+$ti,0),255,20)':b='if(gt($ri+$ti,0),255,20)':a='if(gt($ro+$to,0),255,0)',drawtext=fontfile=gothic.ttc:text='$4':fontsize=$5:fontcolor=black:x=(w-text_w)/2:y=($h-text_h)/2" -frames:v 1 $1.png
}
bubble b0 330 200 'は？' 120
bubble b1 520 190 'ぐー…' 100
bubble b2 660 190 'シャーッ！' 100
bubble b3 700 190 '…ゆるして？' 92
bubble b4 780 190 'いないいない…' 92

# ---- ギャグ字幕 ----
T() { echo "drawtext=fontfile=pop.ttc:text='$1':x=$2:y=$3:fontsize=$4:fontcolor=$5:borderw=${6:-14}:bordercolor=black:shadowx=7:shadowy=7:shadowcolor=black@0.6${7:+:enable='$7'}"; }

# ---- 1シーン ----
scene() { # out bg sheet dur catw caty bub bx by shake headerfilters
  local amp=0.5 bt=0.3; [ "$1" = s0 ] && { amp=0; bt=0; }
  local out=$1 bg=$2 sh=$3 dur=$4 catw=$5 caty=$6 bub=$7 bx=$8 by=$9 shake=${10} hdr=${11}
  $FF -loop 1 -framerate 30 -t $dur -i $bg.png -loop 1 -framerate 30 -t $dur -i sh_$sh.webp -loop 1 -framerate 30 -t $dur -i $bub.png -filter_complex "
[0]rotate=a=t*0.14:c=none:ow=2400:oh=2400,crop=1080:1920,format=yuv420p[bg];
[1]format=rgba,crop=256:256:x='mod(mod(floor(t*8),8),4)*256':y='floor(mod(floor(t*8),8)/4)*256',scale=w='$catw*(1-$amp*exp(-t*14)*cos(t*40))':h=-1:eval=frame:flags=lanczos[cat];
[2]format=rgba,scale=w='iw*min(1,max(0.02,(t-$bt)*6+eq($bt,0)))':h=-1:eval=frame[bub];
[bg][cat]overlay=x='(W-w)/2+$shake*sin(t*55)':y='$caty-h/2+10*sin(t*9)':shortest=1[v1];
[v1][bub]overlay=x=$bx:y=$by:enable='gte(t,$bt)'[v2];
[v2]${hdr},format=yuv420p[o]" -map "[o]" -t $dur $ENC $out.mp4
}
N1="$(T '飼い主「ダメ！」' '(w-text_w)/2' 1420 84 white 12)"
scene s0 bg_red angry 2.2 940 1040 b0 660 700 6 "$(T '猫に' '(w-text_w)/2' 90 150 white 16),$(T '「ダメ！」' '(w-text_w)/2' 250 250 0xFFE600 20),$(T 'って言ったら…' '(w-text_w)/2' 540 110 white 14)"
scene s1 bg_blue sleep 2.2 1000 1050 b1 560 800 0 "$(T '①' 60 130 150 0xFF3B30 16),$(T '聞こえないふり' 230 150 110 white 14),$(T '※耳だけ動いてる' '(w-text_w)/2' 1250 64 0xFFE600 12 'gte(t,1.1)'),$N1"
scene s2 bg_red angry 2.2 940 900 b2 360 330 7 "$(T '②' 60 130 150 0xFFE600 16),$(T '逆ギレ' 230 150 110 white 14),$N1"
scene s3 bg_pink fall 2.2 940 900 b3 330 330 0 "$(T '③' 60 130 150 0xFF3B30 16),$(T 'かわいさで押し切る' 230 160 90 white 14),$(T '※効果は抜群' '(w-text_w)/2' 1330 64 0xFF3B30 12 'gte(t,1.1)'),$N1"
scene s4 bg_yel peekaboo 2.2 940 900 b4 260 330 0 "$(T '④' 60 130 150 0xFF3B30 16),$(T 'なかったことにする' 230 160 90 white 14),$(T '※全身見えてる' '(w-text_w)/2' 1330 64 0xFF3B30 12 'gte(t,1.1)'),$N1"

# ---- S5 全部かわいい: 実在の猫15匹がポンポン出る ----
cats=($(ls $A/cats/*.webp | awk 'NR%18==3' | head -15)); inp="-loop 1 -framerate 30 -t 1.5 -i bg_mint.png"
for c in "${cats[@]}"; do inp="$inp -loop 1 -framerate 30 -t 1.5 -i $c"; done
fc="[0]rotate=a=t*0.2:c=none:ow=2400:oh=2400,crop=1080:1920,format=yuv420p[v0];"; prev=v0
for i in $(seq 0 14); do col=$((i%3)); row=$((i/3)); st=$(awk "BEGIN{print $i*0.06}"); x=$((200+col*340)); y=$((620+row*250))
  fc="$fc[$((i+1))]format=rgba,scale=w='max(2,380*min(1,(t-$st)*7)*(1+0.1*sin(3.14*min(1,(t-$st)*7))))':h=-1:eval=frame[k$i];[$prev][k$i]overlay=x=$x-w/2:y=$y-h/2:enable='gte(t,$st)'[v$((i+1))];"; prev=v$((i+1)); done
fc="$fc[$prev]$(T '全部かわいいから' '(w-text_w)/2' 120 110 white 14),$(T '許す' '(w-text_w)/2' 270 200 0xFFE600 18),format=yuv420p[o]"
echo "$fc" > s5.fc
$FF $inp -filter_complex_script s5.fc -map "[o]" -t 1.5 $ENC s5.mp4

# ---- S6 CTA ----
$FF -loop 1 -framerate 30 -t 2.5 -i bg_dark.png -loop 1 -framerate 30 -t 2.5 -i icon.png -filter_complex "
[0]rotate=a=t*0.14:c=none:ow=2400:oh=2400,crop=1080:1920,format=yuv420p[bg];
[1]format=rgba,scale=w='420*min(1,max(0.02,t*6))*(1+0.08*sin(3.14*min(1,t*6)))':h=-1:eval=frame[ic];
[bg][ic]overlay=x=(W-w)/2:y=560-h/2[v];
[v]$(T 'にゃっコレ' '(w-text_w)/2' 190 140 0xFFE600 16),$(T '251匹ぶんの言い訳が待ってる' '(w-text_w)/2' 900 62 white 10),$(T 'フォローして' '(w-text_w)/2' 1060 130 white 14),$(T 'リリースまで待つにゃ' '(w-text_w)/2' 1230 100 0xFFE600 14),format=yuv420p[o]" -map "[o]" -t 2.5 $ENC s6.mp4

printf "file '%s'\n" s0.mp4 s1.mp4 s2.mp4 s3.mp4 s4.mp4 s5.mp4 s6.mp4 > list.txt
$FF -f concat -safe 0 -i list.txt -c copy video_silent.mp4
node "$HERE/make-audio10.js" bgm.wav
$FF -i video_silent.mp4 -i bgm.wav -c:v copy -c:a aac -b:a 192k -t 15 "$HERE/nyakkore-tiktok-dame-15s.mp4"
