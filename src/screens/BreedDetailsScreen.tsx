import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import React, {useCallback, useEffect, useState} from 'react';
import {
  FlatList,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {CachedImage} from '../components/CachedImage';
import {Chip} from '../components/Chip';
import {RangeScale} from '../components/RangeScale';
import {SyncBanner} from '../components/SyncBanner';
import type {RootStackParamList} from '../navigation/types';
import {useBreeds} from '../state/BreedProvider';
import type {Breed, NumericRange} from '../types/dog';
import {useAppTheme} from '../ui/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'BreedDetails'>;
type DetailTab = 'Overview' | 'Traits' | 'Gallery';
type NumericTraitKey = Exclude<
  keyof Breed['traits'],
  'exercise_minutes' | 'temperament'
>;

const traitRows: Array<{key: NumericTraitKey; label: string}> = [
  {key: 'energy', label: 'Energy'},
  {key: 'barking', label: 'Barking'},
  {key: 'drooling', label: 'Drooling'},
  {key: 'grooming', label: 'Grooming'},
  {key: 'shedding', label: 'Shedding'},
  {key: 'trainability', label: 'Trainability'},
  {key: 'good_with_dogs', label: 'Good with dogs'},
  {key: 'apartment_friendly', label: 'Apartment friendly'},
  {key: 'good_with_children', label: 'Good with children'},
  {key: 'good_with_strangers', label: 'Good with strangers'},
];

function rangeText(range: NumericRange | null, unit: string): string {
  if (!range || (range.min === null && range.max === null)) {
    return 'Not listed';
  }
  if (range.min !== null && range.max !== null) {
    return `${range.min}–${range.max} ${unit}`;
  }
  return `${range.min ?? range.max} ${unit}`;
}

function valueText(value: string | null): string {
  return value && value.trim().length > 0 ? value : 'Not listed';
}

function imageAttributionText(image: Breed['images'][number]): string {
  const {author, license, source} = image.attribution;
  return (
    [
      author ? `Photo by ${author}` : null,
      source ? `Source: ${source}` : null,
      license ? `License: ${license}` : null,
    ]
      .filter((value): value is string => value !== null)
      .join(' · ') || 'Attribution is not listed.'
  );
}

function DataCard({
  label,
  value,
}: {
  label: string;
  value: string;
}): React.JSX.Element {
  const theme = useAppTheme();
  return (
    <View style={[styles.dataCard, {backgroundColor: theme.surfaceMuted}]}>
      <Text style={[styles.dataLabel, {color: theme.muted}]}>{label}</Text>
      <Text style={[styles.dataValue, {color: theme.text}]}>{value}</Text>
    </View>
  );
}

function SectionTitle({children}: React.PropsWithChildren): React.JSX.Element {
  const theme = useAppTheme();
  return (
    <Text style={[styles.sectionTitle, {color: theme.text}]}>{children}</Text>
  );
}

export function BreedDetailsScreen({
  navigation,
  route,
}: Props): React.JSX.Element {
  const theme = useAppTheme();
  const {width} = useWindowDimensions();
  const {
    breedsById,
    groupsById,
    isOnline,
    syncStatus,
    syncError,
    lastSyncedAt,
    refreshBreed,
  } = useBreeds();
  const breedId = route.params.breedId;
  const breed = breedsById[breedId];
  const cachedBreedId = breed?.id ?? null;
  const [activeTab, setActiveTab] = useState<DetailTab>('Overview');
  const [refreshError, setRefreshError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOnline || !cachedBreedId) {
      return;
    }
    let active = true;
    setRefreshError(null);
    void refreshBreed(cachedBreedId).catch((error: unknown) => {
      if (active) {
        setRefreshError(
          error instanceof Error
            ? error.message
            : 'Breed details could not refresh.',
        );
      }
    });
    return () => {
      active = false;
    };
  }, [cachedBreedId, isOnline, refreshBreed]);

  const openExternal = useCallback((url: string) => {
    void Linking.openURL(url).catch((error: unknown) => {
      console.warn('Could not open source link.', error);
    });
  }, []);

  const groupName = breed?.groupId ? groupsById[breed.groupId]?.name : null;
  const pageWidth = width - 36;
  const galleryItemLayout = useCallback(
    (_: ArrayLike<unknown> | null | undefined, index: number) => ({
      length: pageWidth,
      offset: pageWidth * index,
      index,
    }),
    [pageWidth],
  );

  if (!breed) {
    return (
      <SafeAreaView
        style={[styles.safeArea, {backgroundColor: theme.background}]}
        edges={['top', 'bottom']}
      >
        <Pressable onPress={navigation.goBack} style={styles.backButton}>
          <Text style={[styles.backText, {color: theme.primary}]}>‹ Back</Text>
        </Pressable>
        <View style={styles.empty}>
          <Text style={[styles.emptyTitle, {color: theme.text}]}>
            Breed not available
          </Text>
          <Text style={[styles.body, {color: theme.muted}]}>
            This breed is not in the saved library. Connect to the internet and
            refresh the list.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={[styles.safeArea, {backgroundColor: theme.background}]}
      edges={['top', 'bottom']}
    >
      <View style={styles.topBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back to breeds"
          onPress={navigation.goBack}
          style={styles.backButton}
        >
          <Text style={[styles.backText, {color: theme.primary}]}>
            ‹ Breeds
          </Text>
        </Pressable>
        <Text style={[styles.topLabel, {color: theme.muted}]}>
          BREED PROFILE
        </Text>
      </View>
      <SyncBanner
        isOnline={isOnline}
        syncStatus={syncStatus}
        syncError={syncError}
        lastSyncedAt={lastSyncedAt}
      />
      {refreshError ? (
        <Text style={[styles.refreshError, {color: theme.warning}]}>
          Details could not refresh; showing saved data. {refreshError}
        </Text>
      ) : null}
      <View style={styles.hero}>
        {breed.images[0] ? (
          <CachedImage
            image={breed.images[0]}
            variant="medium"
            style={styles.heroImage}
            accessibilityLabel={`${breed.name} image`}
          />
        ) : (
          <View
            style={[styles.heroImage, {backgroundColor: theme.surfaceMuted}]}
          />
        )}
        <View style={styles.heroText}>
          <Text style={[styles.breedName, {color: theme.text}]}>
            {breed.name}
          </Text>
          <Text style={[styles.group, {color: theme.primary}]}>
            {groupName ?? 'Dog breed'}
          </Text>
        </View>
      </View>
      <View style={styles.tabs}>
        {(['Overview', 'Traits', 'Gallery'] as const).map(tab => (
          <Pressable
            key={tab}
            accessibilityRole="tab"
            accessibilityState={{selected: activeTab === tab}}
            onPress={() => setActiveTab(tab)}
            style={[
              styles.tab,
              activeTab === tab
                ? {backgroundColor: theme.primary}
                : {backgroundColor: theme.surface},
            ]}
          >
            <Text
              style={[
                styles.tabText,
                {color: activeTab === tab ? theme.primaryText : theme.muted},
              ]}
            >
              {tab}
            </Text>
          </Pressable>
        ))}
      </View>

      {activeTab === 'Gallery' ? (
        <FlatList
          key={`gallery-${breed.id}`}
          horizontal
          pagingEnabled
          data={breed.images}
          keyExtractor={image => image.id}
          getItemLayout={galleryItemLayout}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.galleryList}
          ListEmptyComponent={
            <Text style={[styles.body, {color: theme.muted}]}>
              No gallery images are available offline.
            </Text>
          }
          renderItem={({item, index}) => (
            <View style={[styles.galleryPage, {width: pageWidth}]}>
              <CachedImage
                image={item}
                variant="medium"
                style={styles.galleryImage}
                accessibilityLabel={`${breed.name} gallery image ${index + 1}`}
              />
              <Text style={[styles.galleryCount, {color: theme.muted}]}>
                {index + 1} / {breed.images.length}
              </Text>
              <View
                style={[styles.attribution, {backgroundColor: theme.surface}]}
              >
                <Text style={[styles.attributionTitle, {color: theme.text}]}>
                  Image attribution
                </Text>
                <Text style={[styles.attributionText, {color: theme.muted}]}>
                  {imageAttributionText(item)}
                </Text>
                {item.attribution.sourceUrl ? (
                  <Pressable
                    onPress={() =>
                      openExternal(item.attribution.sourceUrl ?? '')
                    }
                  >
                    <Text style={[styles.link, {color: theme.primary}]}>
                      View image source
                    </Text>
                  </Pressable>
                ) : null}
                {item.attribution.licenseUrl ? (
                  <Pressable
                    onPress={() =>
                      openExternal(item.attribution.licenseUrl ?? '')
                    }
                  >
                    <Text style={[styles.link, {color: theme.primary}]}>
                      View license
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          )}
        />
      ) : (
        <ScrollView
          key={`${activeTab}-${breed.id}`}
          contentContainerStyle={styles.detailContent}
          showsVerticalScrollIndicator={false}
        >
          {activeTab === 'Overview' ? (
            <>
              <SectionTitle>About this breed</SectionTitle>
              <Text style={[styles.body, {color: theme.muted}]}>
                {breed.description || 'No description is available.'}
              </Text>
              <SectionTitle>At a glance</SectionTitle>
              <View style={styles.dataGrid}>
                <DataCard
                  label="Life span"
                  value={rangeText(breed.life, 'years')}
                />
                <DataCard
                  label="Origin"
                  value={valueText(breed.origin?.country ?? null)}
                />
                <DataCard
                  label="Male weight"
                  value={rangeText(breed.maleWeight, 'kg')}
                />
                <DataCard
                  label="Female weight"
                  value={rangeText(breed.femaleWeight, 'kg')}
                />
                <DataCard
                  label="Male height"
                  value={rangeText(breed.maleHeight, 'cm')}
                />
                <DataCard
                  label="Female height"
                  value={rangeText(breed.femaleHeight, 'cm')}
                />
              </View>
              <SectionTitle>Origin story</SectionTitle>
              <View style={[styles.infoBox, {backgroundColor: theme.surface}]}>
                <Text style={[styles.body, {color: theme.text}]}>
                  {[
                    breed.origin?.era,
                    breed.origin?.region,
                    breed.origin?.country,
                  ]
                    .filter((value): value is string => Boolean(value))
                    .join(' · ') || 'Origin details are not listed.'}
                </Text>
              </View>
              <SectionTitle>Coat</SectionTitle>
              <View style={styles.chips}>
                {[
                  breed.coat?.type,
                  breed.coat?.length,
                  ...(breed.coat?.colors ?? []),
                ]
                  .filter((value): value is string => Boolean(value))
                  .map(value => (
                    <Chip key={value} label={value} theme={theme} selected />
                  ))}
                {!breed.coat ||
                (!breed.coat.type &&
                  !breed.coat?.length &&
                  breed.coat.colors.length === 0) ? (
                  <Text style={[styles.body, {color: theme.muted}]}>
                    No coat information is available.
                  </Text>
                ) : null}
              </View>
              {breed.otherNames.length > 0 ? (
                <>
                  <SectionTitle>Also known as</SectionTitle>
                  <Text style={[styles.body, {color: theme.muted}]}>
                    {breed.otherNames.join(', ')}
                  </Text>
                </>
              ) : null}
              {breed.recognizedBy.length > 0 ? (
                <>
                  <SectionTitle>Recognized by</SectionTitle>
                  <View style={styles.chips}>
                    {breed.recognizedBy.map(organization => (
                      <Chip
                        key={organization}
                        label={organization}
                        theme={theme}
                      />
                    ))}
                  </View>
                </>
              ) : null}
              {breed.sources.length > 0 ? (
                <>
                  <SectionTitle>More information</SectionTitle>
                  {breed.sources.map(source => (
                    <Pressable
                      key={source.url}
                      onPress={() => openExternal(source.url)}
                      style={styles.sourceRow}
                    >
                      <Text style={[styles.link, {color: theme.primary}]}>
                        {source.title}
                      </Text>
                    </Pressable>
                  ))}
                </>
              ) : null}
            </>
          ) : (
            <>
              <SectionTitle>Personality at a glance</SectionTitle>
              <Text style={[styles.body, {color: theme.muted}]}>
                Scores are shown on a 1–5 scale; exercise is minutes per day.
              </Text>
              <View style={styles.traits}>
                {traitRows.map(row => (
                  <RangeScale
                    key={row.key}
                    label={row.label}
                    value={breed.traits[row.key]}
                  />
                ))}
                <RangeScale
                  label="Daily exercise"
                  value={breed.traits.exercise_minutes}
                  maximum={180}
                  unit="min/day"
                />
              </View>
              <SectionTitle>Temperament</SectionTitle>
              <View style={styles.chips}>
                {breed.traits.temperament.map(tag => (
                  <Chip key={tag} label={tag} theme={theme} selected />
                ))}
                {breed.traits.temperament.length === 0 ? (
                  <Text style={[styles.body, {color: theme.muted}]}>
                    No temperament tags are listed.
                  </Text>
                ) : null}
              </View>
            </>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  topBar: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginHorizontal: 18,
    minHeight: 40,
  },
  backButton: {
    paddingVertical: 8,
    paddingRight: 12,
  },
  backText: {
    fontSize: 15,
    fontWeight: '700',
  },
  topLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.4,
  },
  refreshError: {
    fontSize: 12,
    marginHorizontal: 20,
    marginTop: 6,
  },
  hero: {
    alignItems: 'center',
    flexDirection: 'row',
    marginHorizontal: 18,
    marginTop: 14,
  },
  heroImage: {
    borderRadius: 18,
    height: 82,
    width: 82,
  },
  heroText: {
    flex: 1,
    paddingHorizontal: 14,
  },
  breedName: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  group: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 5,
  },
  tabs: {
    flexDirection: 'row',
    marginHorizontal: 18,
    marginTop: 16,
  },
  tab: {
    alignItems: 'center',
    borderRadius: 12,
    flex: 1,
    marginRight: 7,
    paddingVertical: 10,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '700',
  },
  detailContent: {
    paddingHorizontal: 20,
    paddingBottom: 32,
    paddingTop: 18,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 10,
    marginTop: 19,
  },
  body: {
    fontSize: 14,
    lineHeight: 21,
  },
  dataGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  dataCard: {
    borderRadius: 14,
    marginBottom: 9,
    minHeight: 70,
    padding: 12,
    width: '48.5%',
  },
  dataLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  dataValue: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 7,
  },
  infoBox: {
    borderRadius: 14,
    padding: 14,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  traits: {
    marginTop: 18,
  },
  sourceRow: {
    paddingVertical: 8,
  },
  link: {
    fontSize: 13,
    fontWeight: '700',
  },
  galleryList: {
    alignItems: 'flex-start',
    paddingHorizontal: 18,
    paddingTop: 14,
  },
  galleryPage: {
    paddingRight: 12,
  },
  galleryImage: {
    borderRadius: 20,
    height: 300,
    width: '100%',
  },
  galleryCount: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 8,
    textAlign: 'right',
  },
  attribution: {
    borderRadius: 16,
    marginTop: 12,
    padding: 14,
  },
  attributionTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  attributionText: {
    fontSize: 12,
    lineHeight: 18,
    marginTop: 5,
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 30,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 10,
  },
});
