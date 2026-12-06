# Technical Decisions

## State management: Context + Reducer

The app has a small number of globally shared state transitions: hydrate, receive pages, refresh a breed, update groups, and report sync status. Context + Reducer keeps those transitions explicit without adding a separate state library or duplicating the persistent cache. The state is normalized as `breedsById` / `breedIds` and `groupsById`; local search, filter selections, and selected detail tabs remain screen-local.

## Persistence: AsyncStorage

The dataset is a few hundred structured records and is read as one snapshot on launch. AsyncStorage avoids a SQLite schema/migration layer for this bounded dataset, while its versioned snapshot and validation support safe upgrades. Cache writes are debounced. This trade-off should be revisited if the API grows substantially or if queries must operate directly against persisted records.

## API and offline sync

The Dog API is accessed by a typed custom client because this app needs explicit control over JSON:API normalization, incremental six-page synchronization, bounded concurrency, partial-page retention, and offline persistence. Pagination is read from response metadata rather than hard-coding the current count. Requests have a 12-second timeout, at most three attempts, and exponential backoff. At most three pages are fetched concurrently.

The app hydrates the last saved dataset before attempting a network sync. A full success replaces the old breed index; a partial success merges received pages over the saved cache and reports the failed pages. A per-breed endpoint refreshes detail data when online.

## Image caching

Images are downloaded on demand, not during the initial breed sync: the list requests thumbnails for visible rows and the detail screen requests medium variants (or large where requested). The disk cache rejects files over 4 MB and evicts least-recently-used entries to stay within a 40 MB aggregate limit. API attribution remains attached to every image and is displayed in the gallery.

## Navigation and errors

React Navigation native-stack uses a typed `RootStackParamList`. Independent error boundaries wrap the list and details features so a render failure does not crash the entire app.

## List performance trade-off

The list has 283 items, but a breed row is materially richer than a flat name: its source record includes nested numeric traits, coat and origin data, alternate names, and as many as nine attributed images with multiple variants. Rendering every field and image in each row would waste memory and decode work. The list therefore keeps rows intentionally compact, requests only one thumbnail per visible row, and uses `SectionList` windowing/batched rendering; the full payload is used on the detail screen instead. This is a payload-rich-row optimization, not merely an optimization for the raw count of 283 rows.
