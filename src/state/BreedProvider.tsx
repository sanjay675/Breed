import NetInfo from '@react-native-community/netinfo';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
} from 'react';
import {AppState} from 'react-native';
import {
  fetchBreed,
  fetchGroups,
  formatApiError,
  syncBreeds,
} from '../data/dogApi';
import {readBreedCache, writeBreedCache} from '../data/breedCache';
import type {Breed, BreedCacheSnapshot, BreedGroup} from '../types/dog';

const PERSIST_DEBOUNCE_MS = 300;
const SYNC_FRESH_MS = 5 * 60 * 1000;

export type SyncStatus = 'idle' | 'syncing' | 'success' | 'partial' | 'error';

export interface BreedState extends BreedCacheSnapshot {
  hydrated: boolean;
  isOnline: boolean;
  syncStatus: SyncStatus;
  syncError: string | null;
}

type Action =
  | {type: 'hydrate'; snapshot: BreedCacheSnapshot}
  | {type: 'hydration-failed'; message: string}
  | {type: 'set-online'; isOnline: boolean}
  | {type: 'sync-started'}
  | {type: 'page-received'; breeds: Breed[]}
  | {type: 'breeds-replaced'; breeds: Breed[]}
  | {type: 'groups-received'; groups: BreedGroup[]}
  | {type: 'breed-refreshed'; breed: Breed}
  | {type: 'sync-succeeded'; syncedAt: number}
  | {type: 'sync-partial'; message: string}
  | {type: 'sync-failed'; message: string}
  | {type: 'persistence-failed'; message: string};

const EMPTY_SNAPSHOT: BreedCacheSnapshot = {
  version: 1,
  breedsById: {},
  breedIds: [],
  groupsById: {},
  lastSyncedAt: null,
};

const initialState: BreedState = {
  ...EMPTY_SNAPSHOT,
  hydrated: false,
  isOnline: true,
  syncStatus: 'idle',
  syncError: null,
};

function mergeBreeds(
  state: BreedState,
  incoming: Breed[],
): Pick<BreedState, 'breedsById' | 'breedIds'> {
  const breedsById = {...state.breedsById};
  for (const breed of incoming) {
    breedsById[breed.id] = breed;
  }
  const breedIds = Object.keys(breedsById).sort((left, right) =>
    breedsById[left].name.localeCompare(breedsById[right].name),
  );
  return {breedsById, breedIds};
}

export function breedReducer(state: BreedState, action: Action): BreedState {
  switch (action.type) {
    case 'hydrate':
      return {
        ...state,
        ...action.snapshot,
        hydrated: true,
        syncError: null,
      };
    case 'hydration-failed':
      return {
        ...state,
        hydrated: true,
        syncStatus: 'error',
        syncError: action.message,
      };
    case 'set-online':
      return {...state, isOnline: action.isOnline};
    case 'sync-started':
      return {...state, syncStatus: 'syncing', syncError: null};
    case 'page-received':
    case 'breed-refreshed':
      return {
        ...state,
        ...mergeBreeds(
          state,
          action.type === 'page-received' ? action.breeds : [action.breed],
        ),
      };
    case 'breeds-replaced': {
      const {breedsById, breedIds} = mergeBreeds(
        {...state, breedsById: {}, breedIds: []},
        action.breeds,
      );
      return {...state, breedsById, breedIds};
    }
    case 'groups-received': {
      const groupsById = {...state.groupsById};
      for (const group of action.groups) {
        groupsById[group.id] = group;
      }
      return {...state, groupsById};
    }
    case 'sync-succeeded':
      return {
        ...state,
        lastSyncedAt: action.syncedAt,
        syncStatus: 'success',
        syncError: null,
      };
    case 'sync-partial':
      return {
        ...state,
        syncStatus: 'partial',
        syncError: action.message,
      };
    case 'sync-failed':
      return {
        ...state,
        syncStatus: 'error',
        syncError: action.message,
      };
    case 'persistence-failed':
      return {...state, syncStatus: 'error', syncError: action.message};
    default:
      return state;
  }
}

interface BreedContextValue extends BreedState {
  sync: (force?: boolean) => Promise<void>;
  refreshBreed: (id: string) => Promise<void>;
}

const BreedContext = createContext<BreedContextValue | null>(null);

function onlineFromState(
  isConnected: boolean | null,
  isInternetReachable: boolean | null,
): boolean {
  return isConnected === true && isInternetReachable !== false;
}

