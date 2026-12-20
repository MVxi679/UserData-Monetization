# User Data Monetization — Futuristic 3D Cinematic Experience

## What Was Built

A self-contained, zero-dependency **1920×1080 16:9 real-time 3D animated web presentation** featuring:
- **10 continuous 3D cinematic scenes** rendered at 60 FPS on an internal `1920×1080` HTML5 Canvas with custom perspective projection, volumetric light beams, glassmorphic holographic interfaces, parallax cityscapes, particle fields, and smooth camera-linked transitions.
- **Procedural cinematic sound design & ambient synth score** via the Web Audio API (`audio.js`) — deep sub-bass drone, breathing LFO filter, mood-shifting cyberpunk pulse, transition whooshes, and lens-zoom aperture impacts. Zero external audio files needed.
- **Optional live narration** via the browser's built-in Web Speech API (click **Start With Narration** or press `V`).
- **Built-in 1080p 30 FPS video exporter** (`● REC VIDEO` button) using native `canvas.captureStream(30)` + `MediaRecorder` to download `user-data-monetization-3d-1080p.webm`.

## Environment Limitations (Transparent Disclosure)

This machine does not have `ffmpeg`, `blender`, `node`, or `python`/`python-pptx` installed locally, so:
- I **cannot** directly render a pre-encoded `.mp4` file or a `.pptx` PowerPoint file in this environment.
- Instead, I built a **genuine real-time 3D animated experience** with a built-in browser recorder (`● REC VIDEO` exports 1920×1080 @ 30 FPS `.webm`), which you can convert to `.mp4` in one command once FFmpeg is installed:
  ```powershell
  ffmpeg -i user-data-monetization-3d-1080p.webm -c:v libx264 -crf 18 -preset slow -pix_fmt yuv420p user-data-monetization-3d.mp4
  ```
- Note: The browser recorder captures the 3D canvas animation layer directly (excluding HTML overlays/subtitles and Web Audio). For a full screen+audio MP4 including typography and synth score, record the fullscreen tab with **OBS Studio** or Windows Game Bar (`Win + G`).

## Quick Start

1. Open [index.html](file:///C:/Users/mukes/.gemini/antigravity/scratch/user-data-monetization-3d/index.html) in **Google Chrome** or **Microsoft Edge**.
2. Click **EXPERIENCE WITH AUDIO** (or **START WITH NARRATION** for voiceover).
3. Controls:
   - `Space` — Play / Pause
   - `←` / `→` — Previous / Next Scene
   - `M` — Mute / Unmute Synth Score & SFX
   - `V` — Toggle Voiceover Narration
   - `F` — Fullscreen 16:9 Cinema Mode
   - Click the bottom timeline bar to seek anywhere

## 10-Scene Storyboard & Content Preservation Matrix

Total Runtime: **03:45 (225 seconds)**

| Scene | Time | Duration | 3D Visual Scene & Transition | Preserved Original Content |
| :--- | :--- | :--- | :--- | :--- |
| **SC-01** | 00:00 | 18s | Futuristic night city skyline, wet perspective grid, massive rotating surveillance camera & volumetric red scan cone; **zooms straight into camera lens** on exit | *User Data Monetization — The Hidden Cost of "Free"* |
| **SC-02** | 00:18 | 22s | Floating 3D glowing smartphone emitting invisible ascending data particle streams | *The Promise* (student utility app, seamless productivity), *Zero Friction* (zero cost, download and go), *The Real Price?* (what is exchanged on "Install") |
| **SC-03** | 00:40 | 24s | Rotating 3D contact sphere, pulsing GPS location radar pin, and live harmonic audio waveform feeding a central AI core | *Contact Lists*, *Location History* (24/7 tracking), *Microphone Metadata* (ambient noise & voice signatures) |
| **SC-04** | 01:04 | 24s | Towering scrolling 3D Terms of Service glass monolith firing outbound packets to the ad market | *No Explicit Consent*, *47-Page Terms of Service* (**76 hours per year**), *Sold Within Weeks* |
| **SC-05** | 01:28 | 24s | Connected glowing 3D orbital value chain with escalating neon packets | *You* (Nothing) → *App Developer* (**$0.50–$2.00 per profile**) → *Data Brokers* (**100+ companies**) → *Advertisers* (**10× more**) |
| **SC-06** | 01:52 | 20s | Cyberpunk neon corridor, backlit lone silhouette, rotating red targeting reticle | *Stalking*, *Discrimination*, *Manipulation* |
| **SC-07** | 02:12 | 24s | Tilted 3D holographic balance scale contrasting heavy *LEGAL* vs elevated *ETHICS* | *Legal Cover via ToS*, *No Opt-In Required*, *Regulatory Gaps* (GDPR enforcement slow, fines rarely sting) |
| **SC-08** | 02:36 | 24s | Futuristic 3-pillar emerald & electric blue architectural temple with rising energy scans | *Transparency*, *Consent*, *Control* — foundation of any ethical data practice |
| **SC-09** | 03:00 | 24s | Cracked graphite surface with radiant emerging 3D sprout and hopeful rising light particles | *Stronger Regulation*, *User Empowerment*, *Corporate Accountability*, *Your Choice* |
| **SC-10** | 03:24 | 25s | Converging monumental portal rings & starfield | *"If you're not paying for the product, you are the product."* — **What will you do about it?** |

## Files in This Project

- `index.html` — Widescreen 16:9 presentation shell & launch gate
- `styles.css` — Deep black/graphite theme, neon red/blue/emerald glow, glassmorphism, 3D typography reveals
- `audio.js` — Web Audio API procedural ambient score, SFX transitions, and SpeechSynthesis narrator
- `scenes.js` — Custom 3D projection engine and all 10 unique continuous cinematic scenes
- `app.js` — Timeline controller, chapter scrubber, keyboard shortcuts, and 1080p WebM video recorder
- `PRODUCTION_GUIDE.md` — This storyboard and export reference
