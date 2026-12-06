import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  RefreshControl,
  SectionList,
  StyleSheet,
  Text,
  TextInput,
  View,
  type SectionListData,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import type {RootStackParamList} from '../navigation/types';
import {useBreeds} from '../state/BreedProvider';
import type {Breed, BreedFilters, BreedSize} from '../types/dog';
import {useAppTheme} from '../ui/theme';
import {BreedCard} from '../components/BreedCard';
import {FilterModal} from '../components/FilterModal';
import {SyncBanner} from '../components/SyncBanner';

type Navigation = NativeStackNavigationProp<RootStackParamList, 'Browse'>;

interface BreedSection {
  title: string;
  groupId: string | null;
  data: Breed[];
}

const EMPTY_FILTERS: BreedFilters = {
  groupIds: [],
  sizes: [],
  coatTypes: [],
  temperaments: [],
};

function sizeForBreed(breed: Breed): BreedSize {
  const height =
    breed.maleHeight?.max ??
    breed.femaleHeight?.max ??
    breed.maleHeight?.min ??
    breed.femaleHeight?.min;
  if (height === undefined || height === null) {
    return 'Unknown';
  }
  if (height < 40) {
    return 'Small';
  }
  if (height < 60) {
    return 'Medium';
  }
  return 'Large';
}

function matchesSearch(breed: Breed, query: string): boolean {
  if (!query) {
    return true;
  }
  const normalized = query.trim().toLocaleLowerCase();
  return (
    breed.name.toLocaleLowerCase().includes(normalized) ||
    breed.otherNames.some(name => name.toLocaleLowerCase().includes(normalized))
  );
}

function toggleValue<T extends string>(values: T[], value: T): T[] {
  return values.includes(value)
    ? values.filter(item => item !== value)
    : [...values, value];
}

const selectableSizes: BreedSize[] = ['Small', 'Medium', 'Large', 'Unknown'];

