#!/usr/bin/env bash
# 第7弾: 1フレーム目から「肉球で画面ふさがれた」フック → 部屋 → 図鑑スクロール → 実写 → アイコン+CTA (15秒)
set -e
ROOT=/d/mobby-cat; HERE=$(cd "$(dirname "$0")" && pwd)
WORK=$HERE/work7; mkdir -p "$WORK"; cd "$WORK"
cp /c/Windows/Fonts/meiryob.ttc mb.ttc; cp $ROOT/app/assets/ui/brand/app-icon.png icon.png
RAW=$HERE/shots/home-cover-raw.mp4; COLL=$HERE/shots/collection-scroll.mp4; SRC="C:/Users/User/Downloads/bipedal-cat-repair.mp4"
FF="ffmpeg -loglevel error -y"; ENC="-c:v libx264 -pix_fmt yuv420p -r 30 -crf 18 -preset medium"; F="fontfile=mb.ttc"
tx() { echo "drawtext=$F:text='$1':x=(w-text_w)/2:y=$2:fontsize=$3:fontcolor=$4:borderw=${6:-14}:bordercolor=black:shadowx=8:shadowy=8:shadowcolor=black${5:+:enable='$5'}"; }
FILL='scale=1080:-2,crop=1080:1920'
FIT="split[a][b];[a]scale=-2:1920,setsar=1[fg];[b]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=40:8[bg];[bg][fg]overlay=(W-w)/2:0"
# S1 フック 1.95s: 肉球が画面いっぱい(=1フレーム目)から、すっと引いて部屋が現れる
$FF -ss 17.95 -t 1.65 -i $RAW -vf "reverse" -an r.mp4
$FF -i r.mp4 -vf "fps=30,tpad=start_duration=0.3:start_mode=clone,trim=duration=1.95,setpts=PTS-STARTPTS,$FILL,$(tx '猫に画面を' 380 170 white),$(tx 'ふさがれた' 590 175 0xFFD400 '' 16),format=yuv420p" $ENC s1.mp4
# S2 ホーム 3.5s
$FF -ss 24 -t 3.5 -i $RAW -filter_complex "$FIT,$(tx 'ほっこり猫部屋' 150 100 white),$(tx 'ずっと眺めていたい' 270 90 0xFFD400),format=yuv420p" $ENC s2.mp4
# S3 図鑑スクロール 2.7s (1.5倍速)
$FF -t 4.05 -i $COLL -filter_complex "[0]setpts=PTS/1.5,$FIT,$(tx '全251匹' 150 130 white),$(tx 'コンプできる？' 300 100 0xFFD400),format=yuv420p" -t 2.7 $ENC s3.mp4
# S4 実写 4.15s (元動画の音は後でミックス)
$FF -ss 2 -t 4.15 -i "$SRC" -vf "fps=30,scale=-2:1920,crop=1080:1920,$(tx '街で出会った猫が' 1280 80 white),$(tx 'スマホの中に' 1390 100 0xFFD400),format=yuv420p" $ENC s4.mp4
# S5 CTA 2.7s
$FF -ss 19.4 -i $RAW -frames:v 1 last.png
$FF -loop 1 -t 2.7 -i last.png -loop 1 -t 2.7 -i icon.png -filter_complex "[0]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=50:10,eq=brightness=-0.1:saturation=1.1[bg];[1]scale=460:-1,format=rgba[ic];[bg][ic]overlay=x=(W-w)/2:y='640+12*sin(t*6)',$(tx 'にゃっコレ' 420 120 0xFFD400),$(tx 'フォローして' 1220 110 white),$(tx 'リリースまで待つにゃ' 1380 90 0xFFD400),format=yuv420p[out]" -map "[out]" -r 30 $ENC s5.mp4
printf "file '%s'\n" s1.mp4 s2.mp4 s3.mp4 s4.mp4 s5.mp4 > list.txt
$FF -f concat -safe 0 -i list.txt -c copy video_silent.mp4
node "$HERE/make-audio7.js" bgm.wav
$FF -i video_silent.mp4 -i bgm.wav -ss 2 -t 4.15 -i "$SRC" -filter_complex "[2:a]adelay=8150|8150,apad=whole_dur=15[o];[1:a][o]amix=inputs=2:normalize=0,alimiter=limit=0.95[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -t 15 "$HERE/nyakkore-tiktok-hook-15s.mp4"
