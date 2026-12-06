export interface NumericRange {
  min: number | null;
  max: number | null;
}

export interface BreedOrigin {
  country: string | null;
  region: string | null;
  era: string | null;
}

export interface BreedCoat {
  type: string | null;
  length: string | null;
  colors: string[];
}

export interface BreedTraits {
  energy: number | null;
  barking: number | null;
  drooling: number | null;
  grooming: number | null;
  shedding: number | null;
  trainability: number | null;
  good_with_dogs: number | null;
  exercise_minutes: number | null;
  apartment_friendly: number | null;
  good_with_children: number | null;
  good_with_strangers: number | null;
  temperament: string[];
}

export interface ImageAttribution {
  author: string | null;
  license: string | null;
  licenseUrl: string | null;
  source: string | null;
  sourceUrl: string | null;
}

export interface BreedImage {
  id: string;
  url: string;
  thumb: string | null;
  medium: string | null;
  large: string | null;
  attribution: ImageAttribution;
}

export interface BreedSource {
  url: string;
  title: string;
}

export interface Breed {
  id: string;
  name: string;
  description: string;
  groupId: string | null;
  hypoallergenic: boolean | null;
  life: NumericRange | null;
  maleWeight: NumericRange | null;
  femaleWeight: NumericRange | null;
  maleHeight: NumericRange | null;
  femaleHeight: NumericRange | null;
  origin: BreedOrigin | null;
  coat: BreedCoat | null;
  traits: BreedTraits;
  otherNames: string[];
  recognizedBy: string[];
  sources: BreedSource[];
  images: BreedImage[];
  updatedAt: number;
}

export interface BreedGroup {
  id: string;
  name: string;
}

export interface BreedCacheSnapshot {
  version: 1;
  breedsById: Record<string, Breed>;
  breedIds: string[];
  groupsById: Record<string, BreedGroup>;
  lastSyncedAt: number | null;
}

export type BreedSize = 'Small' | 'Medium' | 'Large' | 'Unknown';

export interface BreedFilters {
  groupIds: string[];
  sizes: BreedSize[];
  coatTypes: string[];
  temperaments: string[];
}
