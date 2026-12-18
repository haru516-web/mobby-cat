#!/usr/bin/env bash
# 第3弾(0.5秒切替): 1フレーム目から「どの子が好き？」。シンプルな単色背景で実在猫24匹を0.5秒ずつ → App Store検索。build.sh を先に実行して work/ を作っておく
set -e
HERE=$(cd "$(dirname "$0")" && pwd); WORK=$HERE/work; cd "$WORK"
FF="ffmpeg -loglevel error -y"; ENC="-c:v libx264 -pix_fmt yuv420p -crf 17 -r 30 -preset medium"
cols=(0xFFF1E0 0xFFE4EC 0xE3F4EA 0xE4EEFB 0xFFF6CC 0xF0E6FA)
big=($(awk 'NR%11==5' all.txt | head -24)); : > ql.txt; k=0
for c in "${big[@]}"; do
  bg=${cols[$((k%6))]}
  $FF -f lavfi -i "color=c=$bg:s=1080x1920:r=30:d=0.5" -loop 1 -framerate 30 -t 0.5 -i "$c" -filter_complex "
[1]format=rgba,scale=w='900*(1+0.2*exp(-t*14)*cos(t*45))':h=-1:eval=frame[c];
[0][c]overlay=x=(W-w)/2:y=(H-h)/2+60:shortest=1[v];
[v]drawtext=fontfile=pop.ttc:text='どの子が好き？':x=(w-text_w)/2:y=170:fontsize=130:fontcolor=0x6B4A3A,format=yuv420p[o]" -map "[o]" -t 0.5 $ENC q_$k.mp4
  echo "file 'q_$k.mp4'" >> ql.txt; k=$((k+1))
done
$FF -f concat -safe 0 -i ql.txt -c copy qall.mp4
printf "file 'qall.mp4'\nfile 's3.mp4'\n" > qfin.txt
$FF -f concat -safe 0 -i qfin.txt -c copy video3_silent.mp4
$FF -i video3_silent.mp4 -i bgm.wav -c:v copy -c:a aac -b:a 192k -t 15 "$HERE/nyakkore-which-cat-15s-fast.mp4"
echo done
