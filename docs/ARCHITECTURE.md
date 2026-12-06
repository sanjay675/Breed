# Architecture

## Overview

The app is a bare React Native application. A `BreedProvider` owns the normalized breed/group cache, network status, sync lifecycle, and local persistence. Screens consume that state through a small Context + Reducer API; navigation is a typed React Navigation native stack.

The API client validates untrusted JSON:API responses and converts them into app-owned TypeScript models. On startup, the persisted snapshot is hydrated first so the list can be used offline. A background refresh then fetches the group catalog and the breed pages. Page results stream into the reducer as they arrive, while a fully successful sync replaces the cached breed set to remove records no longer in the API. Failed pages keep cached records and surface a partial-sync banner.

```mermaid
flowchart TD
  API[Dog API v2] -->|groups + dynamically paginated breeds| Client[Validated API client]
  Client -->|normalized records| Reducer[BreedProvider / reducer]
  Storage[(AsyncStorage snapshot)] -->|hydrate on launch| Reducer
  Reducer -->|debounced snapshot writes| Storage
  Reducer --> List[Grouped, virtualized breed list]
  Reducer --> Detail[Breed detail: overview, traits, gallery]
  List -->|visible thumbnails| Images[Bounded disk image cache]
  Detail -->|medium / large variants| Images
  Net[NetInfo + AppState] -->|reconnect / foreground sync| Reducer
```

## Data flow and sync

1. `readBreedCache()` loads and validates the versioned AsyncStorage snapshot.
2. The list renders the saved `breedIds` immediately after hydration, including when offline.
3. If online, the API client fetches the nine groups and page 1. Pagination metadata determines the remaining pages; requests are processed by at most three workers.
4. Successful pages merge into the visible cache while downloading. All successful pages replace the full breed collection; partial results retain old records and show which pages failed.
5. Cache changes are persisted with a short debounce. NetInfo reconnects and app foregrounding request a freshness-aware sync; pull-to-refresh forces a refresh.

## Persistence model

AsyncStorage stores one versioned JSON snapshot at `@tripare/breed-cache-v1`:

```text
{
  version: 1,
  breedsById: { [breedId]: Breed },
  breedIds: string[],
  groupsById: { [groupId]: BreedGroup },
  lastSyncedAt: number | null
}
```

`breedIds` is a sorted index; records are keyed by stable API IDs. The image cache has a separate URL-to-file index and does not store image binary data in AsyncStorage.

## Resilience boundaries

- API requests use a 12-second abort timeout and up to three attempts with exponential backoff for retryable failures.
- Screens remain usable with saved data; offline, partial-sync, and failed-sync states are shown in the shared sync banner.
- Breed list and detail screens have independent error boundaries.
- API parsing and persisted-cache validation reject malformed records rather than silently presenting success-shaped substitutes.
