import argparse
import math
import re

import yt_dlp
from yt_dlp.utils import DownloadError


VIDEO_CODECS = {
    "1": ("h264", "avc1|h264", "libx264"),
    "2": ("vp9", "vp9|vp09", "libvpx-vp9"),
    "3": ("av1", "av01|av1", "libsvtav1"),
}


def parse_timestamp(value):
    value = value.strip()
    if not value:
        return None
    if re.fullmatch(r"(?:\d+:){0,2}\d+(?:\.\d+)?", value):
        parts = value.split(":")
        if all(float(part) < 60 for part in parts[1:]):
            seconds = 0
            for part in parts:
                seconds = seconds * 60 + float(part)
            if math.isfinite(seconds):
                return seconds
    raise ValueError("Enter seconds, MM:SS, or HH:MM:SS (e.g. 90 or 01:30).")


def read_timestamp(prompt):
    while True:
        try:
            return parse_timestamp(input(prompt))
        except ValueError as error:
            print(error)


def base_options():
    return {
        "retries": 10,
        "fragment_retries": 10,
        "continuedl": True,
        "js_runtimes": {"deno": {}, "node": {}},
        "remote_components": ["ejs:github"],
    }


def build_options(format_choice, codec_choice="1", start=None, end=None):
    if end is not None and end <= (start or 0):
        raise ValueError("End time must be after start time.")

    ydl_opts = base_options()
    filename_suffix = ""
    video_encoder = None

    if format_choice == "mp3":
        ydl_opts.update({
            "format": "bestaudio/best",
            "ignoreerrors": True,
            "cookiesfrombrowser": ("brave",),
            "download_archive": "downloaded.txt",
            "postprocessors": [{
                "key": "FFmpegExtractAudio",
                "preferredcodec": "mp3",
                "preferredquality": "192",
            }],
        })
    elif format_choice == "mp4":
        if codec_choice not in VIDEO_CODECS:
            raise ValueError("Choose H.264, VP9, or AV1.")
        codec_name, codec_pattern, video_encoder = VIDEO_CODECS[codec_choice]
        video_filter = f"[vcodec~='^({codec_pattern})']"
        filename_suffix = f" [{codec_name}]"
        ydl_opts.update({
            "format": (
                f"bestvideo{video_filter}+bestaudio[ext=m4a]/"
                f"bestvideo{video_filter}+bestaudio/"
                f"best{video_filter}[ext=mp4]"
            ),
            "check_formats": "selected",
            "merge_output_format": "mp4",
        })
    else:
        raise ValueError("Choose mp3 or mp4.")

    if start or end is not None:
        start = start or 0
        end_label = f"{end:g}s" if end is not None else "end"
        filename_suffix += f" [{start:g}s-{end_label}]"

        def clip_range(info, ydl):
            duration = info.get("duration")
            if duration is not None and start >= duration:
                ydl.report_error(f"Start time is outside the duration of {info['title']}.")
                return []
            return [{"start_time": start, "end_time": end if end is not None else float("inf")}]

        ydl_opts.update({
            "download_ranges": clip_range,
            "force_keyframes_at_cuts": True,
        })
        ydl_opts.pop("download_archive", None)
        if video_encoder:
            ydl_opts["external_downloader_args"] = {
                "ffmpeg_o": ["-c:v", video_encoder, "-c:a", "aac"],
            }

    ydl_opts["outtmpl"] = f"%(playlist_title)s/%(title)s{filename_suffix}.%(ext)s"
    return ydl_opts


def cli():
    playlist_url = input("Enter YouTube video or playlist URL: ").strip()
    format_choice = input("Download as (mp3/mp4): ").strip().lower()
    codec_choice = "1"
    if format_choice == "mp4":
        print("Video codec: 1. H.264 (default), 2. VP9, 3. AV1")
        while True:
            codec_choice = input("Select codec [1]: ").strip() or "1"
            if codec_choice in VIDEO_CODECS:
                break
            print("Choose 1, 2, or 3.")
    elif format_choice != "mp3":
        raise SystemExit("Choose mp3 or mp4.")

    print("Optional clip times (leave both blank for the full video).")
    while True:
        start = read_timestamp("Start time (blank = beginning): ")
        end = read_timestamp("End time (blank = end of video): ")
        if end is None or end > (start or 0):
            break
        print("End time must be after start time.")

    try:
        with yt_dlp.YoutubeDL(build_options(format_choice, codec_choice, start, end)) as ydl:
            status = ydl.download([playlist_url])
    except DownloadError:
        raise SystemExit(1) from None
    if status:
        raise SystemExit(status)
    print("Download complete!")


def main():
    parser = argparse.ArgumentParser(description="YouTube video and audio downloader")
    parser.add_argument("--cli", action="store_true", help="Use the original terminal interface")
    args = parser.parse_args()
    if args.cli:
        cli()
    else:
        from web_app import serve
        serve()


if __name__ == "__main__":
    main()
