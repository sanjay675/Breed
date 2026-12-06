import React, {memo} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import type {Breed} from '../types/dog';
import type {AppTheme} from '../ui/theme';
import {CachedImage} from './CachedImage';

interface BreedCardProps {
  breed: Breed;
  groupName: string;
  theme: AppTheme;
  onPress: (breedId: string) => void;
}

function rangeLabel(
  min: number | null | undefined,
  max: number | null | undefined,
  unit: string,
): string | null {
  if (min == null && max == null) {
    return null;
  }
  if (min != null && max != null) {
    return `${min}–${max} ${unit}`;
  }
  return `${min ?? max} ${unit}`;
}

function BreedCardComponent({
  breed,
  groupName,
  theme,
  onPress,
}: BreedCardProps): React.JSX.Element {
  const image = breed.images[0];
  const life = rangeLabel(breed.life?.min, breed.life?.max, 'yrs');
  const height = rangeLabel(
    breed.maleHeight?.min ?? breed.femaleHeight?.min,
    breed.maleHeight?.max ?? breed.femaleHeight?.max,
    'cm',
  );
  const details = [groupName, life, height].filter(Boolean).join(' · ');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${breed.name}, ${details}`}
      onPress={() => onPress(breed.id)}
      style={({pressed}) => [
        styles.card,
        {
          backgroundColor: theme.surface,
          borderColor: theme.border,
          opacity: pressed ? 0.88 : 1,
        },
      ]}
    >
      {image ? (
        <CachedImage
          image={image}
          style={styles.image}
          accessibilityLabel={`${breed.name} portrait`}
        />
      ) : (
        <View style={[styles.image, {backgroundColor: theme.surfaceMuted}]} />
      )}
      <View style={styles.content}>
        <Text numberOfLines={1} style={[styles.name, {color: theme.text}]}>
          {breed.name}
        </Text>
        <Text numberOfLines={1} style={[styles.details, {color: theme.muted}]}>
          {details || 'Breed information'}
        </Text>
        <View style={styles.tags}>
          {breed.traits.temperament.slice(0, 2).map(tag => (
            <View
              key={tag}
              style={[styles.tag, {backgroundColor: theme.surfaceMuted}]}
            >
              <Text
                numberOfLines={1}
                style={[styles.tagText, {color: theme.muted}]}
              >
                {tag}
              </Text>
            </View>
          ))}
        </View>
      </View>
      <Text
        style={[styles.chevron, {color: theme.muted}]}
        accessibilityElementsHidden
      >
        ›
      </Text>
    </Pressable>
  );
}

export const BreedCard = memo(BreedCardComponent);

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: 'row',
    marginHorizontal: 18,
    marginTop: 10,
    minHeight: 112,
    padding: 10,
  },
  image: {
    borderRadius: 13,
    height: 90,
    width: 90,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
  },
  details: {
    fontSize: 12,
    marginTop: 5,
  },
  tags: {
    flexDirection: 'row',
    marginTop: 8,
  },
  tag: {
    borderRadius: 8,
    marginRight: 5,
    maxWidth: 100,
    paddingHorizontal: 7,
    paddingVertical: 4,
  },
  tagText: {
    fontSize: 10,
  },
  chevron: {
    fontSize: 28,
    paddingHorizontal: 4,
  },
});