export function BreedProvider({
  children,
}: React.PropsWithChildren): React.JSX.Element {
  const [state, dispatch] = useReducer(breedReducer, initialState);
  const inFlightSync = useRef<Promise<void> | null>(null);
  const syncRef = useRef<(force?: boolean) => Promise<void>>(async () => {});
  const onlineRef = useRef(true);
  const hydratedRef = useRef(false);

  const sync = useCallback(
    async (force = false): Promise<void> => {
      if (inFlightSync.current) {
        return inFlightSync.current;
      }
      if (!onlineRef.current) {
        return;
      }
      if (
        !force &&
        state.lastSyncedAt !== null &&
        Date.now() - state.lastSyncedAt < SYNC_FRESH_MS
      ) {
        return;
      }

      const operation = (async (): Promise<void> => {
        dispatch({type: 'sync-started'});
        const syncedBreeds: Breed[] = [];
        const [groupsResult, breedsResult] = await Promise.allSettled([
          fetchGroups(),
          syncBreeds(page => {
            syncedBreeds.push(...page.breeds);
            dispatch({type: 'page-received', breeds: page.breeds});
          }),
        ]);
        const errors: string[] = [];

        if (groupsResult.status === 'fulfilled') {
          dispatch({type: 'groups-received', groups: groupsResult.value});
        } else {
          errors.push(`Groups: ${formatApiError(groupsResult.reason)}`);
        }

        if (breedsResult.status === 'rejected') {
          errors.push(`Breeds: ${formatApiError(breedsResult.reason)}`);
        } else if (breedsResult.value.failedPages.length > 0) {
          errors.push(
            `Some breed pages could not be refreshed (${breedsResult.value.failedPages.join(
              ', ',
            )}).`,
          );
        } else {
          dispatch({type: 'breeds-replaced', breeds: syncedBreeds});
        }

        if (errors.length > 0) {
          dispatch({type: 'sync-partial', message: errors.join(' ')});
        } else {
          dispatch({type: 'sync-succeeded', syncedAt: Date.now()});
        }
      })();

      inFlightSync.current = operation;
      try {
        await operation;
      } catch (error: unknown) {
        dispatch({type: 'sync-failed', message: formatApiError(error)});
      } finally {
        inFlightSync.current = null;
      }
    },
    [state.lastSyncedAt],
  );

  syncRef.current = sync;

  const refreshBreed = useCallback(async (id: string): Promise<void> => {
    if (!onlineRef.current) {
      return;
    }
    const breed = await fetchBreed(id);
    dispatch({type: 'breed-refreshed', breed});
  }, []);

  useEffect(() => {
    let active = true;
    void readBreedCache()
      .then(snapshot => {
        if (active) {
          dispatch({type: 'hydrate', snapshot: snapshot ?? EMPTY_SNAPSHOT});
          hydratedRef.current = true;
          if (onlineRef.current) {
            void syncRef.current(false);
          }
        }
      })
      .catch((error: unknown) => {
        if (active) {
          hydratedRef.current = true;
          dispatch({
            type: 'hydration-failed',
            message: `Saved data could not be loaded. ${formatApiError(error)}`,
          });
          if (onlineRef.current) {
            void syncRef.current(true);
          }
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let wasOnline = onlineRef.current;
    const unsubscribe = NetInfo.addEventListener(connection => {
      const isOnline = onlineFromState(
        connection.isConnected,
        connection.isInternetReachable,
      );
      onlineRef.current = isOnline;
      dispatch({type: 'set-online', isOnline});
      if (isOnline && !wasOnline && hydratedRef.current) {
        void syncRef.current(false);
      }
      wasOnline = isOnline;
    });

    const appStateSubscription = AppState.addEventListener(
      'change',
      nextState => {
        if (
          nextState === 'active' &&
          onlineRef.current &&
          hydratedRef.current
        ) {
          void syncRef.current(false);
        }
      },
    );

    return () => {
      unsubscribe();
      appStateSubscription.remove();
    };
  }, []);

  useEffect(() => {
    if (!state.hydrated) {
      return;
    }
    const snapshot: BreedCacheSnapshot = {
      version: 1,
      breedsById: state.breedsById,
      breedIds: state.breedIds,
      groupsById: state.groupsById,
      lastSyncedAt: state.lastSyncedAt,
    };
    const timer = setTimeout(() => {
      void writeBreedCache(snapshot).catch((error: unknown) => {
        dispatch({
          type: 'persistence-failed',
          message: `Local cache could not be saved. ${formatApiError(error)}`,
        });
      });
    }, PERSIST_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [
    state.breedIds,
    state.breedsById,
    state.groupsById,
    state.hydrated,
    state.lastSyncedAt,
  ]);

  const value = useMemo<BreedContextValue>(
    () => ({...state, sync, refreshBreed}),
    [state, sync, refreshBreed],
  );
  return (
    <BreedContext.Provider value={value}>{children}</BreedContext.Provider>
  );
}

export function useBreeds(): BreedContextValue {
  const context = useContext(BreedContext);
  if (!context) {
    throw new Error('useBreeds must be used inside BreedProvider.');
  }
  return context;
}
