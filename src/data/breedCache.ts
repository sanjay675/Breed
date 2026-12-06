import AsyncStorage from '@react-native-async-storage/async-storage';
import type {Breed, BreedCacheSnapshot, BreedGroup} from '../types/dog';

const STORAGE_KEY = '@tripare/breed-cache-v1';

type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isStringOrNull(value: unknown): value is string | null {
  return value === null || typeof value === 'string';
}

function isNumberOrNull(value: unknown): value is number | null {
  return (
    value === null || (typeof value === 'number' && Number.isFinite(value))
  );
}

function isRecordOrNull(value: unknown): value is JsonRecord | null {
  return value === null || isRecord(value);
}

function isRange(value: unknown): boolean {
  return (
    value === null ||
    (isRecord(value) && isNumberOrNull(value.min) && isNumberOrNull(value.max))
  );
}

function isImage(value: unknown): boolean {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.url === 'string' &&
    isStringOrNull(value.thumb) &&
    isStringOrNull(value.medium) &&
    isStringOrNull(value.large) &&
    isRecord(value.attribution) &&
    isStringOrNull(value.attribution.author) &&
    isStringOrNull(value.attribution.license) &&
    isStringOrNull(value.attribution.licenseUrl) &&
    isStringOrNull(value.attribution.source) &&
    isStringOrNull(value.attribution.sourceUrl)
  );
}

function isOrigin(value: unknown): boolean {
  return (
    isRecordOrNull(value) &&
    (value === null ||
      (isStringOrNull(value.country) &&
        isStringOrNull(value.region) &&
        isStringOrNull(value.era)))
  );
}

function isCoat(value: unknown): boolean {
  return (
    isRecordOrNull(value) &&
    (value === null ||
      (isStringOrNull(value.type) &&
        isStringOrNull(value.length) &&
        isStringArray(value.colors)))
  );
}

function isTraits(value: unknown): boolean {
  if (!isRecord(value)) {
    return false;
  }
  const numericKeys = [
    'energy',
    'barking',
    'drooling',
    'grooming',
    'shedding',
    'trainability',
    'good_with_dogs',
    'exercise_minutes',
    'apartment_friendly',
    'good_with_children',
    'good_with_strangers',
  ];
  return (
    numericKeys.every(key => isNumberOrNull(value[key])) &&
    isStringArray(value.temperament)
  );
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(item => typeof item === 'string');
}

function isBreed(value: unknown): value is Breed {
  if (!isRecord(value) || typeof value.id !== 'string') {
    return false;
  }
  if (
    typeof value.name !== 'string' ||
    typeof value.description !== 'string' ||
    !isStringOrNull(value.groupId) ||
    !(
      value.hypoallergenic === null || typeof value.hypoallergenic === 'boolean'
    ) ||
    typeof value.updatedAt !== 'number' ||
    !Number.isFinite(value.updatedAt)
  ) {
    return false;
  }
  if (
    !isRange(value.life) ||
    !isRange(value.maleWeight) ||
    !isRange(value.femaleWeight) ||
    !isRange(value.maleHeight) ||
    !isRange(value.femaleHeight)
  ) {
    return false;
  }
  if (
    !isStringArray(value.otherNames) ||
    !isStringArray(value.recognizedBy) ||
    !Array.isArray(value.images) ||
    !value.images.every(isImage) ||
    !isTraits(value.traits) ||
    !isOrigin(value.origin) ||
    !isCoat(value.coat) ||
    !Array.isArray(value.sources) ||
    !value.sources.every(
      source =>
        isRecord(source) &&
        typeof source.url === 'string' &&
        typeof source.title === 'string',
    )
  ) {
    return false;
  }
  return true;
}

function isBreedGroup(value: unknown): value is BreedGroup {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string'
  );
}

export async function readBreedCache(): Promise<BreedCacheSnapshot | null> {
  const serialized = await AsyncStorage.getItem(STORAGE_KEY);
  if (serialized === null) {
    return null;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(serialized) as unknown;
  } catch {
    throw new Error('Saved breed data is unreadable. Refresh to replace it.');
  }

  if (
    !isRecord(parsed) ||
    parsed.version !== 1 ||
    !isRecord(parsed.breedsById) ||
    !Array.isArray(parsed.breedIds) ||
    !isRecord(parsed.groupsById) ||
    !(
      parsed.lastSyncedAt === null ||
      (typeof parsed.lastSyncedAt === 'number' &&
        Number.isFinite(parsed.lastSyncedAt))
    )
  ) {
    throw new Error('Saved breed data has an unsupported format.');
  }

  const breedsById: Record<string, Breed> = {};
  for (const [id, breed] of Object.entries(parsed.breedsById)) {
    if (!isBreed(breed) || breed.id !== id) {
      throw new Error('Saved breed data failed validation.');
    }
    breedsById[id] = breed;
  }

  const groupsById: Record<string, BreedGroup> = {};
  for (const [id, group] of Object.entries(parsed.groupsById)) {
    if (!isBreedGroup(group) || group.id !== id) {
      throw new Error('Saved group data failed validation.');
    }
    groupsById[id] = group;
  }

  const breedIds = parsed.breedIds.filter(
    (id): id is string => typeof id === 'string' && id in breedsById,
  );
  return {
    version: 1,
    breedsById,
    breedIds: Array.from(new Set(breedIds)),
    groupsById,
    lastSyncedAt: parsed.lastSyncedAt,
  };
}

export async function writeBreedCache(
  snapshot: BreedCacheSnapshot,
): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
}
