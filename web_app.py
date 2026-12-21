"""Local browser interface for the downloader."""
import json
import mimetypes
import re
import threading
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

import yt_dlp

from download import build_options, parse_timestamp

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


def start_download(payload):
    url = payload.get("url", "").strip()
    parsed = urlparse(url)
    host = (parsed.hostname or "").lower()
    if parsed.scheme not in {"http", "https"} or not (host == "youtu.be" or host == "youtube.com" or host.endswith(".youtube.com")):
        raise ValueError("Enter a valid YouTube video or playlist URL.")
    format_choice = payload.get("format", "mp4")
    codec = payload.get("codec", "1")
    start = parse_timestamp(payload.get("start", ""))
    end = parse_timestamp(payload.get("end", ""))
    options = build_options(format_choice, codec, start, end)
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
        self.end_headers()
        self.wfile.write(data)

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
        if self.path != "/api/download":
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
            start_download(payload)
            self.reply({"ok": True}, 202)
        except (ValueError, TypeError) as error:
            self.reply({"error": str(error)}, 400)


def serve():
    with ThreadingHTTPServer(("127.0.0.1", 0), Handler) as server:
        url = f"http://127.0.0.1:{server.server_port}"
        print(f"Downloader running at {url}\nPress Ctrl+C to stop.", flush=True)
        webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
