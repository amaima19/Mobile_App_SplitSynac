import React, { useEffect, useState } from 'react';
import { Modal, View, Text, TextInput, StyleSheet } from 'react-native';
import PrimaryButton from './PrimaryButton';
import { colors } from '../theme';

export default function InputModal({
  visible,
  title,
  placeholder,
  confirmText = 'Confirm',
  error,
  keyboardType = 'default',
  autoCapitalize = 'sentences',
  onCancel,
  onSubmit,
}) {
  const [text, setText] = useState('');

  // clear the text box whenever the pop-up closes
  useEffect(() => {
    if (!visible) setText('');
  }, [visible]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.title}>{title}</Text>
          <TextInput
            style={styles.input}
            placeholder={placeholder}
            value={text}
            onChangeText={setText}
            keyboardType={keyboardType}
            autoCapitalize={autoCapitalize}
            autoFocus
          />
          {!!error && <Text style={styles.error}>{error}</Text>}
          <View style={styles.row}>
            <PrimaryButton
              title="Cancel"
              variant="outline"
              onPress={onCancel}
              style={{ flex: 1, marginRight: 8 }}
            />
            <PrimaryButton
              title={confirmText}
              onPress={() => onSubmit(text.trim())}
              style={{ flex: 1, marginLeft: 8 }}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    padding: 24,
  },
  card: { backgroundColor: colors.card, borderRadius: 14, padding: 20 },
  title: { fontSize: 18, fontWeight: '700', color: colors.text, marginBottom: 12 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  error: { color: colors.red, marginTop: 8 },
  row: { flexDirection: 'row', marginTop: 16 },
});