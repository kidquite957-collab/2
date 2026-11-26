# OPERATION SHADOW — standalone advanced prototype

Independent from the earlier project. No old files or repository are modified.

## Files
- `index.html`
- `style.css`
- `app.js`

## Run locally
Use a local web server because the game imports Three.js as an ES module:
```bash
python -m http.server 8000
```
Open `http://localhost:8000`. Internet access is needed for the Three.js CDN and Google Fonts.

## Included in this prototype
- 3D base environment, Agent Owen, third-person camera and mobile joystick
- Guard AI states: patrol, investigate noises, detect/ pursue the player, attack, search, and be neutralized
- Pistol and assault rifle with magazine/reserve ammo, reload, fire-rate differences and raycast hits
- Recon drone deployment, drone camera mode and altitude controls
- Mission 01 objective and local completed-file archive
- Satellite tactical overlay, gear panel, pause/resume
- Audio Lab: import/play audio; select a video and attempt real-time audio-track capture using `captureStream()` and `MediaRecorder`

## Honest technical limits
This is a playable prototype, not a finished commercial 3D game. Audio extraction from video is browser-dependent: the browser must expose a capturable audio track and support `captureStream`/`MediaRecorder`; DRM-protected streams and unsupported codecs will not work. The Audio Lab currently captures audio while the video plays rather than magically extracting every codec/container offline. Audio library persistence, full 3D interiors, cover-aware pathfinding, advanced animations, multiplayer, mission 02/03 implementation, and production-grade combat balance remain future work. Guard vision and damage are intentionally simplified.
