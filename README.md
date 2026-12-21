# Playlist Downloader

Download YouTube videos and playlists as MP4 video or MP3 audio using a local browser interface or the command line. Choose H.264 (default), VP9, or AV1 video, and optionally download a specific time range.

## Setup

Install Python 3.11 or later, FFmpeg, and a compatible JavaScript runtime (Deno or Node.js). Make sure FFmpeg and the JavaScript runtime are on your PATH.

Create a virtual environment and install the dependencies:

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
```

On Windows, activate the environment with `.venv\Scripts\activate` instead.

## Run

```bash
python download.py
```

A browser opens the local downloader. Paste a YouTube video or playlist link to verify the source, then select MP4 or MP3 and choose a video codec when applicable. Select **Custom clip** to drag the start and end handles for videos with a detected duration, or enter exact timestamps in seconds, MM:SS, or HH:MM:SS. Playlists and videos without a detectable duration support manual timestamps.

To use the command-line interface:

```bash
python download.py --cli
```

The existing MP3 download configuration uses Brave browser cookies, so Brave must be installed for that mode. Available video codecs depend on the source formats.

The browser interface saves files in the project folder, organized by playlist. Downloads and the local download archive are excluded from Git. The source-file allowlist in `.gitignore` should be updated when adding new project files.
