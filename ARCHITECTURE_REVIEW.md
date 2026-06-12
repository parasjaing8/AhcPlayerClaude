# AHC Player — Architecture Review
Phase 0 deliverable. Reviewed against 5 spec documents.

---

## Existing Codebase: CubieTV (`artifacts/cubietv/`)

CubieTV is a UI scaffold/prototype built with Expo. It demonstrates TV navigation patterns and VLC playback but has no real data layer, no metadata pipeline, and several direct conflicts with the AHC Player spec.

---

## Gap Analysis

| Concern | CubieTV State | Spec Requirement | Verdict |
|---|---|---|---|
| Navigation framework | Expo Router (file-based) | React Navigation (stack) | **CONFLICT** |
| State management | useState/useRef only | Zustand stores | **MISSING** |
| Database | None (AsyncStorage) | SQLite + repository pattern | **MISSING** |
| Key-value storage | AsyncStorage | MMKV | **CONFLICT** |
| Image caching | expo-image | react-native-fast-image | **CONFLICT** |
| Networking | fetch() | Axios with interceptors | **MISSING** |
| Background tasks | None | react-native-background-actions | **MISSING** |
| Credential storage | Plain text in AsyncStorage | react-native-keychain | **SECURITY GAP** |
| Media data | Hardcoded fakeData.ts | SQLite from real scan | **MISSING** |
| SMB provider | Mock + AhcClient URL builder | Full SMBProvider class | **INCOMPLETE** |
| Metadata (TMDB) | None | Full metadata pipeline | **MISSING** |
| Subtitle system | None | OpenSubtitles + cache | **MISSING** |
| Search | In-memory filter on fake data | SQLite FTS | **MISSING** |
| Continue Watching | None | SQLite + 10s autosave | **MISSING** |
| Series detection | None | S01E01 parsing + hierarchy | **MISSING** |
| Family Videos | Not categorized | Separate section + thumbnails | **MISSING** |
| Source health | None | ONLINE/OFFLINE/DEGRADED | **MISSING** |
| Thumbnail generation | None (colored placeholders) | TMDB poster + frame extraction | **MISSING** |
| Accent color | `#E50914` (Netflix red) | `#7C4DFF` (purple) | **CONFLICT** |

---

## Technical Conflicts (Breaking)

### 1. Expo Router vs React Navigation
CubieTV uses Expo Router (`app/` directory, file-based routes). The spec requires React Navigation with a stack navigator. These are architecturally incompatible — Expo Router wraps React Navigation but adds its own URL-based routing layer that interferes with TV D-pad back navigation. The new app must use React Navigation directly.

### 2. AsyncStorage vs MMKV
AsyncStorage is async-only (no synchronous reads), bridge-based, and slow. MMKV is synchronous, JSI-based, and 10x faster. The spec explicitly requires MMKV. All settings, credentials metadata must use MMKV.

### 3. expo-image vs react-native-fast-image
`expo-image` is Expo-specific and uses Expo's image caching infrastructure. `react-native-fast-image` is the spec requirement and integrates with native image memory management needed for poster-heavy TV UIs.

---

## Security Gap

CubieTV stores SMB credentials (username/password) as plain text in AsyncStorage. The spec requires `react-native-keychain` for encrypted credential storage. This is a hard requirement — must be implemented in Phase 3 before any SMB credentials are ever written.

---

## What CubieTV Proved (Reusable Patterns)

These patterns are battle-tested on Fire TV and must be carried over exactly:

### TV Focus Pattern (Critical)
`Pressable`'s `({ focused })` callback is broken in React Native New Architecture. The only working pattern:
```tsx
const [isFocused, setFocused] = useState(false);
const scale = useRef(new Animated.Value(1)).current;
<Pressable
  onFocus={() => { setFocused(true); Animated.spring(scale, { toValue: 1.05, useNativeDriver: true, speed: 60, bounciness: 0 }).start(); }}
  onBlur={() => { setFocused(false); Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 60, bounciness: 0 }).start(); }}
>
```
Module-level component required — never inline.

### VLC Import Pattern
```tsx
const { VLCPlayer } = require('react-native-vlc-media-player');
```

### BackHandler
Every screen must register BackHandler on mount, remove on unmount.

### hasTVPreferredFocus
First interactive element on every screen needs `hasTVPreferredFocus={true}`.

### PlayerOverlay
CtrlBtn pattern (Animated.View wrapper around Pressable) + seek buttons structure is solid.

### buildPlayUrl()
URL construction logic for SMB/FTP/HTTP streams in `services/AhcClient.ts` is reusable as the foundation of SMBProvider's `streamUrl()` method.

---

## Architecture Decision: New Build

**Decision: Fresh build at `ahc_player/` using React Native CLI bare (0.86).**

Rationale:
- Navigation framework conflict requires removing Expo Router, which touches every file
- Database layer is net-new with zero equivalent in CubieTV
- State management (5 Zustand stores) is net-new
- Metadata + subtitle pipeline is net-new
- CubieTV remains intact as reference implementation

---

## SQLite Library Decision

**Chosen: `react-native-sqlite-storage` (Phase 4)**

`@op-engineering/op-sqlite` v8 has CMake/NDK build issues with RN 0.86. Will evaluate upgrading once the library stabilizes. `react-native-sqlite-storage` requires a jcenter workaround — need to patch its build.gradle to replace jcenter() with mavenCentral().

---

## Risk Register

| Risk | Severity | Mitigation |
|---|---|---|
| react-native-vlc-media-player build failures on Fire TV | High | Pin to 1.0.98 (same as CubieTV, proven); test early in Phase 8 |
| SQLite library compatibility | Medium | Patch build.gradle jcenter→mavenCentral in Phase 4 |
| SMB streaming latency on home network | Medium | Buffer size tuning in VLC options |
| TMDB rate limiting during initial scan | Low | Queue + delay between requests |
| react-native-background-actions battery restrictions | Medium | Test with foreground service notification |
