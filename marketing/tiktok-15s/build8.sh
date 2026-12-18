#!/usr/bin/env bash
# 第8弾: 実機の操作画面そのまま(UGC風)。TikTok標準キャプション風の黒帯テキスト、猫をタップして反応を見せる
set -e
ROOT=/d/mobby-cat; HERE=$(cd "$(dirname "$0")" && pwd)
WORK=$HERE/work8; mkdir -p "$WORK"; cd "$WORK"
cp /c/Windows/Fonts/BIZ-UDGothicB.ttc f.ttc; cp $ROOT/app/assets/ui/brand/app-icon.png icon.png
SRC=$HERE/shots/home-ugc-record.mp4
FF="ffmpeg -loglevel error -y"
cap() { # text y size [enable]
  echo "drawtext=fontfile=f.ttc:text='$1':x=(w-text_w)/2:y=$2:fontsize=$3:fontcolor=white:box=1:boxcolor=black@0.62:boxborderw=22${4:+:enable='$4'}"; }
ctext() { echo "drawtext=fontfile=f.ttc:text='$1':x=(w-text_w)/2:y=$2:fontsize=$3:fontcolor=$4:enable='gte(t,11.2)'"; }
$FF -i $SRC -i icon.png -filter_complex "
[0]delogo=x=15:y=1782:w=125:h=125,split=3[a0][b0][c0];
[a0]trim=1.25:6.25,setpts=PTS-STARTPTS[a];
[b0]trim=6.7:12.7,setpts=PTS-STARTPTS[b];
[c0]trim=15.1:19.1,setpts=PTS-STARTPTS[c];
[a][b][c]concat=n=3:v=1:a=0[v];
[1]scale=250:-1,format=rgba,rotate=-0.12:c=none:ow=iw+30:oh=ih+30[ic];
[v][ic]overlay=x=(W-w)/2:y='if(lt(t,11),-400,if(lt(t,11.4),-400+(310+400)*(t-11)/0.4,310))'[v2];
[v2]$(cap 'スマホの中で猫飼ってる' 250 62 'lt(t,5)'),$(cap 'なでると喋るの、ずるい' 350 62 'gte(t,1.6)*lt(t,5)'),$(cap '図鑑は全部で251匹' 250 62 'gte(t,5)*lt(t,11)'),$(cap 'もう集めるしかない' 350 62 'gte(t,6.9)*lt(t,11)'),drawbox=x=0:y=1360:w=iw:h=250:color=black@0.88:t=fill:enable='gte(t,11.2)',$(ctext 'フォローして' 1400 84 white),$(ctext 'リリースまで待つにゃ' 1500 84 0xFFE066),format=yuv420p[o]" -map "[o]" -r 30 -c:v libx264 -pix_fmt yuv420p -crf 17 video_silent.mp4
node "$HERE/make-audio8.js" bgm.wav
$FF -i video_silent.mp4 -i bgm.wav -c:v copy -c:a aac -b:a 192k -t 15 "$HERE/nyakkore-tiktok-ugc-15s.mp4"
