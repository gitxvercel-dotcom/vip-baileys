# Changelog

All notable changes to **`@sahan-ofc/baileys`** are documented in this file.

Releases up to and including 0.2.3 were published upstream as `@dnuzi/baileys` by DanuZz. Version 2.0.0 is the first release under the `@sahan-ofc/baileys` name.

## [Unreleased]

### Added
- `sock.htmlApp(jid, { title, html, css, js, tabs, ... })` sends an HTML/CSS/JS page as an AI-rich message. The new `buildHtmlApp()` helper returns the combined page as a string.

## [2.0.0] - 2026-12-21

### Changed
- Package renamed to **`@sahan-ofc/baileys`**, maintained by SAHAN-OFC (https://www.sahanhost.qzz.io). Library behavior is otherwise unchanged from upstream 0.2.3; the major version marks the new package identity, not an API break.
- Updated `package.json` metadata (author, homepage, repository, bugs), documentation, issue templates, security policy and contribution guide for the new name.
- Added a `NOTICE` file with attribution and a README disclaimer about WhatsApp Terms of Service risks.
- Replaced the two `@dnuzi` credit text files inside `src/` and `WAProto/` with the `NOTICE` file.
- Removed the upstream funding links.
- Startup banner rebranded to SAHAN-OFC, with a "Based on" credit line for DanuZz (`@dnuzi/baileys`) and WhiskeySockets.

### Added
- `BAILEYS_NO_BANNER=1` environment variable to silence the startup banner.

### Removed
- The hidden runtime "origin" check in `src/foundation/socket-utils.js` (`verifyRuntimeOrigin`, `sealRuntimeTag` and their scrambled strings). It threw an error from `makeWASocket` and `sendMessage` whenever the original branding in `src/index.js` or `package.json` was changed, and it attached hidden metadata to the socket. Attribution is kept in `LICENSE`, `NOTICE`, the README and the startup banner.

## [0.2.3] - 2026-12-20

### Fixed
- **VoIP relay port mapping (`3478` → `3480`)** in `src/voip/relay/WaManualRelay.js`: WhatsApp `<te2>` nodes advertise UDP port `3478`, while the Web DTLS/SCTP relay listens on UDP `3480`. Fixes `dtlsConnected: false` / 20s relay timeouts and enables live two-way audio & video streaming.
- **VoIP `<offer>` ACK error `439`** in `src/voip/signaling/signaling.js`: enforced strict child node order (`privacy → audio(8000) → audio(16000) → net → capability → destination → encopt → device-identity → video`) and corrected `CAPABILITY_OFFER` final byte (`0x07` → `0x13`).
- **VoIP LID JID preservation** in `src/voip/index.js`: `Voip.call()` now keeps `@lid` and `@s.whatsapp.net` JIDs intact instead of stripping non-digits.
- **VoIP ACK error handling** in `src/voip/call/WaCallMediaSession.js`: properly emits error, transitions call to ended, and cleans up immediately when the server rejects an offer.
- **VoIP safety timeout crash** in `src/voip/index.js`: clears the safety timer on release and immediately when `activeCall.ended` is already true.

## [0.2.2] - 2026-12-20

### Changed
- **True zero runtime dependencies**: removed `chalk` from `package.json`.

### Fixed
- Forwarded `call_video_state` (`voip_call_video_state`) and `call_inbound_video` (`voip_call_inbound_video`) in `src/voip/WaVoipCoordinator.js`.

### Added
- **VoIP Call Recorder** (`src/voip/recorder.js`): Records incoming 16 kHz PCM audio (Float32 or s16le -> MP3) and raw H.264 Annex-B video (+ AAC -> MP4 with `+faststart` and stream-copy fallback). Supports mid-call video upgrade capture, auto-finalization, and sending recordings back to WhatsApp. Exports `CallRecorder`, `float32ToPcm16`, `startRecording`, `stopRecording`, `stopAndSendRecording`, `isRecording`, `getRecording`, `getActiveRecordingIds`, `listRecordings`.
- **VoIP Controller & Auto-Responder** (`src/voip/controller.js`): Modes (`'both' | 'audio' | 'video' | 'reject' | 'ignore'`), caller blocklist, answer delay, max duration safety timer, auto-recording, loop playback, call history ring buffer, and call statistics. Exports `VoipController`, `createVoipController`.
- Added normalized control & recording methods on `Voip` and `VoipCall`: `call.record()`, `call.stopRecording()`, `call.stopAndSendRecording()`, `voip.startRecording()`, `voip.stopRecording()`, `voip.stopAndSendRecording()`, `voip.listRecordings()`, `voip.createController()`, `voip.setMuted()`, `voip.setHandRaised()`, `voip.setVideoEnabled()`, `voip.setScreenShare()`, `voip.sendReaction()`, `voip.loadAudio()`, `voip.loadVideo()`, `voip.getActiveCalls()`.

## [0.2.1] - 2026-12-19

### Fixed
- **Incoming `<status>` stanza handling (`CB:status`)** in `src/socket/messages-recv.js`: encrypted status packets from `status@broadcast` or groups are now processed properly instead of dropped, and non-readable status packets are cleanly acknowledged.

### Added
- **Status Seen & Status React** (`src/utils/status.js`):
  - `isStatusMessage`, `resolveStatusParticipant`, `markStatusSeen`, `reactToStatus`, `createAutoStatusHandler`.
  - Socket helpers: `sock.isStatusMessage`, `sock.markStatusSeen`, `sock.readStatus`, `sock.reactStatus`, `sock.statusReact`, `sock.enableAutoStatus`, and `sock.sendMessage('status@broadcast', { statusReact: { key, emoji } })`.
  - Socket option: `autoStatus` (default `false`).
  - Automatic LID/PN dual-route reaction delivery with `CB:ack,class:message` verification.
  - Bounded auto-status queue with TTL deduplication, random human-like delay, and parallel concurrency limit.

## [0.2.0] - 2026-12-19

### Added
- **Verified npm Provenance publishing** via GitHub Actions (`.github/workflows/publish.yml`) using `npm publish --provenance --access public` and OIDC signing (`id-token: write`).
- Complete community & repository standards: `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, `CHANGELOG.md`, Sponsor funding (`.github/FUNDING.yml`), Issue/PR templates, and Dependabot.

## [0.1.9] - 2026-12-19

### Added
- **Sticker Audio** (`src/utils/sticker-audio.js`): Send stickers with embedded audio (`audioStickerMessage` + `stickerMessage.audioMessage`). Exports `sendStickerAudio`, `patchAudioStickerProto`, `addWebpExif`, `convertImageToWebp`, `convertVideoToWebp`, `prepareStickerAudio`, `isWebpBuffer`, `isAnimatedWebp`, `webpSize`, plus `sock.sendStickerAudio()` and `sock.sendMessage(jid, { stickerAudio })`.
- **Sticker React** (`src/utils/sticker-react.js`): Stack sticker reactions via `messageAssociation` (type `11`) with JSON-safe slot serialization. Exports `sendStickerReact`, `packStickerReact`, `unpackStickerReact`, `extractStickerReactNode`, `createStickerReactStore`, plus `sock.sendStickerReact()` and `sock.sendMessage(jid, { stickerReact })`.
- **View-Once Decrypt** (`src/utils/view-once.js`): Unwrap, cache, and decrypt view-once images, videos, PTV round videos, voice notes, and text messages. Exports `decryptViewOnce`, `extractViewOnceMedia`, `isViewOnceMessage`, `createViewOnceCache`, `enableAndroidLogin`, `VIEW_ONCE_WRAPPERS`, `VIEW_ONCE_TYPES`.
- Added per-socket `androidLogin` (default `true`) and `cacheViewOnce` (default `true`, automatically `false` in `'nano'` mode) connection options.

### Removed
- Removed `checkStatusWA` (`src/utils/check-status.js`).

## [0.1.8] - 2026-12-02

### Fixed
- Resolved live WhatsApp Web version automatically (`fetchLiveWaWebVersion: true` / `getLiveWaWebVersion()`).
- Added Noise `handshakeGate` before sending pairing requests.
- Enforced Crockford Base32-valid pairing codes for reliable linking.

### Added
- Custom command styles, `'nano'` performance mode, and rainbow startup UI.

## [0.1.7] - 2026-11-28

### Added
- Built-in **O(1) Micro-Command Engine** (`createCommandEngine`, `sock.cmd()`, `sock.command()`, `sock.cases()`, `sock.match()`, `sock.loadPlugins()`, `sock.reloadCommands()`, `sock.extendContext()`, `sock.setCommandTheme()`).

## [0.1.6] - 2026-11-20

### Changed
- Version bump and runtime verification updates.

## [0.1.5] - 2026-11-18

### Fixed
- Updated WA Web version and `WIN_HYBRID` handshake.
- Preserved socket getters across wrappers.
- Restored buttons and interactive message sending.

### Added
- Resumable large media downloads.

## [0.1.4] - 2026-11-15

### Added
- WhatsApp chat theme settings (`setChatTheme`, `setChatThemeColor`, `CHAT_THEMES`).
- Stealth device targeting (`participant`, `isSecret`, `protected`).

## [0.1.3] - 2026-11-14

### Added
- Per-type auth routing (`useKeyvAuthState`).
- Advanced polls, AI Rich messages, status/stories, newsletter/channels, comments, fake quoted messages, and privacy controls.

## [0.1.1] - 2026-10-28

### Fixed
- Fixed blank video stream on answered VoIP video calls by packetizing NALUs individually.
- Optimized CPU and RAM consumption and added CommonJS require compatibility.

## [0.1.0] - 2026-10-22

### Added
- Optimized message pipeline with deduplication, request coalescing, in-memory group metadata caching, and event emitter fault isolation.
