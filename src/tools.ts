export interface ToolDefinition {
  name: string;
  description: string;
  actorSlug: string;
  annotations: {
    title: string;
    readOnlyHint: boolean;
    destructiveHint: boolean;
    idempotentHint: boolean;
    openWorldHint: boolean;
  };
  inputSchema: {
    type: 'object';
    properties: Record<string, unknown>;
    required: string[];
  };
  buildActorInput: (args: Record<string, unknown>) => Record<string, unknown>;
}

export const MCP_TOOLS: ToolDefinition[] = [
  {
    name: 'transcribe_video_or_audio',
    actorSlug: 'tweezing~fast-video-transcript-api',
    description:
      'Transcribe spoken audio from TikTok, Instagram Reels, YouTube (Videos & Shorts, even when closed captions are disabled), Facebook Reels, SoundCloud, Bandcamp, Mixcloud, Loom, direct video links (MP4/MOV/WebM), or direct audio files (MP3/WAV/M4A/OGG/AAC/FLAC/OPUS) into verbatim text, timestamped segments, SRT, and WebVTT subtitles across 50+ languages.',
    annotations: {
      title: 'Transcribe Video or Audio URLs to Text, SRT & VTT',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true
    },
    inputSchema: {
      type: 'object',
      required: ['urls'],
      properties: {
        urls: {
          type: 'array',
          items: { type: 'string' },
          minItems: 1,
          maxItems: 25,
          description:
            'List of public video or audio URLs to transcribe (e.g. TikTok, Instagram Reels, YouTube watch/Shorts, Facebook Reels, SoundCloud, Bandcamp, Mixcloud, MP4, MP3, WAV, M4A, OGG, OPUS).'
        },
        targetLanguage: {
          type: 'string',
          default: 'original',
          description:
            'Keep "original" for verbatim speech-to-text in the spoken language, or specify a target language (e.g. "English", "Spanish", "Turkish", "German") to translate.'
        },
        maxVideoDurationMinutes: {
          type: 'integer',
          minimum: 1,
          maximum: 30,
          default: 15,
          description:
            'Maximum duration in minutes to transcribe per file (1 to 30 minutes; long recordings are automatically chunked and merged seamlessly).'
        },
        includeSrt: {
          type: 'boolean',
          default: true,
          description: 'Include ready-to-use .srt subtitle text on each result item.'
        },
        includeVtt: {
          type: 'boolean',
          default: false,
          description: 'Include ready-to-use .vtt (WebVTT) subtitle text on each result item.'
        }
      }
    },
    buildActorInput: (args) => ({
      urls: Array.isArray(args.urls) ? args.urls.map(String) : [],
      targetLanguage: typeof args.targetLanguage === 'string' ? args.targetLanguage : 'original',
      maxVideoDurationMinutes:
        typeof args.maxVideoDurationMinutes === 'number' ? args.maxVideoDurationMinutes : 15,
      includeSrt: typeof args.includeSrt === 'boolean' ? args.includeSrt : true,
      includeVtt: typeof args.includeVtt === 'boolean' ? args.includeVtt : false,
      maxConcurrency: 5
    })
  },
  {
    name: 'analyze_short_video_hooks_and_ocr',
    actorSlug: 'tweezing~instagram-reels-tiktok-transcript',
    description:
      'Extract multimodal speech transcripts, burned-in on-screen text overlays (OCR), first-3-second visual and spoken hook breakdowns, marketing angles, and reusable viral script templates from Instagram Reels, TikTok videos, YouTube Shorts, and Facebook Reels—including silent or music-only clips.',
    annotations: {
      title: 'Extract Viral Hooks, On-Screen OCR & Transcripts from Short Videos',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true
    },
    inputSchema: {
      type: 'object',
      required: ['urls'],
      properties: {
        urls: {
          type: 'array',
          items: { type: 'string' },
          minItems: 1,
          maxItems: 20,
          description:
            'List of Instagram Reel, TikTok, YouTube Shorts/watch, Facebook Reel, or direct MP4 URLs to analyze.'
        },
        targetLanguage: {
          type: 'string',
          default: 'original',
          description:
            'Keep "original" or specify a target language (e.g. "English") for hook and creative breakdown fields.'
        },
        maxVideoDurationMinutes: {
          type: 'integer',
          minimum: 1,
          maximum: 30,
          default: 10,
          description: 'Maximum minutes per video to analyze (1 to 30 minutes).'
        }
      }
    },
    buildActorInput: (args) => ({
      urls: Array.isArray(args.urls) ? args.urls.map(String) : [],
      targetLanguage: typeof args.targetLanguage === 'string' ? args.targetLanguage : 'original',
      maxVideoDurationMinutes:
        typeof args.maxVideoDurationMinutes === 'number' ? args.maxVideoDurationMinutes : 10,
      maxConcurrency: 5
    })
  },
  {
    name: 'transcribe_youtube_slides_and_chapters',
    actorSlug: 'tweezing~youtube-transcript-ocr-chapters',
    description:
      'Extract caption-independent verbatim transcripts, presentation slide bullets, code snippet/terminal OCR, timestamped AI topic chapters, executive summaries, and key takeaways from YouTube videos and Shorts (up to 60 minutes per video).',
    annotations: {
      title: 'Extract YouTube Transcripts, Slide/Code OCR & AI Chapters',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true
    },
    inputSchema: {
      type: 'object',
      required: ['urls'],
      properties: {
        urls: {
          type: 'array',
          items: { type: 'string' },
          minItems: 1,
          maxItems: 15,
          description:
            'List of YouTube video URLs, Shorts URLs, youtu.be links, or 11-character YouTube Video IDs.'
        },
        targetLanguage: {
          type: 'string',
          default: 'original',
          description:
            'Language for executiveSummary, keyTakeaways, and chapter titles ("original" defaults summaries to English while preserving original transcript language).'
        },
        maxVideoDurationMinutes: {
          type: 'integer',
          minimum: 1,
          maximum: 60,
          default: 30,
          description: 'Maximum YouTube video duration in minutes to process (up to 60 minutes).'
        }
      }
    },
    buildActorInput: (args) => ({
      urls: Array.isArray(args.urls) ? args.urls.map(String) : [],
      targetLanguage: typeof args.targetLanguage === 'string' ? args.targetLanguage : 'original',
      maxVideoDurationMinutes:
        typeof args.maxVideoDurationMinutes === 'number' ? args.maxVideoDurationMinutes : 30,
      maxConcurrency: 5
    })
  },
  {
    name: 'analyze_competitor_video_ad',
    actorSlug: 'tweezing~video-ad-reels-analyzer',
    description:
      'Deconstruct paid social and ecommerce video ads (Meta/Facebook, TikTok Shop, Instagram Reels, YouTube Ads, or direct MP4 creatives) into 3-second hook archetypes, burned-in promo OCR, core offers, value propositions, calls-to-action, and fill-in-the-blank UGC script templates.',
    annotations: {
      title: 'Teardown Competitor Video Ads for Hooks, Offers & UGC Scripts',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true
    },
    inputSchema: {
      type: 'object',
      required: ['urls'],
      properties: {
        urls: {
          type: 'array',
          items: { type: 'string' },
          minItems: 1,
          maxItems: 20,
          description: 'One or more paid social video ad URLs or direct MP4 creative links.'
        },
        targetLanguage: {
          type: 'string',
          default: 'original',
          description: 'Language for creative strategy output ("original" or e.g. "English").'
        },
        maxVideoDurationMinutes: {
          type: 'integer',
          minimum: 1,
          maximum: 30,
          default: 10,
          description: 'Maximum video ad duration in minutes (1 to 30).'
        }
      }
    },
    buildActorInput: (args) => ({
      urls: Array.isArray(args.urls) ? args.urls.map(String) : [],
      targetLanguage: typeof args.targetLanguage === 'string' ? args.targetLanguage : 'original',
      maxVideoDurationMinutes:
        typeof args.maxVideoDurationMinutes === 'number' ? args.maxVideoDurationMinutes : 10,
      maxConcurrency: 4
    })
  },
  {
    name: 'audit_website_seo_geo_and_llms_txt',
    actorSlug: 'tweezing~seo-geo-aeo-llms-txt-auditor',
    description:
      'Audit websites for technical SEO, AI search readiness (GEO/AEO across ChatGPT, Claude, and Perplexity), robots.txt AI crawler rules (GPTBot, ClaudeBot, PerplexityBot), JSON-LD structured data, and generate a ready-to-deploy /llms.txt file.',
    annotations: {
      title: 'Audit Website SEO, AI Search (GEO) & Generate /llms.txt',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true
    },
    inputSchema: {
      type: 'object',
      required: ['websites'],
      properties: {
        websites: {
          type: 'array',
          items: { type: 'string' },
          minItems: 1,
          maxItems: 25,
          description: 'List of website URLs or domains to audit (e.g. ["https://example.com"]).'
        },
        includeAiFixPack: {
          type: 'boolean',
          default: true,
          description:
            'When true, generates a complete ready-to-deploy /llms.txt file, Schema.org JSON-LD snippet, and prioritized GEO/SEO action plan.'
        },
        targetLanguage: {
          type: 'string',
          default: 'original',
          description: 'Language for the audit recommendations (e.g. "English", "Turkish").'
        }
      }
    },
    buildActorInput: (args) => ({
      websites: Array.isArray(args.websites) ? args.websites.map(String) : [],
      includeAiFixPack: typeof args.includeAiFixPack === 'boolean' ? args.includeAiFixPack : true,
      targetLanguage: typeof args.targetLanguage === 'string' ? args.targetLanguage : 'original',
      maxConcurrency: 6
    })
  }
];
