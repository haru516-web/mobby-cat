#!/usr/bin/env bash
# にゃっコレ TikTok 15秒 第4弾「251匹の猫」(アメコミ×シネマティック) 実在猫 + 実アプリ画面
set -e
ROOT=/d/mobby-cat
HERE=$(cd "$(dirname "$0")" && pwd)
WORK=${WORK:-$HERE/work4}
mkdir -p "$WORK"; cd "$WORK"
A=$ROOT/app/assets
cp "$A/ui/brand/logo-nekomobby.png" .
cp /c/Windows/Fonts/meiryob.ttc mb.ttc
FF="ffmpeg -loglevel error -y"
ENC="-c:v libx264 -pix_fmt yuv420p -r 30 -crf 17 -preset medium"
F="fontfile=mb.ttc"
# コミック文字: 太い黒フチ + 影   cx text y size color shadowcolor [enable]
cx() { local en=""; [ -n "$6" ] && en=":enable='$6'"; local t="${1//%/％}"
  echo "drawtext=$F:text='$t':x=(w-text_w)/2:y=$2:fontsize=$3:fontcolor=$4:borderw=14:bordercolor=black:shadowx=12:shadowy=12:shadowcolor=$5$en"; }
POP='min(1,(t-T0)*6)+0.12*sin(3.14159*min(1,(t-T0)*6))'

# ---- 素材生成: ハーフトーン / 爆発 / 擬音 ----
DOT="lt(hypot(mod(X+18,36)-18,mod(Y+18,36)-18),17*(0.15+0.85*Y/1920))"
$FF -f lavfi -i "color=c=black:s=1080x1920,format=rgb24" -vf "geq=r='if($DOT,255,255)':g='if($DOT,120,214)':b='0'" -frames:v 1 halftone_y.png
$FF -f lavfi -i "color=c=black:s=1080x1920,format=rgb24" -vf "geq=r='if($DOT,230,20)':g='if($DOT,40,24)':b='if($DOT,60,60)'" -frames:v 1 halftone_d.png
$FF -f lavfi -i "color=c=black:s=1080x1080,format=rgba" -vf "geq=r=255:g=255:b=255:a='if(lte(hypot(X-540,Y-540),540*(0.62+0.38*abs(2*mod(atan2(Y-540,X-540)*12/(2*PI)+12,1)-1))),255,0)'" -frames:v 1 burst.png
sfx() { # file text color size angle
  $FF -f lavfi -i "color=c=black@0:s=1000x420,format=rgba" -vf "drawtext=$F:text='$2':x=(w-text_w)/2:y=(h-text_h)/2:fontsize=$4:fontcolor=$3:borderw=18:bordercolor=black:shadowx=14:shadowy=14:shadowcolor=black,rotate=$5:ow=1000:oh=520:c=none" -frames:v 1 $1.png
}
sfx sfx1 "ドーン！" 0xFFD400 260 -0.14

# ---------- A: フック 2.4s ----------
$FF -loop 1 -t 2.4 -i halftone_y.png -loop 1 -t 2.4 -i burst.png -loop 1 -t 2.4 -i sfx1.png \
 -filter_complex "[1]format=rgba,split[b1][b2];[b1]colorchannelmixer=rr=0:gg=0:bb=0:aa=1,scale=w='1180*(min(1,t*8)+0.06*sin(3.14*min(1,t*8)))':h=-1:eval=frame[blk];[b2]colorchannelmixer=rr=1:gg=0.82:bb=0:aa=1,scale=w='1040*(min(1,t*8)+0.06*sin(3.14*min(1,t*8)))':h=-1:eval=frame[ylw];[0][blk]overlay=x=(W-w)/2:y=860-h/2[a1];[a1][ylw]overlay=x=(W-w)/2:y=860-h/2[a2];[2]format=rgba,scale=w='max(2,900*(${POP//T0/0.5}))':h=-1:eval=frame[sf];[a2][sf]overlay=x=(W-w)/2:y=1360-h/2:enable='gte(t,0.5)'[a3];[a3]$(cx "この世界には" 220 100 white black),$(cx "251" 600 420 0xFF3B30 black),$(cx "匹の猫がいる" 1090 120 0xFF3B30 white)[out]" \
 -map "[out]" $ENC a.mp4

