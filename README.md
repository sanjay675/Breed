# Tripare AI — Dog Breed Explorer

An offline-first React Native app for exploring dog breeds, filtering by group/size/coat/temperament, and viewing breed traits and attributed images.

## Quick Start

Requirements: Node.js `>=22.11`, Xcode + CocoaPods for iOS, or Android Studio + an Android SDK for Android. The iOS project uses CocoaPods for React Native dependencies.

```sh
npm install
cp .env.example .env
npm run ios
# or
npm run android
```

The public Dog API requires no key. There are no required environment variables; `.env.example` is included so the setup command is consistent. For iOS, run `cd ios && pod install` after native dependency changes or if the CLI has not installed pods yet.

## Features

- Paginated discovery of Dog API v2 breeds and groups.
- Offline-first normalized cache, background refresh, last-sync/offline indicators, and partial-failure messaging.
- Debounced search by breed name and alternate names; multi-select group, size, coat, and temperament filters.
- Grouped, virtualized breed list and typed detail navigation.
- Overview, visual trait scales, and swipeable image gallery with author/license/source attribution.
- On-demand image caching with a 4 MB per-image limit and 40 MB LRU cache cap.
- Light/dark color schemes and screen-reader labels on key controls.

## Architecture

`BreedProvider` hydrates a versioned AsyncStorage snapshot, exposes normalized records to the screens, and refreshes the API when online. The API client validates JSON:API responses, uses response pagination metadata, retries bounded requests, and streams pages into state. Screens render saved data while offline and report partial synchronization failures.

```mermaid
flowchart LR
  API[Dog API v2] --> Client[Normalize + paginate]
  Client --> State[Context + Reducer]
  Cache[(AsyncStorage)] --> State
  State --> List[Grouped breed list]
  State --> Detail[Breed details]
  List --> Images[On-demand bounded image cache]
  Detail --> Images
  Network[NetInfo / AppState] --> State
```

See [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) for the data flow and persistence schema, and [docs/DECISIONS.md](./docs/DECISIONS.md) for state, database, sync, and payload-rich row decisions.

## Performance and screenshots

`SectionList` windowing, small row batches, memoized filtering/grouping, and thumbnail-only list rows limit mounted payload and image decoding. The 283 breed count is not the only performance concern: each source record has nested traits, coat/origin data, and potentially nine images with multiple variants. See [docs/DECISIONS.md](./docs/DECISIONS.md) and [docs/PERFORMANCE.md](./docs/PERFORMANCE.md).

The locally generated iOS release JavaScript bundle is **1,252,155 bytes (about 1.19 MiB)**, with 13 copied assets occupying about 52 KB on disk. Debug builds succeeded for iOS Simulator and Android. A manual launch/sync smoke test on iPhone 17 Pro (iOS 26.5) showed all 283 breeds and list thumbnails. Native app bundle size, launch latency, sustained FPS, and memory usage have **not yet been measured**. The profiling document contains the measurement procedure and fields to fill in.

Verified light-mode list screenshot:

![Breed list in light mode](./docs/screenshots/breed-list-light.png)

Additional requested captures are pending (dark-mode list, filters applied, detail traits/gallery, and offline banner).

- Breed list in light mode and dark mode.
- A list with filters applied.
- Breed details showing visual traits and gallery attribution.
- Offline banner with previously cached breeds.

## Development

```sh
npm test
npm run typecheck
npm run lint
```

Tests cover API normalization, invalid record handling, and pagination metadata. Native builds require the platform toolchains described in Quick Start.
# Breed
