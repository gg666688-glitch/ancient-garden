"""Create the release MP4 and cover from the portrait WebGL recording."""
from pathlib import Path
import json
import os
import subprocess
from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).resolve().parents[1]
os.chdir(root)
temp = Path("tmp/v2-showcase")
release = Path("发布版")
release.mkdir(exist_ok=True)
width, height = 1080, 1920
font_dir = Path(os.environ.get("WINDIR", "C:/Windows")) / "Fonts"
paper = (255, 236, 195, 255)
gold = (232, 189, 117, 255)
muted = (229, 207, 179, 255)


def font(name, size):
    return ImageFont.truetype(str(font_dir / name), size)


def tracked(draw, center, line, face, fill, tracking=4):
    widths = [draw.textlength(char, font=face) for char in line]
    x = center[0] - (sum(widths) + tracking * (len(line) - 1)) / 2
    for char, advance in zip(line, widths):
        draw.text((round(x), center[1]), char, font=face, fill=fill, anchor="lm")
        x += advance + tracking


def plate(kind):
    im = Image.new("RGBA", (width, height))
    canvas = ImageDraw.Draw(im)
    if kind == "closing":
        for y in range(1200, height):
            f = (y - 1200) / (height - 1200)
            canvas.line((0, y, width, y), fill=(16, 11, 22, round(161 * f**1.2)))
        tracked(canvas, (510, 1435), "愿君岁岁长安", font("STXINGKA.TTF", 88), paper, 4)
        canvas.line((420, 1502, 600, 1502), fill=gold, width=2)
        tracked(canvas, (510, 1550), "长安 · 万家灯火", font("STSONG.TTF", 36), muted, 6)
    else:
        for y in range(1090, height):
            f = (y - 1090) / (height - 1090)
            canvas.line((0, y, width, y), fill=(16, 11, 23, round(190 * f**.86)))
        tracked(canvas, (508, 1355), "长安", font("STXINGKA.TTF", 186), paper, 16)
        tracked(canvas, (510, 1510), "万家灯火", font("STSONG.TTF", 62), paper, 18)
        canvas.line((419, 1576, 601, 1576), fill=gold, width=2)
        tracked(canvas, (510, 1624), "实机影像", font("STSONG.TTF", 33), muted, 8)
        canvas.rounded_rectangle((737, 1290, 799, 1379), radius=6, fill=(144, 45, 32, 247), outline=gold, width=2)
        for label, y in zip("上元", (1313, 1354)):
            canvas.text((768, y), label, font=font("simkai.ttf", 33), fill=paper, anchor="mm")
    im.save(temp / f"{kind}.png")
    return im


def cmd(*args, output=False):
    return subprocess.run(args, check=True, capture_output=output)


plate("opening")
plate("closing")
capture = temp / "live.webm"
result = release / "长安万家灯火-竖屏展示.mp4"
frame_time = 35

# Use an even presentation rate, retain the camera-synchronous game mix,
# and bring the master into a consistent listening range.
analysis = cmd(
    "ffmpeg", "-hide_banner", "-i", str(capture), "-t", str(frame_time),
    "-vn", "-af", "loudnorm=I=-15:TP=-1.8:LRA=9:print_format=json",
    "-f", "null", "-", output=True,
).stderr.decode("utf8", "replace")
measure = json.loads(analysis[analysis.rfind("{"):analysis.rfind("}") + 1])
normal = (
    "loudnorm=I=-15:TP=-1.8:LRA=9:linear=true"
    f":measured_I={measure['input_i']}:measured_TP={measure['input_tp']}"
    f":measured_LRA={measure['input_lra']}:measured_thresh={measure['input_thresh']}"
    f":offset={measure['target_offset']}"
)
graph = (
    "[0:v]fps=30,format=yuv420p[v];"
    "[1:v]format=rgba,fade=in:st=0.23:d=0.49:alpha=1,fade=out:st=3.12:d=0.46:alpha=1[title];"
    "[2:v]format=rgba,fade=in:st=30.63:d=0.65:alpha=1[end];"
    "[v][title]overlay=0:0:format=auto[one];[one][end]overlay=0:0:format=auto,"
    "fade=out:st=34.4:d=0.6,format=yuv420p[vout];"
    f"[0:a]highpass=f=40,{normal},aresample=48000,afade=in:d=0.16,afade=out:st=34.24:d=0.76[aout]"
)
cmd(
    "ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(capture),
    "-loop", "1", "-framerate", "30", "-i", str(temp / "opening.png"),
    "-loop", "1", "-framerate", "30", "-i", str(temp / "closing.png"),
    "-filter_complex_threads", "3", "-filter_complex", graph,
    "-map", "[vout]", "-map", "[aout]", "-t", str(frame_time),
    "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-threads", "6",
    "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart",
    "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", str(result),
)
cmd("ffmpeg", "-loglevel", "error", "-y", "-ss", "0.95", "-i", str(result),
    "-frames:v", "1", "-q:v", "2", str(release / "长安万家灯火-封面.jpg"))
info = json.loads(cmd("ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", str(result), output=True).stdout)
video = next(s for s in info["streams"] if s["codec_type"] == "video")
audio = next(s for s in info["streams"] if s["codec_type"] == "audio")
assert (video["codec_name"], video["width"], video["height"], video["avg_frame_rate"]) == ("h264",width,height,"30/1")
assert audio["channels"] == 2 and abs(float(video["duration"]) - frame_time) < .1
cmd("ffmpeg", "-v", "error", "-xerror", "-i", str(result), "-f", "null", "-")
print(f"{result} · {video['duration']}s · {video['nb_frames']} frames · {result.stat().st_size} bytes")
