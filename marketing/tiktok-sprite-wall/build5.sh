#!/usr/bin/env bash
# 第5弾: 「どの子が好き？」系の3パターン(単色背景・やわらかフォント・高速切替)。build.sh を先に実行して work/ を作っておく
set -e
HERE=$(cd "$(dirname "$0")" && pwd); WORK=$HERE/work; cd "$WORK"
FF="ffmpeg -loglevel error -y"; ENC="-c:v libx264 -pix_fmt yuv420p -crf 17 -r 30 -preset medium"

# pattern name per dur count text fontsize ty seed bgcolors...
pattern() {
  local name=$1 per=$2 dur=$3 cnt=$4 text=$5 fs=$6 ty=$7 seed=$8; shift 8; local cols=("$@")
  local picks=($(shuf --random-source=<(yes $seed) all.txt | head -$((per*cnt)))); : > pl_$name.txt
  for k in $(seq 0 $((cnt-1))); do
    local nc=${#cols[@]}; local bg=${cols[$((k%nc))]}; local inp="-f lavfi -i color=c=$bg:s=1080x1920:r=30:d=$dur"; local fc="" prev=0
    for j in $(seq 0 $((per-1))); do
      inp="$inp -loop 1 -framerate 30 -t $dur -i ${picks[$((k*per+j))]}"
      case ${LAYOUT:-$per} in
        1) sz=900; px="(W-w)/2"; py="(H-h)/2+60";;
        2) sz=620; px="$((290+j*500))-w/2"; py="(H-h)/2+$((j*120))";;
        3) sz=430; px="$((190+j*350))-w/2"; py="(H-h)/2+$((120-(j%2)*240))+60";;
        v2) sz=640; px="(W-w)/2"; py="$((650+j*600))-h/2";;
        g4) sz=480; px="$((290+(j%2)*500))-w/2"; py="$((700+(j/2)*520))-h/2";;
      esac
      fc="$fc[$((j+1))]format=rgba,scale=w='$sz*(1+0.2*exp(-(t-$j*0.05)*14)*cos((t-$j*0.05)*45))':h=-1:eval=frame[c$j];[$prev][c$j]overlay=x=$px:y=$py:shortest=1[v$j];"; prev=v$j
    done
    fc="$fc[$prev]drawtext=fontfile=pop.ttc:text='$text':x=(w-text_w)/2:y=$ty:fontsize=$fs:fontcolor=0x6B4A3A,format=yuv420p[o]"
    echo "$fc" > pf.fc
    $FF $inp -filter_complex_script pf.fc -map "[o]" -t $dur $ENC p_${name}_$k.mp4
    echo "file 'p_${name}_$k.mp4'" >> pl_$name.txt
  done
  $FF -f concat -safe 0 -i pl_$name.txt -c copy pall_$name.mp4
  printf "file 'pall_$name.mp4'\nfile 's3.mp4'\n" > pfin_$name.txt
  $FF -f concat -safe 0 -i pfin_$name.txt -c copy pv_$name.mp4
  $FF -i pv_$name.mp4 -i bgm.wav -c:v copy -c:a aac -b:a 192k -t 15 "$HERE/nyakkore-pattern-$name-15s.mp4"
}
LAYOUT=v2 pattern D 2 0.6 20 'どっちが好み？' 130 170 4 0xFFE4EC 0xE3F4EA 0xFFF6CC 0xE4EEFB
LAYOUT=g4 pattern E 4 0.8 15 '1匹だけ選ぶなら？' 100 170 5 0xF0E6FA 0xFFF1E0 0xE4EEFB 0xE3F4EA
pattern F 1 0.5 24 '推し、この中にいる？' 96 170 6 0xFFE4EC 0xFFF6CC 0xE3F4EA 0xE4EEFB 0xF0E6FA 0xFFF1E0
echo done
