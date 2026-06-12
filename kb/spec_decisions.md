# AHC Player — Key Spec Decisions & Constraints
Reference: all 5 spec documents v1.0

---

## Non-Negotiable Requirements

- TV-first. Every interaction must work with D-pad only. Zero touch assumptions.
- Playback is sacred. UI must never block playback.
- Local-first. App must be functional offline (cached metadata, cached subtitles, watch history).
- No file paths exposed to user. Never show `Interstellar.2014.1080p.mkv`. Show `Interstellar (2014)`.
- No backend. No cloud. No user accounts. Phase 1.

---

## Design System

```
Primary BG:    #0B0B0F
Secondary BG:  #12131A
Card BG:       #1A1C24
Accent:        #7C4DFF
Accent Hover:  #9575FF
Success:       #34C759
Warning:       #FFB020
Error:         #FF453A
Text:          #FFFFFF
Text Sec:      #B0B3C0
Text Muted:    #7D8295

Font: Inter (fallback system)
Heading: 40/32px | Section: 24px | Card title: 18px | Body: 16px | Caption: 14px

Safe margins: 64px L/R, 48px T/B
Target: 1920x1080

Focus state: scale 1.05x, 3px accent border, soft glow
Sidebar: 80px collapsed, 320px expanded
Card aspect: movies 2:3, family landscape
```

---

## Navigation Structure

```
Sidebar (always visible, 80px collapsed)
  ├── Home
  ├── Movies
  ├── Series
  ├── Family Videos
  ├── History
  ├── Search
  └── Settings
```

First launch → SourceSetup (if no source configured) → Home

---

## Home Screen Order

1. Continue Watching (only if items exist)
2. Recently Added
3. Movies
4. Series
5. Family Videos

---

## Media Classification Rules

Movie: filename matches `{Title}.{Year}.*.{ext}` → parsed by filenameParser
Series episode: filename matches `S[0-9]+E[0-9]+` or `[0-9]+x[0-9]+` → parsed as series
Family Video: anything else

---

## Playback Behavior

- Full-screen video on launch, no controls
- Press OK → overlay (fades out after 5s)
- Overlay: Rewind 10s, Play/Pause, Forward 10s, Audio, Subtitles, Speed
- Position saved every 10s
- Resume prompt if position > 30s

---

## Source Provider Interface

```ts
interface MediaSourceProvider {
  initialize(): Promise<void>
  connect(): Promise<void>
  disconnect(): Promise<void>
  healthCheck(): Promise<SourceHealth>  // ONLINE | OFFLINE | DEGRADED
  scan(path?: string): Promise<FileEntry[]>
  listFiles(path: string): Promise<FileEntry[]>
  streamUrl(filepath: string): string
}
```

Phase 1: SMBProvider via HTTP bridge to AiHomeCloud FastAPI.

---

## Database Notes

- UI never accesses SQLite directly. Always via repositories.
- Passwords never stored in DB. Keychain identifier stored instead.
- FTS index on title + filename for <100ms search.
- Cache metadata forever.

---

## Performance Hard Targets

- Cold start: <2s | Resume: <1s | Buffer: <3s | Navigation: <100ms | Search: <100ms

---

## Build Commands

```bash
# Note: Always use Node 22 — Node 25 breaks react-native CLI
PATH=/opt/homebrew/opt/node@22/bin:$PATH npm <command>

# Debug build
cd android && ./gradlew assembleDebug
# APK: android/app/build/outputs/apk/debug/app-debug.apk

# Deploy to Fire TV
adb connect 192.168.0.62:5555
adb install android/app/build/outputs/apk/debug/app-debug.apk
```

---

## Known Build Issues

- Node v25 incompatible with react-native CLI → always use node@22
- react-native-fast-image has stale React 19 peer dep → install with --legacy-peer-deps
- VLC requires minSdkVersion 26 (set in android/build.gradle)
- react-native-sqlite-storage uses jcenter() → patch its build.gradle in Phase 4
- @op-engineering/op-sqlite v8 CMake issues with RN 0.86 → deferred

---

## Future Extension Points (Do NOT implement in v1)

AiHomeCloud API, Voice search, Recommendations, Multi-user profiles, Cloud sync, Casting
