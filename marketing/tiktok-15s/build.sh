#!/usr/bin/env bash
# にゃっコレ TikTok 15秒縦動画 (1080x1920 / 30fps) をffmpegだけで生成する
set -e
ROOT=/d/mobby-cat
HERE=$(cd "$(dirname "$0")" && pwd)
WORK=${WORK:-$HERE/work}
mkdir -p "$WORK"; cd "$WORK"
A=$ROOT/app/assets
cp "$A/ui/bg/room-home-full.png" room-home.png
cp "$A/ui/bg/room-deai-full.png" room-deai.png
cp "$A/ui/bg/app-cream.png" "$A/ui/brand/logo-nekomobby.png" .
cp /c/Windows/Fonts/meiryob.ttc mb.ttc
ffmpeg -loglevel error -y -i "$ROOT/docs/ui-reference/03-deai.webp" 03-deai.png
FF="ffmpeg -loglevel error -y"
ENC="-c:v libx264 -pix_fmt yuv420p -r 30 -crf 17 -preset medium"
BROWN=0x4A2C1A
dt() { local en="" tx="${1//%/％}"; [ -n "$5" ] && en=":enable='$5'"
  echo "drawtext=fontfile=mb.ttc:text='$tx':x=(w-text_w)/2:y=$2:fontsize=$3:fontcolor=$4:borderw=10:bordercolor=$BROWN$en"; }
BG="scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=14:2,eq=brightness=-0.22:saturation=1.1"
POP='min(1,(t-T0)*5)+0.1*sin(3.14159*min(1,(t-T0)*5))'

# ---------- A: フック 0-3s ----------
# 1フレーム目から「赤い1%」+「?」のシルエットで止める。1.9sでフラッシュして猫が出る
cat > a.fc <<FC
[0]$BG[bg];
[1]format=rgba,scale=w='max(2,700*(${POP//T0/1.9}))':h=-1:eval=frame[cat];
[2]format=rgba,colorchannelmixer=rr=0:rg=0:rb=0:gr=0:gg=0:gb=0:br=0:bg=0:bb=0,scale=700:-1[sil];
[bg][sil]overlay=x='(W-w)/2+8*sin(t*60)*lt(t,1.9)':y=740:enable='lt(t,1.9)'[a1];
[a1][cat]overlay=x=(W-w)/2:y='1440-h':enable='gte(t,1.9)'[a2];
[a2]drawbox=x=310:y=470:w=460:h=200:color=white:t=12,drawbox=x=770:y=530:w=26:h=80:color=white:t=fill,
drawbox=x=322:y=482:w=46:h=176:color=0xFF3B30:t=fill,
drawbox=x=310:y=470:w=460:h=200:color=0xFF3B30@0.45:t=fill:enable='lt(mod(t,0.4),0.2)',
drawtext=fontfile=mb.ttc:text='1％':x=370+(400-text_w)/2:y=500:fontsize=120:fontcolor=white:borderw=8:bordercolor=$BROWN,
$(dt "充電1%の日だけ" 120 100 white),
$(dt "会える猫がいる" 250 100 0xFFD54A),
$(dt "?" 1010 260 white "lt(t,1.9)"),
$(dt "この子に出会える" 1470 72 white "gte(t,2.2)"),
drawbox=x=0:y=0:w=1080:h=1920:color=white@0.85:t=fill:enable='between(t,1.9,2.03)'[out]
FC
$FF -loop 1 -t 3 -i room-home.png -loop 1 -t 3 -i $A/cats/juuden.webp -loop 1 -t 3 -i $A/cats/juuden.webp \
 -filter_complex_script a.fc -map "[out]" $ENC a.mp4

# ---------- B: 条件で変わる 3.5s (3本) ----------
bclip() {
cat > b.fc <<FC
[0]$BG[bg];
[1]format=rgba,scale=w='max(2,700*(${POP//T0/0}))':h=-1:eval=frame[cat];
[bg][cat]overlay=x=(W-w)/2:y='1440-h',
$(dt "条件で出会う猫が" 120 80 white),
$(dt "毎日かわる" 235 110 0xFFD54A),
drawbox=x=170:y=470:w=740:h=150:color=0xF28C28:t=fill,drawbox=x=170:y=470:w=740:h=150:color=white:t=8,
$(dt "$3" 495 96 white)[out]
FC
$FF -loop 1 -t 1.1667 -i $4 -loop 1 -t 1.1667 -i $A/cats/$2.webp -filter_complex_script b.fc -map "[out]" $ENC $1.mp4
}
bclip b1 bengal "10,000歩" room-deai.png
bclip b2 mangetsu "満月の夜" room-home.png
bclip b3 amayadori "雨の日" room-deai.png

