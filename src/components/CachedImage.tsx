import React, {useEffect, useState} from 'react';
import {
  Image,
  StyleSheet,
  View,
  type ImageStyle,
  type StyleProp,
} from 'react-native';
import {cachedImageUri} from '../data/imageCache';
import type {BreedImage} from '../types/dog';
import {useAppTheme} from '../ui/theme';

interface CachedImageProps {
  image: BreedImage;
  variant?: 'thumb' | 'medium' | 'large';
  style: StyleProp<ImageStyle>;
  accessibilityLabel: string;
}

export function CachedImage({
  image,
  variant = 'thumb',
  style,
  accessibilityLabel,
}: CachedImageProps): React.JSX.Element {
  const theme = useAppTheme();
  const url =
    (variant === 'thumb' ? image.thumb : null) ??
    (variant === 'large' ? image.large : null) ??
    image.medium ??
    image.url;
  const [cachedUri, setCachedUri] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setCachedUri(null);
    setFailed(false);
    void cachedImageUri(url)
      .then(uri => {
        if (active && uri) {
          setCachedUri(uri);
        }
      })
      .catch((error: unknown) => {
        console.warn('Image cache operation failed.', error);
      });
    return () => {
      active = false;
    };
  }, [url]);

  if (failed) {
    return (
      <View
        style={[
          styles.placeholder,
          style,
          {backgroundColor: theme.surfaceMuted},
        ]}
      />
    );
  }

  return (
    <Image
      source={{uri: cachedUri ?? url}}
      style={style}
      resizeMode="cover"
      accessibilityLabel={accessibilityLabel}
      onError={() => setFailed(true)}
    />
  );
}

const styles = StyleSheet.create({
  placeholder: {
    minHeight: 80,
  },
});
