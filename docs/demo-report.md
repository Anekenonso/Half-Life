# Half-Life demo video — build report

## Deliverables

| File | Description |
| --- | --- |
| `docs/img/demo.mp4` | Final walkthrough video (1920x1080, h264 + AAC, ~2:56, ≤ 3:00) |
| `docs/img/demo.srt` | Burned-in caption timings (15 cues) |
| `README.md` | Demo MP4 link updated (~2:56 instead of the stale "10s" label) |

Working copies (outside the repo): `/c/tmp/demo-prod/final.mp4`, `/c/tmp/demo-prod/captions.srt`.

## Video spec

- Duration: 00:02:56 (176 s) — within the ~2:50 target and under the 3:00 max.
- Resolution: 1920x1080, 25 fps, yuv420p, H.264 (libx264, veryfast).
- Audio: AAC, 24 kHz, mono (gTTS narration, ~176 s, trimmed to video length via `-shortest`).
- Captions: SRT cues burned in with the `subtitles` filter (verified the filter draws for the active cue).

## Scene structure (concatenated 6 scenes, durations 36/50/26/34/25/5 s)

1. Opening (0:00–0:36) — landing, live app
2. Dashboard (0:36–1:26) — survival stats, KM curve, presets
3. Methodology (1:26–1:52) — alive/dead rules, censoring, graduations
4. Early-Signal (1:52–2:26) — tercile comparison, High/Low ratio
5. Wallet (2:26–2:51) — demo wallet, alive/dead, conditional odds
6. Closing (2:51–2:56) — links

## Data integrity

All stats in the narration and captions were taken from the live app / API and match the verified values: 1805 tracked tokens, 5 launchpads, 60-minute entry cap; 24h survival 48.0% (CI 45.6–50.4%), median life 7.7h, 26.8% graduated; early-signal terciles Low 34.5% / Mid 56.5% / High 52.9% (High ≈ 1.5× Low); demo wallet holds 5 tokens (2 alive, 3 dead), one alive token with 41.7% conditional 24h odds.

## Notes

- The SRT at `/c/tmp/demo-prod/captions.srt` was regenerated into a valid subtitle format (index + `-->`) before burning; the previous file was unparseable by ffmpeg.
- `docs/img/demo.mp4` previously held an older, shorter (~104 s) cut with different caption text; it was replaced by the final assembled video.
