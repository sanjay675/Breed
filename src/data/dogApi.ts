import type {
  Breed,
  BreedGroup,
  BreedImage,
  BreedSource,
  BreedTraits,
  NumericRange,
} from '../types/dog';

const API_BASE_URL = 'https://dogapi.dog/api/v2';
const PAGE_SIZE = 48;
const MAX_PAGES = 20;
const MAX_RETRIES = 3;
const REQUEST_TIMEOUT_MS = 12_000;

type JsonRecord = Record<string, unknown>;

export interface BreedPageResult {
  breeds: Breed[];
  page: number;
  totalPages: number;
  totalRecords: number | null;
}

export interface BreedSyncResult {
  totalPages: number;
  failedPages: number[];
}

export class DogApiError extends Error {
  constructor(message: string, readonly status: number | null = null) {
    super(message);
    this.name = 'DogApiError';
  }
}

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function recordAt(value: unknown, key: string): JsonRecord | null {
  if (!isRecord(value)) {
    return null;
  }
  const child = value[key];
  return isRecord(child) ? child : null;
}

function stringAt(value: unknown, key: string): string | null {
  if (!isRecord(value)) {
    return null;
  }
  const child = value[key];
  return typeof child === 'string' && child.trim().length > 0
    ? child.trim()
    : null;
}

function numberValue(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === 'string' && value.trim().length > 0) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function numberAt(value: unknown, key: string): number | null {
  return isRecord(value) ? numberValue(value[key]) : null;
}

function strings(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value
    .filter(
      (item): item is string =>
        typeof item === 'string' && item.trim().length > 0,
    )
    .map(item => item.trim());
}

function rangeAt(value: unknown, key: string): NumericRange | null {
  const range = recordAt(value, key);
  if (!range) {
    return null;
  }
  const min = numberValue(range.min);
  const max = numberValue(range.max);
  return min === null && max === null ? null : {min, max};
}

function imageFromApi(value: unknown, index: number): BreedImage | null {
  if (!isRecord(value)) {
    return null;
  }
  const url = stringAt(value, 'url') ?? stringAt(value, 'medium');
  if (!url) {
    return null;
  }
  const attribution = recordAt(value, 'attribution');
  return {
    id: stringAt(value, 'id') ?? `${url}-${index}`,
    url,
    thumb: stringAt(value, 'thumb'),
    medium: stringAt(value, 'medium'),
    large: stringAt(value, 'large'),
    attribution: {
      author: stringAt(attribution, 'author'),
      license: stringAt(attribution, 'license'),
      licenseUrl: stringAt(attribution, 'license_url'),
      source: stringAt(attribution, 'source'),
      sourceUrl: stringAt(attribution, 'source_url'),
    },
  };
}

function sourceFromApi(value: unknown): BreedSource | null {
  const url = stringAt(value, 'url');
  const title = stringAt(value, 'title');
  return url && title ? {url, title} : null;
}

function traitsFromApi(value: unknown): BreedTraits {
  return {
    energy: numberAt(value, 'energy'),
    barking: numberAt(value, 'barking'),
    drooling: numberAt(value, 'drooling'),
    grooming: numberAt(value, 'grooming'),
    shedding: numberAt(value, 'shedding'),
    trainability: numberAt(value, 'trainability'),
    good_with_dogs: numberAt(value, 'good_with_dogs'),
    exercise_minutes: numberAt(value, 'exercise_minutes'),
    apartment_friendly: numberAt(value, 'apartment_friendly'),
    good_with_children: numberAt(value, 'good_with_children'),
    good_with_strangers: numberAt(value, 'good_with_strangers'),
    temperament: strings(isRecord(value) ? value.temperament : null),
  };
}

export function breedFromApi(value: unknown): Breed | null {
  if (!isRecord(value)) {
    return null;
  }
  const id = stringAt(value, 'id');
  const attributes = recordAt(value, 'attributes');
  const name = stringAt(attributes, 'name');
  if (!id || !name || !attributes) {
    return null;
  }

  const groupData = recordAt(recordAt(value, 'relationships')?.group, 'data');
  const images = Array.isArray(attributes.images)
    ? attributes.images
        .map(imageFromApi)
        .filter((image): image is BreedImage => image !== null)
    : [];
  const sources = Array.isArray(attributes.sources)
    ? attributes.sources
        .map(sourceFromApi)
        .filter((source): source is BreedSource => source !== null)
    : [];
  const coat = recordAt(attributes, 'coat');
  const origin = recordAt(attributes, 'origin');
  const hypoallergenic =
    typeof attributes.hypoallergenic === 'boolean'
      ? attributes.hypoallergenic
      : null;

  return {
    id,
    name,
    description: stringAt(attributes, 'description') ?? '',
    groupId: stringAt(groupData, 'id'),
    hypoallergenic,
    life: rangeAt(attributes, 'life'),
    maleWeight: rangeAt(attributes, 'male_weight'),
    femaleWeight: rangeAt(attributes, 'female_weight'),
    maleHeight: rangeAt(attributes, 'male_height'),
    femaleHeight: rangeAt(attributes, 'female_height'),
    origin: origin
      ? {
          country: stringAt(origin, 'country'),
          region: stringAt(origin, 'region'),
          era: stringAt(origin, 'era'),
        }
      : null,
    coat: coat
      ? {
          type: stringAt(coat, 'type'),
          length: stringAt(coat, 'length'),
          colors: strings(coat.colors),
        }
      : null,
    traits: traitsFromApi(attributes.traits),
    otherNames: strings(attributes.other_names),
    recognizedBy: strings(attributes.recognized_by),
    sources,
    images,
    updatedAt: Date.now(),
  };
}

