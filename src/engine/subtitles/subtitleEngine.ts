import fs from 'node:fs';
import path from 'node:path';
import { ensureDir } from '../../core/paths.js';
import type { SubtitleCue, SubtitleWordTiming, ValidationIssue, ValidationResult } from '../../core/types.js';

/**
 * Subtitle & Synchronized Caption Engine.
 * Supports SRT, WebVTT, word-level timing estimates, safe-zone wrapping,
 * speaker labels, and overlap/timestamp validation.
 */

export interface SubtitleStyleConfig {
  maxCharsPerLine: number;
  maxLinesPerCue: number;
  includeSpeakerLabels: boolean;
  safeZoneBottomPct: number;
  safeZoneTopPct: number;
  safeZoneSidePct: number;
  fontFamily: string;
  fontSizePct: number;
}

export const DEFAULT_SHORTS_SUBTITLE_STYLE: SubtitleStyleConfig = {
  maxCharsPerLine: 32,
  maxLinesPerCue: 2,
  includeSpeakerLabels: true,
  safeZoneBottomPct: 20,
  safeZoneTopPct: 12,
  safeZoneSidePct: 10,
  fontFamily: 'Segoe UI, Arial, sans-serif',
  fontSizePct: 4.0,
};

function pad(n: number, len = 2): string {
  return String(Math.floor(Math.max(0, n))).padStart(len, '0');
}

