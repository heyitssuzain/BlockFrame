#!/usr/bin/env node
import { getEnvSecretStatus, loadRuntimeConfig } from '../core/config.js';
import type { QualityTier } from '../core/types.js';
import { isFfmpegAvailable, isRemotionInstalled } from '../engine/render/renderEngine.js';
import { runProjectQa } from '../engine/qa/qaEngine.js';
import {
  buildProjectAudio,
  buildProjectSubtitles,
  createProjectFromPrompt,
  loadProject,
  renderProjectPipeline,
} from '../orchestrator/projectOrchestrator.js';
import { startPreviewServer } from '../preview/previewServer.js';

function usage(): void {
  console.log(`BLOCKFRAME Ultimate CLI v2.0.0
Usage:
  blockframe doctor
  blockframe create "<prompt>" [--out projects] [--duration 42] [--rig R6|R15] [--aspect 9:16|16:9|1:1]
  blockframe validate <project.json>
  blockframe build-audio <project.json> [--tts local-guide|local-sapi|imported|openai|elevenlabs]
  blockframe build-subtitles <project.json>
  blockframe render <project.json> [--quality draft|preview|high|final] [--resolution WxH] [--resume] [--max-frames N] [--out final.mp4]
  blockframe qa <project.json> [--mp4 renders/final.mp4]
  blockframe preview <project.json> [--port 4310]
`);
}

function getArg(args: string[], flag: string): string | undefined {
  const idx = args.indexOf(flag);
  if (idx === -1) return undefined;
  return args[idx + 1];
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const cmd = args[0];

  if (!cmd || cmd === '--help' || cmd === '-h') {
    usage();
    return;
  }

  switch (cmd) {
    case 'doctor': {
      const cfg = loadRuntimeConfig();
      const secrets = getEnvSecretStatus();
      console.log(
        JSON.stringify(
          {
            node: process.version,
            platform: process.platform,
            ffmpeg: isFfmpegAvailable(),
            remotionInstalled: isRemotionInstalled(),
            chromeExecutable: cfg.chromePath,
            ttsProvider: cfg.ttsProvider,
            aiProvider: cfg.aiProvider,
            envKeysPresent: secrets,
          },
          null,
          2
        )
      );
      break;
    }

    case 'create': {
      const prompt = args[1];
      if (!prompt) throw new Error('Prompt text is required.');
      const outDir = getArg(args, '--out') ?? 'projects';
      const durationSec = getArg(args, '--duration') ? Number(getArg(args, '--duration')) : 42;
      const rig = (getArg(args, '--rig') ?? 'R6') as 'R6' | 'R15';
      const aspectRatio = (getArg(args, '--aspect') ?? '9:16') as '9:16' | '16:9' | '1:1';
      const loaded = createProjectFromPrompt({ prompt, outDir, durationSec, rigDefault: rig, aspectRatio });
      console.log(`Created project: ${loaded.projectPath}`);
      break;
    }

    case 'validate':
    case 'qa': {
      const projectPath = args[1];
      if (!projectPath) throw new Error('project.json path required.');
      const loaded = loadProject(projectPath);
      const mp4Path = getArg(args, '--mp4');
      const report = runProjectQa(loaded, { mp4Path });
      console.log(JSON.stringify(report, null, 2));
      if (!report.passed) process.exit(1);
      break;
    }

    case 'build-audio': {
      const projectPath = args[1];
      if (!projectPath) throw new Error('project.json path required.');
      const loaded = loadProject(projectPath);
      const res = await buildProjectAudio(loaded, { ttsProvider: getArg(args, '--tts') });
      console.log(JSON.stringify(res, null, 2));
      break;
    }

    case 'build-subtitles': {
      const projectPath = args[1];
      if (!projectPath) throw new Error('project.json path required.');
      const loaded = loadProject(projectPath);
      const res = buildProjectSubtitles(loaded);
      console.log(JSON.stringify({ cues: res.cues.length, srtPath: res.srtPath, vttPath: res.vttPath }, null, 2));
      break;
    }

    case 'render': {
      const projectPath = args[1];
      if (!projectPath) throw new Error('project.json path required.');
      const quality = (getArg(args, '--quality') ?? 'preview') as QualityTier;
      const resolution = getArg(args, '--resolution');
      const resume = args.includes('--resume');
      const maxFrames = getArg(args, '--max-frames') ? Number(getArg(args, '--max-frames')) : undefined;
      const outputFileName = getArg(args, '--out');
      const ttsProvider = getArg(args, '--tts');
      const { renderResult, qaReport } = await renderProjectPipeline(projectPath, {
        quality,
        resolution,
        resume,
        maxFrames,
        outputFileName,
        ttsProvider,
        onProgress: (f, total) => console.log(`[render] frame ${f}/${total}`),
      });
      console.log(JSON.stringify({ render: renderResult, qaPassed: qaReport.passed }, null, 2));
      if (!renderResult.validation.passed || !qaReport.passed) process.exit(1);
      break;
    }

    case 'preview': {
      const projectPath = args[1];
      if (!projectPath) throw new Error('project.json path required.');
      const port = Number(getArg(args, '--port') ?? 4310);
      const srv = await startPreviewServer(projectPath, port);
      console.log(`BLOCKFRAME Preview Studio running at ${srv.url}`);
      break;
    }

    default:
      usage();
      throw new Error(`Unknown command: ${cmd}`);
  }
}

main().catch((err) => {
  console.error(`[blockframe] ERROR: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