export function BreedListScreen({
  navigation,
}: {
  navigation: Navigation;
}): React.JSX.Element {
  const theme = useAppTheme();
  const {
    breedIds,
    breedsById,
    groupsById,
    hydrated,
    isOnline,
    syncStatus,
    syncError,
    lastSyncedAt,
    sync,
  } = useBreeds();
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [filters, setFilters] = useState<BreedFilters>(EMPTY_FILTERS);
  const [filtersVisible, setFiltersVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(
      () => setDebouncedQuery(query.trim().toLocaleLowerCase()),
      250,
    );
    return () => clearTimeout(timer);
  }, [query]);

  const allBreeds = useMemo(
    () =>
      breedIds
        .map(id => breedsById[id])
        .filter((breed): breed is Breed => Boolean(breed)),
    [breedIds, breedsById],
  );

  const filteredBreeds = useMemo(
    () =>
      allBreeds.filter(breed => {
        if (!matchesSearch(breed, debouncedQuery)) {
          return false;
        }
        if (
          filters.groupIds.length > 0 &&
          !filters.groupIds.includes(breed.groupId ?? '')
        ) {
          return false;
        }
        if (
          filters.sizes.length > 0 &&
          !filters.sizes.includes(sizeForBreed(breed))
        ) {
          return false;
        }
        if (
          filters.coatTypes.length > 0 &&
          !filters.coatTypes.includes(
            breed.coat?.type ?? breed.coat?.length ?? '',
          )
        ) {
          return false;
        }
        if (
          filters.temperaments.length > 0 &&
          !filters.temperaments.some(tag =>
            breed.traits.temperament.includes(tag),
          )
        ) {
          return false;
        }
        return true;
      }),
    [allBreeds, debouncedQuery, filters],
  );

  const sections = useMemo<BreedSection[]>(() => {
    const grouped = new Map<string, BreedSection>();
    for (const breed of filteredBreeds) {
      const groupId = breed.groupId;
      const groupName = groupId ? groupsById[groupId]?.name : null;
      const sectionKey = groupId ?? 'unknown';
      const title = groupName ?? 'Other breeds';
      const section = grouped.get(sectionKey);
      if (section) {
        section.data.push(breed);
      } else {
        grouped.set(sectionKey, {title, groupId, data: [breed]});
      }
    }
    return Array.from(grouped.values()).sort((left, right) =>
      left.title.localeCompare(right.title),
    );
  }, [filteredBreeds, groupsById]);

  const onBreedPress = useCallback(
    (breedId: string) => navigation.navigate('BreedDetails', {breedId}),
    [navigation],
  );

  const toggleFilter = useCallback((key: keyof BreedFilters, value: string) => {
    setFilters(current => {
      switch (key) {
        case 'groupIds':
          return {...current, groupIds: toggleValue(current.groupIds, value)};
        case 'sizes': {
          const size = current.sizes.find(item => item === value);
          if (size) {
            return {...current, sizes: toggleValue(current.sizes, size)};
          }
          const validSize = selectableSizes.find(item => item === value);
          return validSize
            ? {...current, sizes: toggleValue(current.sizes, validSize)}
            : current;
        }
        case 'coatTypes':
          return {...current, coatTypes: toggleValue(current.coatTypes, value)};
        case 'temperaments':
          return {
            ...current,
            temperaments: toggleValue(current.temperaments, value),
          };
      }
    });
  }, []);

  const groupName = useCallback(
    (breed: Breed) =>
      (breed.groupId ? groupsById[breed.groupId]?.name : null) ??
      'Other breeds',
    [groupsById],
  );

  const renderItem = useCallback(
    ({item}: {item: Breed}) => (
      <BreedCard
        breed={item}
        groupName={groupName(item)}
        theme={theme}
        onPress={onBreedPress}
      />
    ),
    [groupName, onBreedPress, theme],
  );

  const renderSectionHeader = useCallback(
    ({section}: {section: SectionListData<Breed, BreedSection>}) => (
      <View style={[styles.sectionHeader, {backgroundColor: theme.background}]}>
        <Text style={[styles.sectionTitle, {color: theme.text}]}>
          {section.title}
        </Text>
        <Text style={[styles.sectionCount, {color: theme.muted}]}>
          {section.data.length}
        </Text>
      </View>
    ),
    [theme],
  );

  const activeFilterCount =
    filters.groupIds.length +
    filters.sizes.length +
    filters.coatTypes.length +
    filters.temperaments.length;

  const header = (
    <View style={styles.header}>
      <View style={styles.brandRow}>
        <View>
          <Text style={[styles.eyebrow, {color: theme.primary}]}>
            TRIPARE AI
          </Text>
          <Text style={[styles.title, {color: theme.text}]}>
            Find your kind
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Refresh breed data"
          disabled={!isOnline || syncStatus === 'syncing'}
          onPress={() => void sync(true)}
          style={[styles.refreshButton, {backgroundColor: theme.surface}]}
        >
          <Text style={[styles.refreshText, {color: theme.primary}]}>
            {syncStatus === 'syncing' ? 'Syncing' : 'Refresh'}
          </Text>
        </Pressable>
      </View>
      <Text style={[styles.subtitle, {color: theme.muted}]}>
        A thoughtful guide to the breeds you’ll love.
      </Text>
      <SyncBanner
        isOnline={isOnline}
        syncStatus={syncStatus}
        syncError={syncError}
        lastSyncedAt={lastSyncedAt}
      />
      <View style={styles.searchRow}>
        <TextInput
          accessibilityLabel="Search breeds"
          value={query}
          onChangeText={setQuery}
          placeholder="Search a breed or other name"
          placeholderTextColor={theme.muted}
          returnKeyType="search"
          style={[
            styles.searchInput,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              color: theme.text,
            },
          ]}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Open filters${
            activeFilterCount ? `, ${activeFilterCount} selected` : ''
          }`}
          onPress={() => setFiltersVisible(true)}
          style={[
            styles.filterButton,
            {
              backgroundColor: activeFilterCount
                ? theme.primary
                : theme.surface,
              borderColor: activeFilterCount ? theme.primary : theme.border,
            },
          ]}
        >
          <Text
            style={[
              styles.filterText,
              {color: activeFilterCount ? theme.primaryText : theme.text},
            ]}
          >
            Filters{activeFilterCount ? ` · ${activeFilterCount}` : ''}
          </Text>
        </Pressable>
      </View>
      <View style={styles.resultRow}>
        <Text style={[styles.resultCount, {color: theme.text}]}>
          {filteredBreeds.length}{' '}
          {filteredBreeds.length === 1 ? 'breed' : 'breeds'}
        </Text>
        {activeFilterCount > 0 ? (
          <Pressable onPress={() => setFilters(EMPTY_FILTERS)}>
            <Text style={[styles.clearLink, {color: theme.primary}]}>
              Clear filters
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={[styles.screen, {backgroundColor: theme.background}]}
    >
      {hydrated && allBreeds.length === 0 && syncStatus === 'syncing' ? (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.loadingText, {color: theme.muted}]}>
            Finding the breed library…
          </Text>
        </View>
      ) : (
        <SectionList
          sections={sections}
          renderItem={renderItem}
          renderSectionHeader={renderSectionHeader}
          keyExtractor={item => item.id}
          ListHeaderComponent={header}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={[styles.emptyTitle, {color: theme.text}]}>
                {hydrated ? 'No matches yet' : 'Getting things ready'}
              </Text>
              <Text style={[styles.emptyCopy, {color: theme.muted}]}>
                {hydrated
                  ? 'Try another search or clear some filters.'
                  : 'Your saved breed library will appear here.'}
              </Text>
            </View>
          }
          refreshControl={
            <RefreshControl
              refreshing={syncStatus === 'syncing'}
              onRefresh={() => void sync(true)}
              tintColor={theme.primary}
              colors={[theme.primary]}
            />
          }
          initialNumToRender={8}
          maxToRenderPerBatch={8}
          updateCellsBatchingPeriod={40}
          windowSize={7}
          removeClippedSubviews={Platform.OS === 'android'}
          stickySectionHeadersEnabled={false}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
        />
      )}
      <FilterModal
        visible={filtersVisible}
        groups={Object.values(groupsById)}
        breeds={allBreeds}
        filters={filters}
        onToggle={toggleFilter}
        onClear={() => setFilters(EMPTY_FILTERS)}
        onClose={() => setFiltersVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  listContent: {
    paddingBottom: 30,
  },
  header: {
    paddingTop: 18,
  },
  brandRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.8,
  },
  title: {
    fontSize: 31,
    fontWeight: '800',
    letterSpacing: -0.8,
    marginTop: 4,
  },
  subtitle: {
    fontSize: 14,
    marginHorizontal: 20,
    marginTop: 6,
  },
  refreshButton: {
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  refreshText: {
    fontSize: 13,
    fontWeight: '700',
  },
  searchRow: {
    alignItems: 'center',
    flexDirection: 'row',
    marginHorizontal: 18,
    marginTop: 16,
  },
  searchInput: {
    borderRadius: 14,
    borderWidth: 1,
    flex: 1,
    fontSize: 14,
    height: 48,
    paddingHorizontal: 14,
  },
  filterButton: {
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    height: 48,
    justifyContent: 'center',
    marginLeft: 8,
    paddingHorizontal: 12,
  },
  filterText: {
    fontSize: 13,
    fontWeight: '700',
  },
  resultRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginHorizontal: 20,
    marginTop: 17,
  },
  resultCount: {
    fontSize: 13,
    fontWeight: '700',
  },
  clearLink: {
    fontSize: 13,
    fontWeight: '700',
  },
  sectionHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginHorizontal: 20,
    marginTop: 18,
    paddingBottom: 2,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  sectionCount: {
    fontSize: 12,
  },
  loading: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  loadingText: {
    fontSize: 14,
    marginTop: 12,
  },
  empty: {
    alignItems: 'center',
    paddingHorizontal: 36,
    paddingTop: 56,
  },
  emptyTitle: {
    fontSize: 19,
    fontWeight: '700',
  },
  emptyCopy: {
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
});
