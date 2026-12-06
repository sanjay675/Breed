# Performance Report

## Status

No simulator/device profiling session has been run for this implementation yet. Bundle size, memory, scroll FPS, and cold-start timings are therefore **not measured**; no screenshots or benchmark values are claimed here.

| Metric                         | Result                                                              | Measurement status                        |
| ------------------------------ | ------------------------------------------------------------------- | ----------------------------------------- |
| JavaScript release bundle size | 1,252,155 bytes (about 1.19 MiB)                                    | Metro iOS release bundle produced locally |
| Bundled asset payload          | 13 files, about 52 KB on disk                                       | Metro `--assets-dest` output              |
| Native app bundle size         | —                                                                   | Pending simulator/device archive          |
| Native build verification      | iOS Simulator Debug and Android Debug builds succeeded              | Local build checks                        |
| Cached launch to interactive   | —                                                                   | Pending timed device run                  |
| 283-item list scroll FPS       | —                                                                   | Pending profiler capture                  |
| Peak memory during list scroll | —                                                                   | Pending profiler capture                  |
| Simulator/device screenshots   | Light-mode breed list captured; additional requested states pending | Manual iPhone 17 Pro simulator smoke test |

## Implemented performance controls

- `SectionList` renders a small initial batch and uses bounded batch/window settings instead of mounting the entire dataset.
- Rows show one thumbnail, not every image or nested trait. Detail data is rendered only after navigation.
- Breed pages are fetched with at most three workers and streamed into the normalized cache.
- Images are cached only when requested; each file is limited to 4 MB and the LRU disk cache is limited to 40 MB.
- The list search is debounced by 250 ms and filtered/grouped results are memoized.
- Manual smoke test on iPhone 17 Pro / iOS 26.5 loaded all 283 breeds and rendered list thumbnails. This confirms a functional simulator run, not 60 FPS performance.

## Reproducible profiling checklist

1. Create a release JS bundle with `npx react-native bundle --platform ios --dev false --entry-file index.js --bundle-output /tmp/RNTest.ios.bundle --assets-dest /tmp/RNTest-assets`, then record the bundle and asset sizes. This is not the final native `.app` size.
2. Build and launch a release configuration on a named simulator/device; measure time from process launch until the cached list is interactive.
3. Populate the cache with all currently available breeds, then scroll from top to bottom repeatedly while recording FPS and peak memory in Xcode Instruments (iOS) or Android Studio Profiler (Android).
4. Save the list in light/dark mode, a filtered list, a detail view with traits/gallery, and an offline banner. Add the genuine captures here and in the README.
5. Record OS, device model, build configuration, dataset count, and whether images were warm or cold in every result.
