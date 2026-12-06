import {breedFromApi, fetchBreedPage} from '../dogApi';

const apiBreed = {
  id: 'golden-retriever',
  type: 'breeds',
  relationships: {
    group: {data: {id: 'sporting'}},
  },
  attributes: {
    name: 'Golden Retriever',
    description: 'A friendly, confident dog.',
    other_names: ['Golden'],
    recognized_by: ['AKC'],
    life: {min: 10, max: 12},
    male_weight: {min: 29, max: 34},
    female_weight: {min: 25, max: 29},
    male_height: {min: 56, max: 61},
    female_height: {min: 51, max: 56},
    origin: {country: 'Scotland', region: null, era: '19th century'},
    coat: {type: 'Double', length: 'Medium', colors: ['Gold']},
    traits: {
      energy: 4,
      exercise_minutes: 60,
      temperament: ['Friendly', 'Intelligent'],
    },
    images: [
      {
        id: 'golden-image',
        url: 'https://images.example/dog.jpg',
        thumb: 'https://images.example/dog-thumb.jpg',
        medium: 'https://images.example/dog-medium.jpg',
        large: 'https://images.example/dog-large.jpg',
        attribution: {
          author: 'A. Photographer',
          license: 'CC BY 4.0',
          license_url: 'https://example.test/license',
          source: 'Example Gallery',
          source_url: 'https://example.test/source',
        },
      },
    ],
  },
};

describe('Dog API decoding', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('normalizes breed fields and preserves image attribution', () => {
    const breed = breedFromApi(apiBreed);

    expect(breed).not.toBeNull();
    expect(breed).toMatchObject({
      id: 'golden-retriever',
      name: 'Golden Retriever',
      groupId: 'sporting',
      maleWeight: {min: 29, max: 34},
      traits: {
        energy: 4,
        exercise_minutes: 60,
        temperament: ['Friendly', 'Intelligent'],
      },
      images: [
        {
          id: 'golden-image',
          attribution: {
            author: 'A. Photographer',
            license: 'CC BY 4.0',
            licenseUrl: 'https://example.test/license',
            source: 'Example Gallery',
            sourceUrl: 'https://example.test/source',
          },
        },
      ],
    });
  });

  it('rejects malformed breed records instead of fabricating data', () => {
    expect(breedFromApi({id: 'missing-attributes'})).toBeNull();
    expect(breedFromApi(null)).toBeNull();
  });

  it('uses the pagination metadata and requests 48 records per page', async () => {
    const fetchMock = jest.spyOn(globalThis, 'fetch').mockImplementation(
      async () =>
        ({
          ok: true,
          status: 200,
          json: async () => ({
            data: [apiBreed],
            meta: {pagination: {last: 6, records: 283}},
          }),
        } as Response),
    );

    const result = await fetchBreedPage(1);

    expect(result).toMatchObject({
      page: 1,
      totalPages: 6,
      totalRecords: 283,
      breeds: [{id: 'golden-retriever'}],
    });
    const requestedUrl = new URL(String(fetchMock.mock.calls[0][0]));
    expect(requestedUrl.searchParams.get('page[size]')).toBe('48');
    expect(requestedUrl.searchParams.get('page[number]')).toBe('1');
  });
});
