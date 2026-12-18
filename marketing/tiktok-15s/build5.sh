#!/usr/bin/env bash
# にゃっコレ TikTok 15秒 第5弾: 元動画(二足歩行猫)→ホーム→コレクション→アイコン+「フォローしてリリースまで待つにゃ」
set -e
ROOT=/d/mobby-cat; HERE=$(cd "$(dirname "$0")" && pwd)
WORK=$HERE/work5; mkdir -p "$WORK"; cd "$WORK"
SRC="C:/Users/User/Downloads/bipedal-cat-repair.mp4"
cp /c/Windows/Fonts/meiryob.ttc mb.ttc
cp $HERE/shots/ss-home.png home.png; cp $HERE/shots/ss-coll.png coll.png; cp $ROOT/app/assets/ui/brand/app-icon.png icon.png
FF="ffmpeg -loglevel error -y"; ENC="-c:v libx264 -pix_fmt yuv420p -r 30 -crf 18 -preset medium"; F="fontfile=mb.ttc"
cx() { echo "drawtext=$F:text='$1':x=(w-text_w)/2:y=$2:fontsize=$3:fontcolor=$4:borderw=12:bordercolor=black:shadowx=8:shadowy=8:shadowcolor=black"; }
# A: 元動画 7.5s (音そのまま)
$FF -t 7.5 -i "$SRC" -vf "scale=-2:1920,crop=1080:1920,fps=30" $ENC a.mp4
# B/C: スクショ (ぼかし背景 + 中央にスマホ画面)
shot() { # name img dur line1 line2
$FF -loop 1 -t $3 -i $2 -filter_complex "[0]split[a][b];[a]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=30:5,eq=brightness=-0.15[bg];[b]scale=720:-1:flags=lanczos,pad=iw+30:ih+30:15:15:color=white[ph];[bg][ph]overlay=x=(W-w)/2:y='if(lt(t,0.25),1920-(1920-420)*t/0.25,420)',$(cx "$4" 130 84 white),$(cx "$5" 250 96 0xFFD400)[out]" -map "[out]" -t $3 -r 30 $ENC $1.mp4
}
shot b home.png 2.4 "ホームで猫がのんびり" "ごろごろ癒される"
shot c coll.png 2.4 "全部で251匹" "図鑑をコンプしよう"
# D: アイコン + CTA 2.7s
$FF -f lavfi -t 2.7 -i "color=c=0x2A1608:s=1080x1920:r=30" -loop 1 -t 2.7 -i icon.png -filter_complex "[1]scale=460:-1,format=rgba[ic];[0][ic]overlay=x=(W-w)/2:y='640+12*sin(t*6)',$(cx "にゃっコレ" 420 120 0xFFD400),$(cx "フォローして" 1220 110 white),$(cx "リリースまで待つにゃ" 1380 90 0xFFD400)[out]" -map "[out]" $ENC d.mp4
printf "file '%s'\n" a.mp4 b.mp4 c.mp4 d.mp4 > list.txt
$FF -f concat -safe 0 -i list.txt -c copy video_silent.mp4
node "$HERE/make-audio5.js" bgm.wav
$FF -i video_silent.mp4 -i "$SRC" -i bgm.wav -filter_complex "[1:a]atrim=0:7.5,apad=whole_dur=15[o];[2:a][o]amix=inputs=2:normalize=0,alimiter=limit=0.95[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -t 15 "$HERE/nyakkore-tiktok-15s-v5.mp4"
echo done