export function formatSrtTime(sec: number): string {
  const s = Math.max(0, sec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const whole = Math.floor(s % 60);
  const ms = Math.round((s - Math.floor(s)) * 1000);
  return `${pad(h)}:${pad(m)}:${pad(whole)},${pad(Math.min(999, ms), 3)}`;
}

export function formatVttTime(sec: number): string {
  return formatSrtTime(sec).replace(',', '.');
}

export function wrapCaptionText(text: string, maxChars = 32, maxLines = 2): string {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '';
  const lines: string[] = [];
  let current = '';

  for (const w of words) {
    if (!current) {
      current = w;
    } else if (current.length + 1 + w.length <= maxChars) {
      current += ' ' + w;
    } else {
      lines.push(current);
      current = w;
      if (lines.length === maxLines - 1) break;
    }
  }
  const usedWords = lines.join(' ').split(/\s+/).filter(Boolean).length;
  const remaining = words.slice(usedWords).join(' ');
  if (remaining) lines.push(remaining);
  return lines.slice(0, maxLines).join('\n');
}

export function estimateWordTimings(text: string, startSec: number, endSec: number): SubtitleWordTiming[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const totalDur = Math.max(0.1, endSec - startSec);
  const totalWeight = words.reduce((acc, w) => acc + Math.max(1, w.length), 0);
  let cursor = startSec;
  return words.map((word, idx) => {
    const share = (Math.max(1, word.length) / totalWeight) * totalDur;
    const wStart = Number(cursor.toFixed(3));
    const wEnd = idx === words.length - 1 ? Number(endSec.toFixed(3)) : Number((cursor + share).toFixed(3));
    cursor = wEnd;
    return { word, startSec: wStart, endSec: Math.max(wStart + 0.02, wEnd) };
  });
}

export function buildSubtitleCues(
  entries: Array<{
    startSec: number;
    endSec: number;
    speaker?: string;
    text: string;
    isNarration?: boolean;
  }>
): SubtitleCue[] {
  const sorted = [...entries].sort((a, b) => a.startSec - b.startSec);
  return sorted.map((e, i) => ({
    index: i + 1,
    startSec: Number(e.startSec.toFixed(3)),
    endSec: Number(e.endSec.toFixed(3)),
    speaker: e.speaker,
    text: e.text.trim(),
    isNarration: Boolean(e.isNarration),
    words: estimateWordTimings(e.text, e.startSec, e.endSec),
  }));
}

export function exportSrt(cues: ReadonlyArray<SubtitleCue>, style: Partial<SubtitleStyleConfig> = {}): string {
  const cfg = { ...DEFAULT_SHORTS_SUBTITLE_STYLE, ...style };
  return (
    cues
      .map((cue, idx) => {
        const prefix = cfg.includeSpeakerLabels && cue.speaker ? `${cue.speaker}: ` : '';
        const body = wrapCaptionText(`${prefix}${cue.text}`, cfg.maxCharsPerLine, cfg.maxLinesPerCue);
        return `${idx + 1}\n${formatSrtTime(cue.startSec)} --> ${formatSrtTime(cue.endSec)}\n${body}`;
      })
      .join('\n\n') + '\n'
  );
}

export function exportVtt(cues: ReadonlyArray<SubtitleCue>, style: Partial<SubtitleStyleConfig> = {}): string {
  const cfg = { ...DEFAULT_SHORTS_SUBTITLE_STYLE, ...style };
  const blocks = cues.map((cue) => {
    const tag = cfg.includeSpeakerLabels && cue.speaker ? `<v ${cue.speaker}>` : '';
    const body = wrapCaptionText(cue.text, cfg.maxCharsPerLine, cfg.maxLinesPerCue);
    return `${formatVttTime(cue.startSec)} --> ${formatVttTime(cue.endSec)}\n${tag}${body}`;
  });
  return `WEBVTT\n\n${blocks.join('\n\n')}\n`;
}

export function writeSubtitleFiles(
  cues: ReadonlyArray<SubtitleCue>,
  srtPath: string,
  vttPath: string,
  style?: Partial<SubtitleStyleConfig>
): { srtPath: string; vttPath: string } {
  ensureDir(path.dirname(path.resolve(srtPath)));
  ensureDir(path.dirname(path.resolve(vttPath)));
  fs.writeFileSync(srtPath, exportSrt(cues, style), 'utf8');
  fs.writeFileSync(vttPath, exportVtt(cues, style), 'utf8');
  return { srtPath, vttPath };
}

export function validateSubtitles(cues: ReadonlyArray<SubtitleCue>, totalDurationSec?: number): ValidationResult {
  const issues: ValidationIssue[] = [];
  if (cues.length === 0) {
    issues.push({ severity: 'warning', code: 'NO_CAPTIONS', message: 'Subtitle track contains zero cues.' });
    return { valid: true, issues };
  }

  for (let i = 0; i < cues.length; i++) {
    const c = cues[i];
    if (!c.text.trim()) {
      issues.push({ severity: 'error', code: 'EMPTY_CAPTION', message: `Cue #${c.index} has empty text.` });
    }
    if (c.startSec < 0 || c.endSec <= c.startSec) {
      issues.push({
        severity: 'error',
        code: 'INVALID_TIMESTAMP',
        message: `Cue #${c.index} has invalid timestamp range ${c.startSec}s -> ${c.endSec}s.`,
      });
    }
    if (i > 0 && c.startSec < cues[i - 1].endSec - 0.005) {
      issues.push({
        severity: 'error',
        code: 'OVERLAPPING_CAPTIONS',
        message: `Cue #${c.index} (${c.startSec}s) overlaps cue #${cues[i - 1].index} (ends ${cues[i - 1].endSec}s).`,
      });
    }
    if (totalDurationSec !== undefined && c.endSec > totalDurationSec + 0.1) {
      issues.push({
        severity: 'warning',
        code: 'CAPTION_PAST_END',
        message: `Cue #${c.index} ends at ${c.endSec}s past video duration ${totalDurationSec}s.`,
      });
    }
    const dur = c.endSec - c.startSec;
    if (dur < 0.45) {
      issues.push({
        severity: 'warning',
        code: 'SHORT_CAPTION',
        message: `Cue #${c.index} duration ${dur.toFixed(2)}s may flash too quickly.`,
      });
    }
  }

  return { valid: !issues.some((i) => i.severity === 'error'), issues };
}