function decodeBreedPage(body: unknown, page: number): BreedPageResult {
  if (!isRecord(body) || !Array.isArray(body.data)) {
    throw new DogApiError('The breed service returned an invalid page.');
  }
  const breeds = body.data
    .map(breedFromApi)
    .filter((breed): breed is Breed => breed !== null);
  const meta = recordAt(body, 'meta');
  const pageMeta = meta && isRecord(meta.pagination) ? meta.pagination : null;
  const reportedLast = numberAt(pageMeta, 'last');
  const reportedRecords = numberAt(pageMeta, 'records');
  const totalPages =
    reportedLast && reportedLast > 0
      ? Math.min(MAX_PAGES, Math.floor(reportedLast))
      : reportedRecords && reportedRecords > 0
      ? Math.min(MAX_PAGES, Math.ceil(reportedRecords / PAGE_SIZE))
      : page;

  return {
    breeds,
    page,
    totalPages,
    totalRecords: reportedRecords,
  };
}

async function requestJson(url: string): Promise<unknown> {
  let lastError: unknown = null;
  for (let attempt = 0; attempt < MAX_RETRIES; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const response = await fetch(url, {signal: controller.signal});
      clearTimeout(timeout);
      if (!response.ok) {
        const retryable = response.status === 429 || response.status >= 500;
        if (retryable && attempt < MAX_RETRIES - 1) {
          await wait(250 * 2 ** attempt);
          continue;
        }
        throw new DogApiError(
          `Dog API request failed (${response.status}).`,
          response.status,
        );
      }
      return (await response.json()) as unknown;
    } catch (error: unknown) {
      clearTimeout(timeout);
      if (error instanceof DogApiError) {
        throw error;
      }
      lastError = error;
      if (attempt < MAX_RETRIES - 1) {
        await wait(250 * 2 ** attempt);
      }
    }
  }
  throw new DogApiError(
    lastError instanceof Error
      ? `Could not reach Dog API: ${lastError.message}`
      : 'Could not reach Dog API.',
  );
}

function wait(duration: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, duration));
}

function breedPageUrl(page: number): string {
  const query = new URLSearchParams({
    'page[number]': String(page),
    'page[size]': String(PAGE_SIZE),
  });
  return `${API_BASE_URL}/breeds?${query.toString()}`;
}

export async function fetchBreedPage(page: number): Promise<BreedPageResult> {
  return decodeBreedPage(await requestJson(breedPageUrl(page)), page);
}

export async function syncBreeds(
  onPage: (result: BreedPageResult) => void,
): Promise<BreedSyncResult> {
  const firstPage = await fetchBreedPage(1);
  onPage(firstPage);
  const totalPages = firstPage.totalPages;
  const pendingPages = Array.from(
    {length: Math.max(0, totalPages - 1)},
    (_, index) => index + 2,
  );
  const failedPages: number[] = [];
  let nextIndex = 0;

  const worker = async (): Promise<void> => {
    while (nextIndex < pendingPages.length) {
      const page = pendingPages[nextIndex];
      nextIndex += 1;
      try {
        onPage(await fetchBreedPage(page));
      } catch {
        failedPages.push(page);
      }
    }
  };

  await Promise.all(
    Array.from({length: Math.min(3, pendingPages.length)}, () => worker()),
  );
  return {totalPages, failedPages: failedPages.sort((a, b) => a - b)};
}

export async function fetchGroups(): Promise<BreedGroup[]> {
  const body = await requestJson(`${API_BASE_URL}/groups`);
  if (!isRecord(body) || !Array.isArray(body.data)) {
    throw new DogApiError('The group service returned an invalid response.');
  }
  return body.data
    .filter(isRecord)
    .map(group => {
      const id = stringAt(group, 'id');
      const name = stringAt(recordAt(group, 'attributes'), 'name');
      return id && name ? {id, name} : null;
    })
    .filter((group): group is BreedGroup => group !== null);
}

export async function fetchBreed(id: string): Promise<Breed> {
  const body = await requestJson(
    `${API_BASE_URL}/breeds/${encodeURIComponent(id)}`,
  );
  if (!isRecord(body)) {
    throw new DogApiError('The breed service returned an invalid response.');
  }
  const breed = breedFromApi(body.data);
  if (!breed) {
    throw new DogApiError('The breed service returned an invalid breed.');
  }
  return breed;
}

export function formatApiError(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return 'An unexpected network error occurred.';
}
