import http from 'http';
import { spawn } from 'child_process';
import { AudioTrackInfo, MediaTracksResponse } from '../../shared/types';

const UNSUPPORTED_AUDIO_CODECS = new Set([
  'ac3',
  'eac3',
  'dts',
  'dca',
  'truehd',
  'mlp',
  'wmav1',
  'wmav2',
  'wmapro',
  'pcm_bluray',
  'pcm_dvd',
]);

const LANGUAGE_LABELS: Record<string, string> = {
  eng: 'English',
  en: 'English',
  hin: 'Hindi',
  hi: 'Hindi',
  tam: 'Tamil',
  ta: 'Tamil',
  tel: 'Telugu',
  te: 'Telugu',
  mal: 'Malayalam',
  ml: 'Malayalam',
  kan: 'Kannada',
  kn: 'Kannada',
  ben: 'Bengali',
  bn: 'Bengali',
  mar: 'Marathi',
  mr: 'Marathi',
  guj: 'Gujarati',
  gu: 'Gujarati',
  pan: 'Punjabi',
  pa: 'Punjabi',
  urd: 'Urdu',
  ur: 'Urdu',
  jpn: 'Japanese',
  ja: 'Japanese',
  kor: 'Korean',
  ko: 'Korean',
  chi: 'Chinese',
  zho: 'Chinese',
  zh: 'Chinese',
  spa: 'Spanish',
  es: 'Spanish',
  fra: 'French',
  fre: 'French',
  fr: 'French',
  deu: 'German',
  ger: 'German',
  de: 'German',
  ita: 'Italian',
  it: 'Italian',
  por: 'Portuguese',
  pt: 'Portuguese',
  rus: 'Russian',
  ru: 'Russian',
  ara: 'Arabic',
  ar: 'Arabic',
  tur: 'Turkish',
  tr: 'Turkish',
  tha: 'Thai',
  th: 'Thai',
  vie: 'Vietnamese',
  vi: 'Vietnamese',
  ind: 'Indonesian',
  id: 'Indonesian',
  und: 'Unknown',
};

function formatLanguageName(lang?: string): string | undefined {
  if (!lang) return undefined;
  const key = lang.trim().toLowerCase();
  if (!key) return undefined;
  return LANGUAGE_LABELS[key] || lang.toUpperCase();
}

function buildTrackLabel(audioIndex: number, title?: string, language?: string): string {
  const cleanTitle = title?.trim();
  const langName = formatLanguageName(language);

  if (cleanTitle && langName && !cleanTitle.toLowerCase().includes(langName.toLowerCase()) && langName !== 'Unknown') {
    return `${langName} — ${cleanTitle}`;
  }
  if (cleanTitle) return cleanTitle;
  if (langName && langName !== 'Unknown') return langName;
  return `Track ${audioIndex + 1}`;
}

function formatChannelLayout(channels: number, rawLayout?: string): string | undefined {
  if (rawLayout) {
    return rawLayout.replace(/\(side\)/gi, '').trim();
  }
  if (channels === 1) return 'mono';
  if (channels === 2) return 'stereo';
  if (channels === 6) return '5.1';
  if (channels === 8) return '7.1';
  if (channels > 0) return `${channels}ch`;
  return undefined;
}

interface FfprobeStream {
  index?: number;
  codec_name?: string;
  channels?: number;
  channel_layout?: string;
  disposition?: {
    default?: number;
  };
  tags?: {
    language?: string;
    title?: string;
    LANGUAGE?: string;
    TITLE?: string;
  };
}

/**
 * Inspect audio streams inside a media file using ffprobe.
 * Gracefully returns { available: false, tracks: [] } if ffprobe is not installed.
 */
