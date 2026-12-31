#!/bin/sh
# Makes music/<name>.mp3 out of tracks of Clement Panchout's pack: sh tools/music.sh <folder with the .ogg files of Dwarf Digger>
# All equally loud. A piece of the end stands before the track and a piece of the start after it (0.2 s each):
# mp3 adds a little silence at the ends, and so the game can loop between two marks (src/audio.js) with no gap.
set -e
P=0.2
one() {
  in="$1/$2.ogg"; t=$(mktemp -d)
  len=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$in")
  I=$(ffmpeg -nostats -i "$in" -af ebur128 -f null - 2>&1 | grep 'I:' | tail -1 | awk '{print $2}')
  gain=$(awk "BEGIN{print -23-($I)}")
  ffmpeg -v error -i "$in" -af "volume=${gain}dB,afade=t=in:d=0.004,afade=t=out:st=$(awk "BEGIN{print $len-0.02}"):d=0.02" -c:a pcm_f32le "$t/a.wav"
  ffmpeg -v error -ss "$(awk "BEGIN{printf \"%.6f\", $len-$P}")" -i "$t/a.wav" -i "$t/a.wav" -t $P -i "$t/a.wav" -filter_complex '[0][1][2]concat=n=3:v=0:a=1,alimiter=limit=0.95:level=0' -ar 32000 -b:a 80k -map_metadata -1 -y "music/$3.mp3"
  echo "  $3: $len,"
}
one "$1" frost menu; one "$1" hall ferrox; one "$1" grotto prisma; one "$1" gardens riverdale; one "$1" ark onyx; one "$1" wreck glacia
