"""Local browser interface for the downloader."""
import json
import math
import mimetypes
import re
import threading
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

import yt_dlp
from yt_dlp.utils import DownloadError

from download import base_options, build_options, parse_timestamp

ROOT = Path(__file__).resolve().parent
UI = ROOT / "ui"
LOCK = threading.Lock()
STATE = {"phase": "idle", "title": "", "message": "Ready for a download", "progress": None,
         "speed": None, "eta": None, "downloaded": None, "total": None, "item": "", "logs": [], "history": []}
ANSI = re.compile(r"\x1b\[[0-?]*[ -/]*[@-~]")


def update(**values):
    with LOCK:
        STATE.update(values)


def log(message):
    with LOCK:
        STATE["logs"] = (STATE["logs"] + [ANSI.sub("", str(message))])[-80:]


class DownloadLogger:
    def debug(self, message):
        if not message.startswith("[debug]"):
            log(message)

    def warning(self, message):
        log(message)

    def error(self, message):
        log(message)
        update(message=message)


def progress(data):
    info = data.get("info_dict", {})
    title = info.get("title") or STATE["title"]
    index = info.get("playlist_index")
    count = info.get("playlist_count") or info.get("n_entries")
    item = f"Item {index} of {count}" if index and count else (f"Item {index}" if index else "")
    if data["status"] == "downloading":
        total = data.get("total_bytes") or data.get("total_bytes_estimate")
        downloaded = data.get("downloaded_bytes")
        percent = min(100, 100 * downloaded / total) if total and downloaded is not None else None
        update(phase="downloading", title=title, item=item, message="Downloading media", progress=percent,
               speed=data.get("speed"), eta=data.get("eta"), downloaded=downloaded, total=total)
    elif data["status"] == "finished":
        update(phase="processing", title=title, item=item, message="Preparing media", progress=None,
               speed=None, eta=None)


def postprocess(data):
    if data.get("status") in {"started", "processing"}:
        update(phase="processing", message="Processing with FFmpeg", progress=None, speed=None, eta=None)


def run_download(url, options, label):
    options.update({"paths": {"home": str(ROOT)}, "logger": DownloadLogger(),
                    "progress_hooks": [progress], "postprocessor_hooks": [postprocess], "noprogress": True})
    if "download_archive" in options:
        options["download_archive"] = str(ROOT / options["download_archive"])
    try:
        with yt_dlp.YoutubeDL(options) as ydl:
            status = ydl.download([url])
        if status:
            raise RuntimeError("Download finished with errors. See activity for details.")
        phase, message = "complete", "Download complete"
    except Exception as error:
        log(error)
        phase, message = "error", str(error)
    with LOCK:
        STATE.update(phase=phase, message=ANSI.sub("", message), progress=100 if phase == "complete" else None,
                     speed=None, eta=None)
        STATE["history"] = ([{"title": STATE["title"] or url, "label": label, "phase": phase}] + STATE["history"])[:12]


def validate_youtube_url(url):
    url = url.strip()
    parsed = urlparse(url)
    host = (parsed.hostname or "").lower()
    if (parsed.scheme not in {"http", "https"} or parsed.username or parsed.password
            or parsed.port not in {None, 80, 443}
            or not (host == "youtu.be" or host == "youtube.com" or host.endswith(".youtube.com"))):
        raise ValueError("Enter a valid YouTube video or playlist URL.")
    return url


