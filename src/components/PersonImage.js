import { mediaUrl } from '../lib/media';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';

/** A person's real photo, or a neutral icon. Never a stock photo of someone else. */
export default function PersonImage({ uri: stored, style }) {
  // Server pictures need the API address; a signed-in user's own file stays as is.
  // A path that cannot load on this phone simply falls back to the icon.
  const uri = mediaUrl(stored) || stored;
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [uri]);

  const flat = StyleSheet.flatten(style) || {};
  const width = Number(flat.width) || 40;
  const height = Number(flat.height) || width;
  const size = { width, height, borderRadius: flat.borderRadius ?? Math.min(width, height) / 2 };

  if (uri && !failed) {
    return <Image source={{ uri }} contentFit="cover" onError={() => setFailed(true)} style={[size, style]} />;
  }
  return (
    <View style={[size, style, { backgroundColor: '#F6E6D6', alignItems: 'center', justifyContent: 'center' }]}>
      <Ionicons name="person" size={Math.round(Math.min(width, height) * 0.5)} color="#BF824F" />
    </View>
  );
}
