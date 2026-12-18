#!/usr/bin/env bash
# 第9弾: 「猫アプリ入れた人の末路」日記形式のコント。実機録画のみ、黄色テロップ+赤い日数タグ
set -e
ROOT=/d/mobby-cat; HERE=$(cd "$(dirname "$0")" && pwd)
WORK=$HERE/work9; mkdir -p "$WORK"; cd "$WORK"
cp /c/Windows/Fonts/YuGothB.ttc f.ttc; cp $ROOT/app/assets/ui/brand/app-icon.png icon.png
U=$HERE/shots/home-ugc-record.mp4; C=$HERE/shots/home-cover-hi.mp4
FF="ffmpeg -loglevel error -y"
DL="delogo=x=15:y=1782:w=125:h=125"
seg() { # name src start dur [extra filters]
  $FF -ss $3 -t $4 -i $2 -vf "$DL,fps=30,scale=1080:1920${5:+,$5},setpts=PTS-STARTPTS" -an -c:v libx264 -pix_fmt yuv420p -crf 16 -r 30 $1.mp4; }
seg s0 $U 1.2 2.8 "scale=1458:2592,crop=1080:1920:300:300"
seg s1 $U 3.4 2.8
seg s2 $U 8.4 3.0
seg s3 $C 18.5 3.0
seg s4 $U 15.3 1.4
seg s5 $U 17.0 2.0
printf "file '%s'\n" s0.mp4 s1.mp4 s2.mp4 s3.mp4 s4.mp4 s5.mp4 > list.txt
$FF -f concat -safe 0 -i list.txt -c copy raw.mp4
B() { echo "drawtext=fontfile=f.ttc:text='$1':x=$2:y=$3:fontsize=$4:fontcolor=$5:box=1:boxcolor=$6:boxborderw=${7:-20}:enable='$8'"; }
Y=0xFFE600; R=0xE53935
$FF -i raw.mp4 -i icon.png -filter_complex "
[1]scale=250:-1,format=rgba,rotate=-0.12:c=none:ow=iw+30:oh=ih+30[ic];
[0][ic]overlay=x=(W-w)/2:y='if(lt(t,13.0),-400,if(lt(t,13.4),-400+(330+400)*(t-13)/0.4,330))'[v];
[v]$(B '猫アプリ入れた人の' '(w-text_w)/2' 250 92 black $Y 26 'lt(t,2.8)'),
$(B '末路' '(w-text_w)/2' 400 150 black $Y 26 'lt(t,2.8)'),
$(B '※個人の感想です' '(w-text_w)/2' 1250 40 white black@0.6 14 'lt(t,2.8)'),
$(B '1日目' 60 150 90 white $R 22 'between(t,2.8,5.6)'),
$(B '猫をなでる。かわいい。' '(w-text_w)/2' 290 66 black $Y 20 'between(t,2.8,5.6)'),
$(B '3日目' 60 150 90 white $R 22 'between(t,5.6,8.6)'),
$(B '図鑑を眺めて夜ふかし' '(w-text_w)/2' 290 66 black $Y 20 'between(t,5.6,8.6)'),
$(B '全251匹、まだ足りない' '(w-text_w)/2' 400 52 white black@0.65 16 'between(t,6.8,8.6)'),
$(B '7日目' 60 150 90 white $R 22 'between(t,8.6,11.6)'),
$(B '猫に画面をふさがれる' '(w-text_w)/2' 290 66 black $Y 20 'between(t,8.6,11.6)'),
$(B '→許す' '(w-text_w)/2' 1000 110 white black@0.7 24 'between(t,9.9,11.6)'),
$(B '30日目' 60 150 90 white $R 22 'between(t,11.6,13.0)'),
$(B 'もう猫のために生きてる' '(w-text_w)/2' 290 66 black $Y 20 'between(t,11.6,13.0)'),
drawbox=x=0:y=1360:w=iw:h=250:color=black@0.88:t=fill:enable='gte(t,13.0)',
$(B 'フォローして' '(w-text_w)/2' 1395 84 white black@0 0 'gte(t,13.0)'),
$(B 'リリースまで待つにゃ' '(w-text_w)/2' 1495 84 0xFFE066 black@0 0 'gte(t,13.0)'),
format=yuv420p[o]" -map "[o]" -r 30 -c:v libx264 -pix_fmt yuv420p -crf 17 video_silent.mp4
node "$HERE/make-audio9.js" bgm.wav
$FF -i video_silent.mp4 -i bgm.wav -c:v copy -c:a aac -b:a 192k -t 15 "$HERE/nyakkore-tiktok-matsuro-15s.mp4"
