#!/usr/bin/env bash
# 第2弾: 猫が空から降ってくる → 推し猫を1匹ずつドーン → App Store検索。build.sh を先に実行して work/ を作っておく
set -e
HERE=$(cd "$(dirname "$0")" && pwd); WORK=$HERE/work; cd "$WORK"
FF="ffmpeg -loglevel error -y"; ENC="-c:v libx264 -pix_fmt yuv420p -crf 17 -r 30 -preset medium"
T() { echo "drawtext=fontfile=pop.ttc:text='$1':x=$2:y=$3:fontsize=$4:fontcolor=$5:borderw=9:bordercolor=0x6B4A3A:shadowx=4:shadowy=5:shadowcolor=0x6B4A3A@0.35"; }

# ---- S1 (0-6s): 猫の雨(6列x4匹)。0秒目から画面いっぱい ----
cats=($(awk 'NR%11==4' all.txt | head -24)); inp="-loop 1 -framerate 30 -t 6 -i bg_pink.png"
for c in "${cats[@]}"; do inp="$inp -loop 1 -framerate 30 -t 6 -i $c"; done
fc="[0]rotate=a=t*0.1:c=none:ow=2400:oh=2400,crop=1080:1920,format=yuv420p[v0];"; prev=v0; n=1
for col in 0 1 2 3 4 5; do sp=$((300+col*45)); x=$((90+col*180))
  for j in 0 1 2 3; do
    fc="$fc[$n]format=rgba,scale=300:300[k$n];[$prev][k$n]overlay=x=$x-w/2+10*sin(t*3+$n):y='mod(t*$sp+$j*600+$col*137\,2400)-400'[v$n];"; prev=v$n; n=$((n+1)); done; done
fc="$fc[$prev]drawbox=x=0:y=700:w=1080:h=520:color=0x6B4A3A@0.45:t=fill,$(T '猫が' '(w-text_w)/2' 720 170 white),$(T '降ってきた' '(w-text_w)/2' 920 200 0xFFE600),format=yuv420p[o]"
echo "$fc" > r1.fc
$FF $inp -filter_complex_script r1.fc -map "[o]" -t 6 $ENC r1.mp4

# ---- S2 (6-12s): 推し猫を1秒ずつドーン ----
big=($(awk 'NR%40==7' all.txt | head -6)); : > rl.txt; k=0
for c in "${big[@]}"; do
  $FF -loop 1 -framerate 30 -t 1 -i bg_yel.png -loop 1 -framerate 30 -t 1 -i "$c" -filter_complex "
[0]rotate=a=t*0.15+$k:c=none:ow=2400:oh=2400,crop=1080:1920,format=yuv420p[bg];
[1]format=rgba,scale=w='880*(1+0.25*exp(-t*12)*cos(t*40))':h=-1:eval=frame[c];
[bg][c]overlay=x=(W-w)/2:y=(H-h)/2+80:shortest=1[v];
[v]$(T 'どの子が好き？' '(w-text_w)/2' 150 120 white),format=yuv420p[o]" -map "[o]" -t 1 $ENC r2_$k.mp4
  echo "file 'r2_$k.mp4'" >> rl.txt; k=$((k+1))
done
echo "file 'r1.mp4'" > rall.txt; echo "file 'r2all.mp4'" >> rall.txt
$FF -f concat -safe 0 -i rl.txt -c copy r2all.mp4
$FF -f concat -safe 0 -i rall.txt -c copy r12.mp4
printf "file 'r12.mp4'\nfile 's3.mp4'\n" > rfin.txt
$FF -f concat -safe 0 -i rfin.txt -c copy video2_silent.mp4
$FF -i video2_silent.mp4 -i bgm.wav -c:v copy -c:a aac -b:a 192k -t 15 "$HERE/nyakkore-cat-rain-15s-soft.mp4"
echo done
