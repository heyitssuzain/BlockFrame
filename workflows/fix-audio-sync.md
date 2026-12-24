# Workflow: Fix Audio Synchronization

Reference: [../references/audio-mixing.md](../references/audio-mixing.md).

## Steps
1. Inspect exact stream durations via `ffprobe` for both video and audio streams.
2. Confirm every input stem uses **48000 Hz** sample rate (mixed 44.1/48 kHz causes progressive drift).
3. If audio leads or lags globally, measure offset in milliseconds and adjust `adelay` or `-itsoffset` cleanly.
4. Re-run RMS envelope extraction if any dialogue clip timing changed so lip decals stay locked.
5. Shift matching SRT/VTT cue timestamps by the identical offset delta.
6. Re-validate with `npx tsx scripts/validate-audio.ts` and `npx tsx scripts/validate-render.ts`.