export function probeAudioTracks(filePath: string): Promise<MediaTracksResponse> {
  return new Promise((resolve) => {
    const args = [
      '-v', 'error',
      '-select_streams', 'a',
      '-show_entries', 'stream=index,codec_name,channels,channel_layout:stream_disposition=default:stream_tags=language,title',
      '-of', 'json',
      filePath,
    ];

    let stdout = '';
    let stderr = '';
    let settled = false;

    const finish = (result: MediaTracksResponse) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(result);
    };

    const proc = spawn('ffprobe', args, { windowsHide: true });

    const timer = setTimeout(() => {
      try {
        proc.kill();
      } catch {
        // ignore
      }
      finish({ available: false, tracks: [], error: 'ffprobe timed out' });
    }, 10000);

    proc.stdout.on('data', (chunk: Buffer) => {
      stdout += chunk.toString('utf8');
    });

    proc.stderr.on('data', (chunk: Buffer) => {
      stderr += chunk.toString('utf8');
    });

    proc.on('error', (err: NodeJS.ErrnoException) => {
      if (err.code === 'ENOENT') {
        finish({ available: false, tracks: [], error: 'ffprobe not installed' });
      } else {
        finish({ available: false, tracks: [], error: err.message });
      }
    });

    proc.on('close', (code) => {
      if (code !== 0) {
        finish({
          available: true,
          tracks: [],
          error: stderr.trim() || `ffprobe exited with code ${code}`,
        });
        return;
      }

      try {
        const parsed = JSON.parse(stdout) as { streams?: FfprobeStream[] };
        const streams = Array.isArray(parsed.streams) ? parsed.streams : [];

        const tracks: AudioTrackInfo[] = streams.map((stream, audioIndex) => {
          const codec = (stream.codec_name || 'unknown').toLowerCase();
          const language = stream.tags?.language || stream.tags?.LANGUAGE;
          const title = stream.tags?.title || stream.tags?.TITLE;
          const channels = typeof stream.channels === 'number' ? stream.channels : 0;

          return {
            audioIndex,
            streamIndex: typeof stream.index === 'number' ? stream.index : audioIndex,
            label: buildTrackLabel(audioIndex, title, language),
            language: formatLanguageName(language),
            title: title?.trim() || undefined,
            codec,
            channels,
            channelLayout: formatChannelLayout(channels, stream.channel_layout),
            isDefault: stream.disposition?.default === 1,
            browserCompatible: !UNSUPPORTED_AUDIO_CODECS.has(codec),
          };
        });

        finish({ available: true, tracks });
      } catch {
        finish({ available: true, tracks: [], error: 'Failed to parse ffprobe output' });
      }
    });
  });
}

/**
 * Stream a specific audio track from a media file as MP3 using ffmpeg.
 * Kills the ffmpeg process immediately when the client disconnects.
 */
export function streamAudioTrack(
  filePath: string,
  trackIndex: number,
  startSeconds: number,
  req: http.IncomingMessage,
  res: http.ServerResponse
): void {
  const safeStart = Number.isFinite(startSeconds) && startSeconds > 0 ? startSeconds : 0;
  const safeTrack = Number.isInteger(trackIndex) && trackIndex >= 0 ? trackIndex : 0;

  const args = ['-hide_banner', '-loglevel', 'error'];
  if (safeStart > 0.05) {
    args.push('-ss', safeStart.toFixed(3));
  }
  args.push(
    '-i', filePath,
    '-map', `0:a:${safeTrack}`,
    '-vn', '-sn', '-dn',
    '-ac', '2',
    '-ar', '48000',
    '-c:a', 'libmp3lame',
    '-b:a', '192k',
    '-f', 'mp3',
    'pipe:1'
  );

  const proc = spawn('ffmpeg', args, { windowsHide: true });
  let stderr = '';
  let killed = false;
  let headersSent = false;

  const cleanup = () => {
    if (killed) return;
    killed = true;
    try {
      proc.kill();
    } catch {
      // ignore
    }
  };

  req.on('close', () => {
    if (!res.writableEnded) {
      cleanup();
    }
  });

  res.on('close', cleanup);

  proc.stderr.on('data', (chunk: Buffer) => {
    if (stderr.length < 4096) {
      stderr += chunk.toString('utf8');
    }
  });

  proc.stdout.once('data', (firstChunk: Buffer) => {
    if (res.writableEnded || res.destroyed) {
      cleanup();
      return;
    }

    headersSent = true;
    res.writeHead(200, {
      'Content-Type': 'audio/mpeg',
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'Transfer-Encoding': 'chunked',
      'X-Audio-Start': safeStart.toFixed(3),
      'X-Audio-Track': String(safeTrack),
    });

    res.write(firstChunk);
    proc.stdout.pipe(res);
  });

  proc.stdout.on('error', () => {
    cleanup();
  });

  proc.on('error', (err: NodeJS.ErrnoException) => {
    cleanup();
    if (!headersSent && !res.headersSent) {
      const status = err.code === 'ENOENT' ? 503 : 500;
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          error: err.code === 'ENOENT' ? 'ffmpeg is not installed on the server' : err.message,
        })
      );
    } else if (!res.writableEnded) {
      res.end();
    }
  });

  proc.on('close', (code) => {
    if (!headersSent && !res.headersSent) {
      res.writeHead(code === 0 ? 404 : 500, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          error: stderr.trim() || 'Audio track unavailable',
        })
      );
    } else if (!res.writableEnded) {
      res.end();
    }
  });
}
