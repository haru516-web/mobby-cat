#!/usr/bin/env bash
# にゃっコレ TikTok 15s: 1フレーム目から実在猫で埋め尽くす → ぽんぽん増殖 → App Storeで「にゃっコレ」検索
set -e
ROOT=/d/mobby-cat; HERE=$(cd "$(dirname "$0")" && pwd); A=$ROOT/app/assets
WORK=$HERE/work; mkdir -p "$WORK"; cd "$WORK"
cp /c/Windows/Fonts/HGRSMP.TTF pop.ttc; cp /c/Windows/Fonts/HGRSMP.TTF gothic.ttc; cp $A/ui/brand/app-icon.png icon.png
FF="ffmpeg -loglevel error -y"; ENC="-c:v libx264 -pix_fmt yuv420p -crf 17 -r 30 -preset medium"
T() { echo "drawtext=fontfile=pop.ttc:text='$1':x=$2:y=$3:fontsize=$4:fontcolor=$5:borderw=9:bordercolor=0x6B4A3A:shadowx=4:shadowy=5:shadowcolor=0x6B4A3A@0.35"; }
ls $A/cats/*.webp > all.txt

sun() { $FF -f lavfi -i "color=c=black:s=2400x2400,format=rgb24" -vf "geq=r='if(gt(sin(atan2(Y-1200,X-1200)*$8),0),$2,$5)':g='if(gt(sin(atan2(Y-1200,X-1200)*$8),0),$3,$6)':b='if(gt(sin(atan2(Y-1200,X-1200)*$8),0),$4,$7)'" -frames:v 1 $1.png; }
sun bg_pink 255 170 200 255 205 225 14
sun bg_yel 255 214 74 255 235 140 16

# ---- 猫の帯 7本(各12匹 x 280px = 3360px) ----
RW=3360
for i in 0 1 2 3 4 5 6; do
  inp=""; fs=""; st=""; k=0
  for c in $(awk -v r=$i 'NR%7==r' all.txt | head -12); do inp="$inp -i $c"; fs="$fs[$k]format=rgba,scale=280:280[c$k];"; st="$st[c$k]"; k=$((k+1)); done
  $FF $inp -filter_complex "${fs}${st}hstack=inputs=$k[o]" -map "[o]" -frames:v 1 row$i.png
done

# ---- S1 (0-6s): 1フレーム目から満員 ----
inp="-loop 1 -framerate 30 -t 6 -i bg_pink.png"; for i in 0 1 2 3 4 5 6; do inp="$inp -loop 1 -framerate 30 -t 6 -i row$i.png"; done
fc="[0]rotate=a=t*0.12:c=none:ow=2400:oh=2400,crop=1080:1920,format=yuv420p[v0];"; prev=v0
for i in 0 1 2 3 4 5 6; do y=$((20+i*270)); sp=$((260+i*20))
  if [ $((i%2)) -eq 0 ]; then e1="-mod(t*$sp\,$RW)"; e2="-mod(t*$sp\,$RW)+$RW"; else e1="mod(t*$sp\,$RW)-$RW"; e2="mod(t*$sp\,$RW)"; fi
  fc="$fc[$prev][$((i+1))]overlay=x='$e1':y=$y:shortest=1[a$i];[a$i][$((i+1))]overlay=x='$e2':y=$y:shortest=1[v$((i+1))];"; prev=v$((i+1)); done
fc="$fc[$prev]drawbox=x=0:y=640:w=1080:h=640:color=0x6B4A3A@0.45:t=fill,$(T '全部' '(w-text_w)/2' 660 200 white 18),$(T '集めたい' '(w-text_w)/2' 880 230 0xFFE600 20),$(T 'にゃこモビー' '(w-text_w)/2' 1150 90 white 12),format=yuv420p[o]"
echo "$fc" > s1.fc
$FF $inp -filter_complex_script s1.fc -map "[o]" -t 6 $ENC s1.mp4

# ---- S2 (6-12s): ポンポン増殖(5列x8段=40匹) ----
cats=($(awk 'NR%6==2' all.txt | head -40)); inp="-loop 1 -framerate 30 -t 6 -i bg_yel.png"
for c in "${cats[@]}"; do inp="$inp -loop 1 -framerate 30 -t 6 -i $c"; done
fc="[0]rotate=a=-t*0.14:c=none:ow=2400:oh=2400,crop=1080:1920,format=yuv420p[v0];"; prev=v0
for i in $(seq 0 39); do col=$((i%5)); row=$((i/5)); st=$(awk "BEGIN{print $i*0.12}"); x=$((110+col*215)); y=$((300+row*190))
  fc="$fc[$((i+1))]format=rgba,scale=w='max(2,250*min(1,(t-$st)*8)*(1+0.12*sin(3.14*min(1,(t-$st)*8))))':h=-1:eval=frame[k$i];[$prev][k$i]overlay=x=$x-w/2:y='$y-h/2+6*sin(t*6+$i)':enable='gte(t,$st)'[v$((i+1))];"; prev=v$((i+1)); done
fc="$fc[$prev]$(T '200匹以上' '(w-text_w)/2' 60 150 0xFF3B30 18),$(T 'いろんな子に出会える' '(w-text_w)/2' 1780 80 white 14),format=yuv420p[o]"
echo "$fc" > s2.fc
$FF $inp -filter_complex_script s2.fc -map "[o]" -t 6 $ENC s2.mp4

# ---- S3 (12-15s): App Store検索 ----
G="fontfile=gothic.ttc"
TY=""; i=0
for s in に にゃ にゃっ にゃっコ にゃっコレ; do
  i=$((i+1)); a=$(awk "BEGIN{print 0.3+($i-1)*0.3}"); b=$(awk "BEGIN{print 0.3+$i*0.3}")
  [ $i -eq 5 ] && en="gte(t,$a)" || en="between(t,$a,$b)"
  TY="$TY,drawtext=$G:text='$s':x=150:y=380:fontsize=60:fontcolor=black:enable='$en'"
done
cat > s3.fc <<FC
[0]drawbox=x=60:y=340:w=960:h=130:color=0xE3E3E8:t=fill,drawtext=$G:text='App Store':x=(w-text_w)/2:y=170:fontsize=80:fontcolor=0x007AFF$TY,drawbox=x=60:y=540:w=960:h=300:color=white:t=fill:enable='gte(t,1.8)',drawtext=$G:text='猫を集めて図鑑をつくろう':x=340:y=700:fontsize=36:fontcolor=0x666666:enable='gte(t,1.8)',drawtext=$G:text='にゃっコレ':x=340:y=620:fontsize=56:fontcolor=black:enable='gte(t,1.8)',drawtext=$G:text='入手':x=830:y=650:fontsize=44:fontcolor=white:box=1:boxcolor=0x007AFF:boxborderw=24:enable='gte(t,1.8)',drawtext=fontfile=pop.ttc:text='App Storeで':x=(w-text_w)/2:y=1050:fontsize=110:fontcolor=0x007AFF:enable='gte(t,1.8)',drawtext=fontfile=pop.ttc:text='「にゃっコレ」で検索':x=(w-text_w)/2:y=1200:fontsize=90:fontcolor=0xFF3B30:enable='gte(t,1.8)',format=yuv420p[bg];
[1]format=rgba,scale=200:200[ic];
[bg][ic]overlay=x=100:y=590:enable='gte(t,1.8)',format=yuv420p[o]
FC
$FF -f lavfi -i "color=c=0xF2F2F7:s=1080x1920:d=3,format=yuv420p" -loop 1 -framerate 30 -t 3 -i icon.png -filter_complex_script s3.fc -map "[o]" -t 3 $ENC s3.mp4

printf "file '%s'\n" s1.mp4 s2.mp4 s3.mp4 > list.txt
$FF -f concat -safe 0 -i list.txt -c copy video_silent.mp4
node "$HERE/make-audio.js" bgm.wav
$FF -i video_silent.mp4 -i bgm.wav -c:v copy -c:a aac -b:a 192k -t 15 "$HERE/nyakkore-sprite-wall-15s-soft.mp4"
echo done