# ---------- C: 出会い画面 4s ----------
shot() {
cat > c.fc <<FC
[0]$BG[bg];
[1]crop=$2,scale=920:-1,pad=iw+24:ih+24:12:12:color=white[ph];
[bg][ph]overlay=x=(W-w)/2:y='if(lt(t,0.25),1920-(1920-$6)*t/0.25,$6)',
$(dt "$4" 120 84 white),
$(dt "$5" 240 100 0xFFD54A)[out]
FC
$FF -loop 1 -t $3 -i room-deai.png -loop 1 -t $3 -i 03-deai.png -filter_complex_script c.fc -map "[out]" $ENC $1.mp4
}
shot c1 863:960:0:140 2 "毎晩20時、3匹と出会って" "1匹は無料でお迎え" 470
shot c2 863:540:0:1120 2 "気になる子が複数いたら" "お迎え券で全員お迎え" 560

# ---------- D: 270匹グリッド 2.5s ----------
cats=($(ls $A/cats/*.webp | awk 'NR%9==1' | head -30)); n=${#cats[@]}
inp="-loop 1 -t 2.5 -i room-deai.png"; for c in "${cats[@]}"; do inp="$inp -loop 1 -t 2.5 -i $c"; done
fc="[0]$BG[v0];"; prev=v0; S=168; G=10
for ((i=0;i<n;i++)); do
  col=$((i%6)); row=$((i/6)); cnt=6
  x0=$(( (1080 - (cnt*S+(cnt-1)*G))/2 + col*(S+G) )); y=$((450+row*(S+G)))
  st=$(awk "BEGIN{print $i*0.04}")
  fc="$fc[$((i+1))]format=rgba,scale=w='max(2,$S*(${POP//T0/$st}))':h=-1:eval=frame[k$i];"
  fc="$fc[$prev]drawbox=x=$x0:y=$y:w=$S:h=$S:color=white@0.55:t=fill:enable='gte(t,$st)'[d$i];[d$i][k$i]overlay=x=$x0+($S-w)/2:y=$y+($S-h)/2:enable='gte(t,$st)'[v$((i+1))];"
  prev=v$((i+1))
done
fc="$fc[$prev]$(dt "全270匹が待ってる" 120 90 white),$(dt "集めて図鑑をうめよう" 250 80 0xFFD54A)[out]"
echo "$fc" > d.fc
$FF $inp -filter_complex_script d.fc -map "[out]" $ENC d.mp4

# ---------- E: CTA 2s ----------
cat > e.fc <<FC
[0]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920[bg];
[1]scale=900:-1[logo];
[2]format=rgba,scale=w='max(2,330*(${POP//T0/0.1}))':h=-1:eval=frame[c1];
[3]format=rgba,scale=w='max(2,330*(${POP//T0/0.2}))':h=-1:eval=frame[c2];
[4]format=rgba,scale=w='max(2,330*(${POP//T0/0.3}))':h=-1:eval=frame[c3];
[bg][logo]overlay=x=(W-w)/2:y=520[e1];
[e1][c1]overlay=x=60:y='1180-h'[e2];[e2][c2]overlay=x=375:y='1180-h'[e3];[e3][c3]overlay=x=690:y='1180-h',
drawtext=fontfile=mb.ttc:text='あなたの1％は、':x=(w-text_w)/2:y=170:fontsize=96:fontcolor=white:borderw=10:bordercolor=$BROWN,
drawtext=fontfile=mb.ttc:text='どの猫？':x=(w-text_w)/2:y=300:fontsize=170:fontcolor=0xF28C28:borderw=12:bordercolor=white,
drawtext=fontfile=mb.ttc:text='無料で遊べるiOSアプリ':x=(w-text_w)/2:y=1260:fontsize=60:fontcolor=$BROWN[out]
FC
$FF -loop 1 -t 2 -i app-cream.png -loop 1 -t 2 -i logo-nekomobby.png -loop 1 -t 2 -i $A/cats/ragdoll.webp -loop 1 -t 2 -i $A/cats/bengal.webp -loop 1 -t 2 -i $A/cats/siamese-seal-point.webp \
 -filter_complex_script e.fc -map "[out]" $ENC e.mp4

# ---------- 結合 ----------
printf "file '%s'\n" a.mp4 b1.mp4 b2.mp4 b3.mp4 c1.mp4 c2.mp4 d.mp4 e.mp4 > list.txt
$FF -f concat -safe 0 -i list.txt -c copy video_silent.mp4
node "$HERE/make-audio.js" audio.wav
$FF -i video_silent.mp4 -i audio.wav -c:v copy -c:a aac -b:a 192k -shortest "$HERE/nyakkore-tiktok-15s.mp4"
echo done
