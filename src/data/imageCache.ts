import AsyncStorage from '@react-native-async-storage/async-storage';
import RNFS from 'react-native-fs';

const IMAGE_INDEX_KEY = '@tripare/image-cache-v1';
const IMAGE_DIRECTORY = `${RNFS.CachesDirectoryPath}/tripare-breed-images`;
const MAX_CACHE_BYTES = 40 * 1024 * 1024;
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

interface ImageEntry {
  path: string;
  size: number;
  accessedAt: number;
}

type ImageIndex = Record<string, ImageEntry>;
interface ImageIndexUpdate {
  next: ImageIndex;
  evicted: ImageEntry[];
}

const downloads = new Map<string, Promise<string | null>>();
let indexPromise: Promise<ImageIndex> | null = null;
let mutationQueue: Promise<void> = Promise.resolve();

function imageKey(url: string): string {
  let hash = 2166136261;
  for (let index = 0; index < url.length; index += 1) {
    hash ^= url.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16);
}

async function loadIndex(): Promise<ImageIndex> {
  if (indexPromise) {
    return indexPromise;
  }
  const loading = (async () => {
    const serialized = await AsyncStorage.getItem(IMAGE_INDEX_KEY);
    if (serialized === null) {
      return {};
    }
    const parsed: unknown = JSON.parse(serialized);
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      Array.isArray(parsed)
    ) {
      throw new Error('The saved image cache index is invalid.');
    }
    const index: ImageIndex = {};
    for (const [url, value] of Object.entries(parsed)) {
      if (
        typeof value === 'object' &&
        value !== null &&
        'path' in value &&
        typeof value.path === 'string' &&
        'size' in value &&
        typeof value.size === 'number' &&
        'accessedAt' in value &&
        typeof value.accessedAt === 'number'
      ) {
        index[url] = {
          path: value.path,
          size: value.size,
          accessedAt: value.accessedAt,
        };
      }
    }
    return index;
  })();
  indexPromise = loading;
  try {
    return await loading;
  } catch (error: unknown) {
    indexPromise = null;
    throw error;
  }
}

async function updateIndex(
  update: (index: ImageIndex) => ImageIndexUpdate,
): Promise<void> {
  let release: () => void = () => {};
  const previous = mutationQueue;
  mutationQueue = new Promise<void>(resolve => {
    release = resolve;
  });
  await previous;
  try {
    const result = update({...(await loadIndex())});
    for (const entry of result.evicted) {
      if (await RNFS.exists(entry.path)) {
        await RNFS.unlink(entry.path);
      }
    }
    await AsyncStorage.setItem(IMAGE_INDEX_KEY, JSON.stringify(result.next));
    indexPromise = Promise.resolve(result.next);
  } finally {
    release();
  }
}

function localUri(path: string): string {
  return path.startsWith('file://') ? path : `file://${path}`;
}

function extensionFor(url: string): string {
  const path = url.split(/[?#]/, 1)[0];
  const extension = path.slice(path.lastIndexOf('.') + 1).toLowerCase();
  return ['jpg', 'jpeg', 'png', 'webp'].includes(extension) ? extension : 'img';
}

export async function cachedImageUri(url: string): Promise<string | null> {
  const inFlight = downloads.get(url);
  if (inFlight) {
    return inFlight;
  }

  const download = (async (): Promise<string | null> => {
    const index = await loadIndex();
    const existing = index[url];
    if (existing && (await RNFS.exists(existing.path))) {
      await updateIndex(current => ({
        next: {...current, [url]: {...existing, accessedAt: Date.now()}},
        evicted: [],
      }));
      return localUri(existing.path);
    }

    await RNFS.mkdir(IMAGE_DIRECTORY);
    const destination = `${IMAGE_DIRECTORY}/${imageKey(url)}.${extensionFor(
      url,
    )}`;
    const result = await RNFS.downloadFile({
      fromUrl: url,
      toFile: destination,
    }).promise;
    if (result.statusCode < 200 || result.statusCode >= 300) {
      if (await RNFS.exists(destination)) {
        await RNFS.unlink(destination);
      }
      return null;
    }

    const stat = await RNFS.stat(destination);
    const size = Number(stat.size);
    if (!Number.isFinite(size) || size <= 0 || size > MAX_IMAGE_BYTES) {
      await RNFS.unlink(destination);
      return null;
    }

    try {
      await updateIndex(current => {
        const next = {
          ...current,
          [url]: {path: destination, size, accessedAt: Date.now()},
        };
        const entries = Object.entries(next).sort(
          ([, left], [, right]) => left.accessedAt - right.accessedAt,
        );
        let totalBytes = entries.reduce(
          (sum, [, entry]) => sum + entry.size,
          0,
        );
        const evicted: ImageEntry[] = [];
        for (const [cachedUrl, entry] of entries) {
          if (totalBytes <= MAX_CACHE_BYTES) {
            break;
          }
          if (cachedUrl === url) {
            continue;
          }
          totalBytes -= entry.size;
          delete next[cachedUrl];
          evicted.push(entry);
        }
        return {next, evicted};
      });
    } catch (error: unknown) {
      if (await RNFS.exists(destination)) {
        await RNFS.unlink(destination);
      }
      throw error;
    }
    return localUri(destination);
  })();

  downloads.set(url, download);
  try {
    return await download;
  } finally {
    downloads.delete(url);
  }
}
