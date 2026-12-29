# Video & Audio Transcript MCP Server (TikTok, Reels, YouTube, SoundCloud & MP3)

[![CI](https://github.com/savhascelik/video-audio-transcript-mcp/actions/workflows/ci.yml/badge.svg)](https://github.com/savhascelik/video-audio-transcript-mcp/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-emerald.svg)](./LICENSE)
[![MCP Ready](https://img.shields.io/badge/MCP-Claude%20%7C%20Cursor%20%7C%20Windsurf-00b4d8)](https://modelcontextprotocol.io)

Give **Claude Desktop**, **Claude Code**, **Cursor**, **Windsurf**, **Cline**, and custom AI agents instant access to cloud-hosted **multi-platform video & audio transcription, on-screen video OCR, viral 3-second hook analysis, and `/llms.txt` GEO audits**—without managing `yt-dlp`, `ffmpeg`, Whisper GPUs, or proxy rotation locally.

### Why Developers Use This Over Local YouTube-Only MCP Servers

- **Works Across Video & Direct Audio:** Supports **TikTok, Instagram Reels, YouTube (Videos & Shorts), Facebook Reels, SoundCloud, Bandcamp, Mixcloud, Loom**, direct video (`MP4`, `MOV`, `WebM`), and direct audio URLs (`MP3`, `WAV`, `M4A`, `OGG`, `AAC`, `FLAC`, `OPUS`—including signed S3/R2/Twilio/podcast RSS links).
- **Works When YouTube Captions Are Disabled:** Listens directly to the audio/video stream instead of failing when closed-caption XML tracks are missing or IP-blocked.
- **50+ Languages + Built-in `.srt` & `.vtt`:** Verbatim transcription in the original spoken language or automatic translation into English, Spanish, Turkish, German, French, Arabic, Hindi, Japanese, and more.
- **No OpenAI / Whisper / Gemini Keys Needed:** Uses a single [Apify API Token](https://apify.com?utm_source=github&utm_medium=readme&utm_campaign=video-audio-transcript-mcp) (**includes $5/month in free credit**—enough to transcribe ~330 videos every month for free).

---

## Included MCP Tools

| Tool Name | Best For | Underlying Cloud Actor | Typical Cost |
| :--- | :--- | :--- | :--- |
| `transcribe_video_or_audio` | Fast verbatim speech-to-text, timestamps, `.srt` & `.vtt` across TikTok, Reels, YouTube, SoundCloud & MP3/WAV | [`tweezing/fast-video-transcript-api`](https://apify.com/tweezing/fast-video-transcript-api) | **$0.015** / 3m block ($15 / 1k) |
| `analyze_short_video_hooks_and_ocr` | Burned-in on-screen text OCR + first-3s visual/spoken hook + script template (works on silent/music-only Reels!) | [`tweezing/instagram-reels-tiktok-transcript`](https://apify.com/tweezing/instagram-reels-tiktok-transcript) | **$0.049** / 3m block |
| `transcribe_youtube_slides_and_chapters` | Tutorials, lectures & webinars: transcript + presentation slide & code OCR + AI chapters + summary | [`tweezing/youtube-transcript-ocr-chapters`](https://apify.com/tweezing/youtube-transcript-ocr-chapters) | **$0.065** / 5m block |
| `analyze_competitor_video_ad` | Paid social ad creative teardown (Meta/FB, TikTok Shop, YouTube Ads): hook archetype, offer, CTA & UGC script | [`tweezing/video-ad-reels-analyzer`](https://apify.com/tweezing/video-ad-reels-analyzer) | **$0.049** / 3m block |
| `audit_website_seo_geo_and_llms_txt` | Technical SEO + AI crawler check (`GPTBot`, `ClaudeBot`, `PerplexityBot`) + ready-to-deploy `/llms.txt` & JSON-LD | [`tweezing/seo-geo-aeo-llms-txt-auditor`](https://apify.com/tweezing/seo-geo-aeo-llms-txt-auditor) | **$0.004** – **$0.029** / site |

> Broken, private, or unreachable media URLs are **never charged**.

---

## Prerequisite: Get Your Free Apify API Token (30 Seconds)

1. Sign up for a free Apify account (**$5.00 free credit renewed monthly**): [**Create Free Apify Account →**](https://apify.com?utm_source=github&utm_medium=readme&utm_campaign=video-audio-transcript-mcp)
2. Copy your **Personal API Token** from [**Console → Settings → Integrations**](https://console.apify.com/settings/integrations).

---

## Quick Setup

### Option A: Zero-Install Remote HTTP MCP (Fastest for Claude Code & Cursor)

Connect directly over Streamable HTTP with zero local packages:

```bash
claude mcp add --transport http video-audio-transcript \
  "https://mcp.apify.com?tools=tweezing/fast-video-transcript-api,tweezing/instagram-reels-tiktok-transcript,tweezing/youtube-transcript-ocr-chapters,tweezing/video-ad-reels-analyzer,tweezing/seo-geo-aeo-llms-txt-auditor" \
  --header "Authorization: Bearer YOUR_APIFY_TOKEN"
```

### Option B: Local `stdio` Server (Claude Desktop / Cursor / Windsurf / Docker)

Clone & build locally:

```bash
git clone https://github.com/savhascelik/video-audio-transcript-mcp.git
cd video-audio-transcript-mcp
npm install && npm run build
```

Add to your `claude_desktop_config.json` or `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "video-audio-transcript": {
      "command": "node",
      "args": ["/ABSOLUTE/PATH/TO/video-audio-transcript-mcp/dist/index.js"],
      "env": {
        "APIFY_TOKEN": "YOUR_APIFY_TOKEN"
      }
    }
  }
}
```

Or run via **Docker**:

```json
{
  "mcpServers": {
    "video-audio-transcript": {
      "command": "docker",
      "args": [
        "run",
        "-i",
        "--rm",
        "-e",
        "APIFY_TOKEN",
        "video-audio-transcript-mcp"
      ],
      "env": {
        "APIFY_TOKEN": "YOUR_APIFY_TOKEN"
      }
    }
  }
}
```

### Option C: Install via Smithery

```bash
npx -y @smithery/cli install @savhascelik/video-audio-transcript-mcp --client claude
```

### Option D: Claude Code / Agent Skill (`SKILL.md`)

Copy [`SKILL.md`](./SKILL.md) into `~/.claude/skills/video-audio-transcript/SKILL.md` (or `.claude/skills/` in your project) to teach coding agents automatic tool selection across audio, video OCR, and `/llms.txt` tasks.

---

## Example Agent Prompts

- *"Transcribe these 3 TikTok and Instagram Reel links and give me clean `.srt` subtitles."*
- *"Summarize this 25-minute YouTube tutorial (`https://youtu.be/...`) even though captions are disabled, and extract every terminal command shown on screen."*
- *"Transcribe this SoundCloud interview / signed `.mp3` call recording into English with timestamps."*
- *"Watch this silent competitor Instagram Reel ad, read all burned-in text overlays, and write a reusable UGC script template."*
- *"Audit `https://example.com` for GPTBot/ClaudeBot access and generate a production-ready `/llms.txt` file."*

---

## Environment Variables

| Variable | Required | Description |
| :--- | :---: | :--- |
| `APIFY_TOKEN` | Yes | Your Apify Personal API Token (`apify_api_...`). |
| `APIFY_MAX_TOTAL_CHARGE_USD` | No | Optional per-run USD spending cap for strict budget control. |

---

## Custom Pipelines, Bulk Volume & Enterprise Contact

Need custom n8n / Make / Clay workflows, dedicated high-concurrency endpoints, or custom B2B / social data pipelines? Email [**support@tweezing.app**](mailto:support@tweezing.app), open an [Issue](https://github.com/savhascelik/video-audio-transcript-mcp/issues), or browse the full tool suite on [**Apify Store (@tweezing)**](https://apify.com/tweezing).

## License

[MIT](./LICENSE)
