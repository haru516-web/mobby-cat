#!/usr/bin/env bash
# 第6弾: ホーム画面録画 → 肉球で画面が埋まる → アイコン + 「フォローしてリリースまで待つにゃ」 15秒
set -e
ROOT=/d/mobby-cat; HERE=$(cd "$(dirname "$0")" && pwd)
WORK=$HERE/work6; mkdir -p "$WORK"; cd "$WORK"
cp /c/Windows/Fonts/meiryob.ttc mb.ttc; cp $ROOT/app/assets/ui/brand/app-icon.png icon.png
RAW=$HERE/shots/home-cover-raw.mp4   # 36秒録画。肉球が画面を埋めるのは 19.1s 付近
FF="ffmpeg -loglevel error -y"; ENC="-c:v libx264 -pix_fmt yuv420p -r 30 -crf 18 -preset medium"; F="fontfile=mb.ttc"
cx() { echo "drawtext=$F:text='$1':x=(w-text_w)/2:y=$2:fontsize=$3:fontcolor=$4:borderw=12:bordercolor=black:shadowx=8:shadowy=8:shadowcolor=black"; }
fit() { echo "[0]fps=30,split[a][b];[a]scale=-2:1920,setsar=1[fg];[b]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=40:8[bg];[bg][fg]overlay=(W-w)/2:0"; }
$FF -ss 8.2 -t 11.3 -i $RAW -filter_complex "$(fit),format=yuv420p" $ENC a.mp4
$FF -ss 19.4 -i $RAW -frames:v 1 last.png
$FF -loop 1 -t 3.7 -i last.png -loop 1 -t 3.7 -i icon.png -filter_complex "[0]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=50:10,eq=brightness=-0.1:saturation=1.1[bg];[1]scale=460:-1,format=rgba[ic];[bg][ic]overlay=x=(W-w)/2:y='640+12*sin(t*6)',$(cx "にゃっコレ" 420 120 0xFFD400),$(cx "フォローして" 1220 110 white),$(cx "リリースまで待つにゃ" 1380 90 0xFFD400),fade=t=in:st=0:d=0.3,format=yuv420p[out]" -map "[out]" -r 30 $ENC d.mp4
printf "file '%s'\n" a.mp4 d.mp4 > list.txt
$FF -f concat -safe 0 -i list.txt -c copy video_silent.mp4
node "$HERE/make-audio6.js" bgm.wav
$FF -i video_silent.mp4 -i bgm.wav -c:v copy -c:a aac -b:a 192k -t 15 "$HERE/nyakkore-home-paw-cta-15s.mp4"