def inspect_media(url):
    """Resolve media metadata without downloading any audio or video."""
    url = validate_youtube_url(url)
    options = base_options()
    options.update({
        "quiet": True,
        "no_warnings": True,
        "skip_download": True,
        "noplaylist": True,
        "extract_flat": "in_playlist",
        "playlistend": 1,
        "socket_timeout": 10,
        "retries": 1,
        "extractor_retries": 1,
    })
    with yt_dlp.YoutubeDL(options) as ydl:
        info = ydl.extract_info(url, download=False)

    if not info or not info.get("title"):
        raise DownloadError("No downloadable media was found at this URL.")
    try:
        validate_youtube_url(info.get("webpage_url") or url)
    except ValueError as error:
        raise DownloadError("The link did not resolve to YouTube media.") from error
    if info.get("_type") in {"playlist", "multi_video"}:
        if not any(info.get("entries") or []):
            raise DownloadError("This playlist contains no available videos.")
        return {"kind": "playlist", "title": info["title"], "duration": None}

    duration = info.get("duration")
    if not isinstance(duration, (int, float)) or not math.isfinite(duration) or duration <= 0 or info.get("is_live"):
        duration = None
    return {"kind": "video", "title": info["title"], "duration": duration}


def start_download(payload):
    url = validate_youtube_url(payload.get("url", ""))
    format_choice = payload.get("format", "mp4")
    codec = payload.get("codec", "1")
    start = parse_timestamp(payload.get("start", ""))
    end = parse_timestamp(payload.get("end", ""))
    options = build_options(format_choice, codec, start, end)
    # A watch link with a playlist parameter still identifies a single video.
    # Match the metadata lookup, while dedicated playlist links remain playlists.
    options["noplaylist"] = True
    codec_labels = {"1": "H.264", "2": "VP9", "3": "AV1"}
    label = f"MP4 · {codec_labels[codec]}" if format_choice == "mp4" else "MP3 · 192 kbps"
    if start or end is not None:
        label += " · Clip"
    with LOCK:
        if STATE["phase"] in {"starting", "downloading", "processing"}:
            raise ValueError("A download is already running.")
        STATE.update(phase="starting", title="", message="Connecting to YouTube", progress=None,
                     speed=None, eta=None, downloaded=None, total=None, item="", logs=[])
    threading.Thread(target=run_download, args=(url, options, label), daemon=True).start()


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def reply(self, data, status=200, content_type="application/json"):
        if content_type == "application/json":
            data = json.dumps(data).encode()
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        try:
            self.end_headers()
            self.wfile.write(data)
        except (BrokenPipeError, ConnectionResetError):
            # A superseded metadata lookup may have been cancelled by the browser.
            pass

    def do_GET(self):
        path = urlparse(self.path).path
        if path == "/api/status":
            with LOCK:
                snapshot = json.loads(json.dumps(STATE))
            snapshot["folder"] = str(ROOT)
            self.reply(snapshot)
        elif path in {"/", "/style.css", "/app.js"}:
            file = UI / ("index.html" if path == "/" else path[1:])
            self.reply(file.read_bytes(), content_type=mimetypes.guess_type(file)[0] or "text/plain")
        else:
            self.reply({"error": "Not found"}, 404)

    def do_POST(self):
        if self.path not in {"/api/download", "/api/inspect"}:
            self.reply({"error": "Not found"}, 404)
            return
        origin = self.headers.get("Origin")
        expected = f"http://127.0.0.1:{self.server.server_port}"
        if origin != expected or self.headers.get("Content-Type") != "application/json":
            self.reply({"error": "Request must come from the local interface."}, 403)
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length <= 16384:
                raise ValueError("Invalid request size.")
            payload = json.loads(self.rfile.read(length))
            if not isinstance(payload, dict) or any(not isinstance(value, str) for value in payload.values()):
                raise ValueError("Invalid download settings.")
            if self.path == "/api/inspect":
                self.reply(inspect_media(payload.get("url", "")))
                return
            start_download(payload)
            self.reply({"ok": True}, 202)
        except (ValueError, TypeError) as error:
            self.reply({"error": str(error)}, 400)
        except DownloadError as error:
            message = ANSI.sub("", str(error)).removeprefix("ERROR: ")
            self.reply({"error": message}, 422)


def serve():
    with ThreadingHTTPServer(("127.0.0.1", 0), Handler) as server:
        url = f"http://127.0.0.1:{server.server_port}"
        print(f"Downloader running at {url}\nPress Ctrl+C to stop.", flush=True)
        webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
