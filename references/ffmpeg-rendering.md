# FFmpeg Rendering & Encoding

FFmpeg handles frame sequence assembly, muxing, loudnorm audio mastering, contact sheets, black-frame scanning, and final MP4 delivery.

## Image Sequence + Master Audio → MP4

```bash
ffmpeg -y -framerate 30 -i frames/frame_%06d.png -i audio/master.wav \
  -c:v libx264 -preset slow -crf 18 -profile:v high -pix_fmt yuv420p \
  -c:a aac -b:a 256k -ar 48000 -ac 2 \
  -shortest -movflags +faststart renders/final.mp4
```

## Concatenating Rendered Scene Chunks

```bash
# chunks.txt contains:
# file 'chunks/s01.mp4'
# file 'chunks/s02.mp4'
ffmpeg -y -f concat -safe 0 -i chunks.txt -c copy renders/video_only.mp4
```

Ensure every chunk shares **identical** resolution, FPS, codec, profile, and pixel format before using `-c copy`.

## Black-Frame Detection

```bash
ffmpeg -i renders/final.mp4 -vf "blackdetect=d=0.1:pix_th=0.04" -an -f null -
```

## Metadata Verification

```bash
ffprobe -v quiet -print_format json -show_format -show_streams renders/final.mp4
```

Confirm:
- `codec_name === "h264"`, `pix_fmt === "yuv420p"`.
- Expected `width`, `height`, and `r_frame_rate`.
- Audio stream present with `sample_rate === "48000"`.
