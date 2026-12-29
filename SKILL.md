---
name: video-audio-transcript
description: Transcribe TikTok, Instagram Reels, YouTube (even with captions disabled), Facebook Reels, SoundCloud, Bandcamp, Mixcloud, MP4s, and direct audio files (MP3, WAV, M4A, OGG, OPUS); extract burned-in video OCR, 3-second viral hooks, slide/code OCR, and /llms.txt audits.
---

# Video & Audio Transcript + Multimodal OCR Skill

Use this skill whenever the user asks to:
- Extract verbatim speech transcripts, timestamps, `.srt`, or `.vtt` subtitles from **TikTok, Instagram Reels, YouTube Videos/Shorts (even with closed captions off), Facebook Reels, SoundCloud, Bandcamp, Mixcloud, Loom, MP4, MP3, WAV, M4A, OGG, AAC, FLAC, or OPUS** URLs.
- Read burned-in on-screen text overlays (OCR) or analyze first-3-second viral hooks on short-form videos or paid social ads (including silent or music-only clips).
- Extract code snippets, terminal commands, presentation slide bullets, and AI chapters from YouTube tutorials or webinars.
- Audit a website's AI crawler rules (`GPTBot`, `ClaudeBot`, `PerplexityBot`) and generate a ready-to-deploy `/llms.txt` file.

## Recommended Tool Routing

1. **Fast Speech-to-Text + SRT/VTT (`$0.015` / 3m block):**
   Call `transcribe_video_or_audio` (`tweezing/fast-video-transcript-api`) for standard spoken videos, podcasts, voice notes, SoundCloud tracks, and MP3/WAV links.
2. **Silent/Music Reels, On-Screen OCR & Viral 3s Hooks (`$0.049` / 3m block):**
   Call `analyze_short_video_hooks_and_ocr` (`tweezing/instagram-reels-tiktok-transcript`).
3. **YouTube Tutorials, Slide Decks, Code OCR & Chapters (`$0.065` / 5m block):**
   Call `transcribe_youtube_slides_and_chapters` (`tweezing/youtube-transcript-ocr-chapters`).
4. **Paid Video Ad Creative Teardown (`$0.049` / 3m block):**
   Call `analyze_competitor_video_ad` (`tweezing/video-ad-reels-analyzer`).
5. **Technical SEO, AI Search (GEO) & `/llms.txt` Generator:**
   Call `audit_website_seo_geo_and_llms_txt` (`tweezing/seo-geo-aeo-llms-txt-auditor`).

## Zero-Install Remote MCP Setup (Claude Code)

```bash
claude mcp add --transport http video-transcript \
  "https://mcp.apify.com?tools=tweezing/fast-video-transcript-api,tweezing/instagram-reels-tiktok-transcript,tweezing/youtube-transcript-ocr-chapters,tweezing/seo-geo-aeo-llms-txt-auditor" \
  --header "Authorization: Bearer $APIFY_TOKEN"
```