# ---------- B: 猫の雪崩 4.0s ----------
cats=($(ls $A/cats/*.webp | awk 'NR%5==2' | head -48)); n=${#cats[@]}
inp="-f lavfi -t 4 -i color=c=0x0B2530:s=1080x1920:r=30 -loop 1 -t 4 -i halftone_d.png"; for c in "${cats[@]}"; do inp="$inp -loop 1 -t 4 -i $c"; done
fc="[1]format=rgba,colorchannelmixer=aa=0.35[ht];[0][ht]overlay[v0];"; prev=v0
for ((i=0;i<n;i++)); do
  row=$((i/6)); col=$((i%6)); st=$(awk "BEGIN{print $i*0.05}")
  x=$(( 100 + col*170 + (row%2)*85 )); fy=$(( 1700 - row*150 ))
  fc="$fc[$((i+2))]format=rgba,scale=300:-1[k$i];[$prev][k$i]overlay=x=$x-w/2:y='$fy-h/2-1900*pow(max(0,1-(t-$st)/0.28),2)':enable='gte(t,$st)'[v$((i+1))];"
  prev=v$((i+1))
done
fc="$fc[$prev]drawtext=$F:text='%{eif\:min(251\,round(t*100))\:d}匹':x=(w-text_w)/2:y=150:fontsize=240:fontcolor=0xFFD400:borderw=16:bordercolor=black:shadowx=12:shadowy=12:shadowcolor=0xFF3B30,$(cx "ぜんぶ違う猫。" 440 110 white 0xFF3B30 "gte(t,2.9)")[out]"
echo "$fc" > b.fc
$FF $inp -filter_complex_script b.fc -map "[out]" $ENC b.mp4

# ---------- C: ジャンル3連 3.0s ----------
cpan() { # name color label cat1..4
  local nm=$1 col=$2 lab=$3; shift 3
  local inp="-f lavfi -t 1 -i color=c=$col:s=1080x1920:r=30 -loop 1 -t 1 -i halftone_d.png"; for c in "$@"; do inp="$inp -loop 1 -t 1 -i $A/cats/$c.webp"; done
  local fc="[1]format=rgba,colorchannelmixer=aa=0.3[ht];[0][ht]overlay[v0];"; local prev=v0 i=0
  for c in "$@"; do
    local x=$(( 60 + (i%2)*510 )) y=$(( 300 + (i/2)*600 )) st=$(awk "BEGIN{print $i*0.07}")
    fc="$fc[$prev]drawbox=x=$x:y=$y:w=450:h=560:color=black:t=fill:enable='gte(t,$st)',drawbox=x=$x+14:y=$y+14:w=422:h=532:color=white@0.92:t=fill:enable='gte(t,$st)'[p$i];[$((i+2))]format=rgba,scale=w='max(2,400*(${POP//T0/$st}))':h=-1:eval=frame[k$i];[p$i][k$i]overlay=x=$x+225-w/2:y=$y+280-h/2:enable='gte(t,$st)'[v$((i+1))];"
    prev=v$((i+1)); i=$((i+1))
  done
  fc="$fc[$prev]$(cx "$lab" 130 130 0xFFD400 black)[out]"
  echo "$fc" > c.fc
  $FF $inp -filter_complex_script c.fc -map "[out]" $ENC $nm.mp4
}
cpan c1 0x1E6BFF "品種の猫" persian ragdoll maine-coon siamese-seal-point
cpan c2 0xFF3B30 "条件の猫" mangetsu santa uruu amayadori
cpan c3 0x00A88F "世界の猫" country-01 country-05 country-10 world-traveler

# ---------- D: 実アプリ画面 3.0s ----------
phone() { # name shot dur l1 l2 bgcol angle
cat > d.fc <<FC
[1]format=rgba,colorchannelmixer=aa=0.3[ht];[0][ht]overlay[v0];
[2]scale=700:-1:flags=lanczos,pad=iw+40:ih+40:20:20:color=black,format=rgba,rotate=$7:ow=1100:oh=1400:c=none[ph];
[v0][ph]overlay=x=(W-w)/2:y='if(lt(t,0.2),1920-(1920-500)*t/0.2,500)',
$(cx "$4" 130 90 white black),
$(cx "$5" 260 90 0xFFD400 black)[out]
FC
$FF -f lavfi -t $3 -i color=c=$6:s=1080x1920:r=30 -loop 1 -t $3 -i halftone_d.png -loop 1 -t $3 -i $ROOT/marketing/tiktok-15s/shots/$2.jpg -filter_complex_script d.fc -map "[out]" $ENC $1.mp4
}
phone d1 coll 1.6 "251匹ぶんの空席が" "あなたを待ってる" 0x241047 0.04
phone d2 home 1.4 "まずは1匹から" "はじめよう" 0x7A1D1D -0.04

# ---------- E: CTA 2.6s ----------
cat > e.fc <<FC
[2]format=rgba,colorchannelmixer=rr=1:gg=0.82:bb=0:aa=1,scale=1000:-1[bu];
[0][1]overlay[v0];
[v0][bu]overlay=x=(W-w)/2:y=830-h/2[e0];
[3]scale=900:-1[logo];
[e0][logo]overlay=x=(W-w)/2:y=700[e1];
[4]format=rgba,scale=w='max(2,330*(${POP//T0/0.1}))':h=-1:eval=frame[c1];
[5]format=rgba,scale=w='max(2,330*(${POP//T0/0.2}))':h=-1:eval=frame[c2];
[6]format=rgba,scale=w='max(2,330*(${POP//T0/0.3}))':h=-1:eval=frame[c3];
[e1][c1]overlay=x=60:y='1500-h'[e2];[e2][c2]overlay=x=375:y='1500-h'[e3];[e3][c3]overlay=x=690:y='1500-h',
$(cx "251匹、" 140 130 white black),
$(cx "あつめきれる？" 290 140 0xFFD400 0xFF3B30),
$(cx "無料で遊べるiOSアプリ" 1640 70 white black)[out]
FC
$FF -f lavfi -t 2.6 -i color=c=0x0B1230:s=1080x1920:r=30 -loop 1 -t 2.6 -i halftone_d.png -loop 1 -t 2.6 -i burst.png -loop 1 -t 2.6 -i logo-nekomobby.png \
 -loop 1 -t 2.6 -i $A/cats/ragdoll.webp -loop 1 -t 2.6 -i $A/cats/uruu.webp -loop 1 -t 2.6 -i $A/cats/santa.webp -filter_complex_script e.fc -map "[out]" $ENC e.mp4

printf "file '%s'\n" a.mp4 b.mp4 c1.mp4 c2.mp4 c3.mp4 d1.mp4 d2.mp4 e.mp4 > list.txt
$FF -f concat -safe 0 -i list.txt -c copy video_raw.mp4
# 映画風: 色調 + ビネット + フィルム粒子 + 上下のシネマスコープ帯
$FF -i video_raw.mp4 -vf "eq=contrast=1.1:saturation=1.12,vignette=PI/4.5,noise=alls=10:allf=t,drawbox=x=0:y=0:w=1080:h=96:color=black:t=fill,drawbox=x=0:y=1824:w=1080:h=96:color=black:t=fill,drawtext=$F:text='N Y A K K O R E   P I C T U R E S':x=(w-text_w)/2:y=34:fontsize=28:fontcolor=white@0.8,drawtext=$F:text='251 CATS. ONE COLLECTION.':x=(w-text_w)/2:y=1858:fontsize=28:fontcolor=white@0.8" -c:v libx264 -pix_fmt yuv420p -r 30 -crf 26 -preset slow -maxrate 9M -bufsize 12M video_silent.mp4
node "$HERE/make-audio4.js" audio.wav
$FF -i video_silent.mp4 -i audio.wav -c:v copy -c:a aac -b:a 192k -shortest "$HERE/nyakkore-tiktok-15s-v4.mp4"
echo done
