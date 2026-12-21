# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

A local downloader user who primarily saves individual YouTube videos and clips, with support for playlists when needed.

## Product Purpose

Save YouTube video or audio to local files with control over video codec and the portion of the source to download.

## Operating Context

The existing Python project uses yt-dlp and FFmpeg. Downloads are organized by playlist title, with an archive for complete MP3 downloads. The interface runs locally alongside the existing command-line workflow.

## Capabilities and Constraints

- MP4 video using H.264 by default, with VP9 and AV1 alternatives.
- MP3 audio at 192 kbps.
- Optional start and end timestamps in seconds, MM:SS, or HH:MM:SS.
- YouTube metadata verification before downloading, with duration-aware clip sliders for individual videos and manual timestamps for sources without a known duration.
- Individual videos and playlists, with actual progress and errors surfaced during downloads.
- Local browser interface using Python’s standard library, confirmed by the user.
