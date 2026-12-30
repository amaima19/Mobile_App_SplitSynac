import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import PrimaryButton from './PrimaryButton';
import { colors } from '../theme';

export default function ErrorState({
  message = 'Could not load data. Check your internet and try again.',
  onRetry,
}) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.text}>{message}</Text>
      <PrimaryButton title="Retry" onPress={onRetry} style={{ marginTop: 16, paddingHorizontal: 32 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 32, alignItems: 'center' },
  text: { color: colors.muted, fontSize: 15, textAlign: 'center' },
});