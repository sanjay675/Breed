import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type {Breed, BreedFilters, BreedGroup, BreedSize} from '../types/dog';
import {useAppTheme} from '../ui/theme';
import {Chip} from './Chip';

const sizes: BreedSize[] = ['Small', 'Medium', 'Large', 'Unknown'];
type FilterKey = keyof BreedFilters;

interface FilterModalProps {
  visible: boolean;
  groups: BreedGroup[];
  breeds: Breed[];
  filters: BreedFilters;
  onToggle: (key: FilterKey, value: string) => void;
  onClear: () => void;
  onClose: () => void;
}

function optionsFromBreeds(
  breeds: Breed[],
  selector: (breed: Breed) => string | null,
): string[] {
  return Array.from(
    new Set(
      breeds
        .map(selector)
        .filter((value): value is string => value !== null && value.length > 0),
    ),
  ).sort((left, right) => left.localeCompare(right));
}

export function FilterModal({
  visible,
  groups,
  breeds,
  filters,
  onToggle,
  onClear,
  onClose,
}: FilterModalProps): React.JSX.Element {
  const theme = useAppTheme();
  const coatOptions = optionsFromBreeds(
    breeds,
    breed => breed.coat?.type ?? breed.coat?.length ?? null,
  );
  const temperamentOptions = Array.from(
    new Set(breeds.flatMap(breed => breed.traits.temperament)),
  ).sort((left, right) => left.localeCompare(right));

  const renderOptions = (
    title: string,
    key: FilterKey,
    values: Array<{id: string; label: string}>,
  ): React.JSX.Element => (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, {color: theme.text}]}>{title}</Text>
      <View style={styles.options}>
        {values.map(option => (
          <Chip
            key={option.id}
            label={option.label}
            theme={theme}
            selected={filters[key].some(value => value === option.id)}
            onPress={() => onToggle(key, option.id)}
          />
        ))}
      </View>
    </View>
  );

  return (
    <Modal
      animationType="slide"
      transparent
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.scrim}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.sheet, {backgroundColor: theme.background}]}>
          <View style={styles.heading}>
            <View>
              <Text style={[styles.title, {color: theme.text}]}>Filters</Text>
              <Text style={[styles.subtitle, {color: theme.muted}]}>
                Choose any combination
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close filters"
              onPress={onClose}
              style={[styles.close, {backgroundColor: theme.surfaceMuted}]}
            >
              <Text style={{color: theme.text}}>Done</Text>
            </Pressable>
          </View>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {renderOptions(
              'Breed group',
              'groupIds',
              groups.map(group => ({id: group.id, label: group.name})),
            )}
            {renderOptions(
              'Size',
              'sizes',
              sizes.map(size => ({id: size, label: size})),
            )}
            {renderOptions(
              'Coat',
              'coatTypes',
              coatOptions.map(coat => ({id: coat, label: coat})),
            )}
            {renderOptions(
              'Temperament',
              'temperaments',
              temperamentOptions.map(tag => ({id: tag, label: tag})),
            )}
          </ScrollView>
          <Pressable
            accessibilityRole="button"
            onPress={onClear}
            style={[styles.clear, {borderColor: theme.border}]}
          >
            <Text style={[styles.clearText, {color: theme.primary}]}>
              Clear all filters
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: {
    backgroundColor: 'rgba(0,0,0,0.42)',
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    maxHeight: '88%',
    paddingBottom: 28,
    paddingHorizontal: 20,
    paddingTop: 22,
  },
  heading: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 13,
    marginTop: 3,
  },
  close: {
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  scrollContent: {
    paddingBottom: 12,
  },
  section: {
    marginTop: 10,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 10,
  },
  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  clear: {
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 8,
    paddingVertical: 13,
  },
  clearText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
