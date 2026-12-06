import React, { useState } from 'react';
import {
  View, Text, TextInput, ScrollView, TouchableOpacity, Alert, StyleSheet,
} from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import PrimaryButton from '../components/PrimaryButton';
import { colors } from '../theme';
import { findGroup, currentUserId, getUserName } from '../data/dummyData';
import { formatRs } from '../utils/settlement';

function Chip({ label, selected, onPress }) {
  return (
    <TouchableOpacity onPress={onPress} style={[styles.chip, selected && styles.chipActive]}>
      <Text style={[styles.chipText, selected && styles.chipTextActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

export default function AddExpenseScreen() {
  const router = useRouter();
  const { groupId, name } = useLocalSearchParams();
  const group = findGroup(groupId, name);

  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [paidBy, setPaidBy] = useState(currentUserId);
  const [sharedBy, setSharedBy] = useState(group.members);
  const [error, setError] = useState('');

  const toggleShare = (id) =>
    setSharedBy(sharedBy.includes(id) ? sharedBy.filter((x) => x !== id) : [...sharedBy, id]);

  const amountPaisa = Math.round((parseFloat(amount) || 0) * 100);
  const perPerson = sharedBy.length ? amountPaisa / sharedBy.length : 0;

  const handleSave = () => {
    if (!title.trim()) return setError('Please enter a title.');
    if (!(amountPaisa > 0)) return setError('Please enter a valid amount.');
    if (sharedBy.length === 0) return setError('Select at least one member to share the cost.');
    setError('');
    // Static version: nothing is saved yet (Firestore write comes later)
    Alert.alert('Expense added', `"${title.trim()}" for ${formatRs(amountPaisa)} (demo only).`, [
      { text: 'OK', onPress: () => router.back() },
    ]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }}>
      <Stack.Screen options={{ title: 'Add Expense' }} />

      <Text style={styles.label}>Title</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g. Dinner"
        value={title}
        onChangeText={setTitle}
      />

      <Text style={styles.label}>Amount (Rs)</Text>
      <TextInput
        style={styles.input}
        placeholder="0"
        value={amount}
        onChangeText={setAmount}
        keyboardType="numeric"
      />

      <Text style={styles.label}>Date (YYYY-MM-DD)</Text>
      <TextInput style={styles.input} value={date} onChangeText={setDate} />

      <Text style={styles.label}>Paid by</Text>
      <View style={styles.chipRow}>
        {group.members.map((id) => (
          <Chip key={id} label={getUserName(id)} selected={paidBy === id} onPress={() => setPaidBy(id)} />
        ))}
      </View>

      <Text style={styles.label}>Shared by (equal split)</Text>
      <View style={styles.chipRow}>
        {group.members.map((id) => (
          <Chip
            key={id}
            label={getUserName(id)}
            selected={sharedBy.includes(id)}
            onPress={() => toggleShare(id)}
          />
        ))}
      </View>

      {amountPaisa > 0 && sharedBy.length > 0 && (
        <Text style={styles.preview}>Each person pays {formatRs(perPerson)}</Text>
      )}

      {!!error && <Text style={styles.error}>{error}</Text>}

      <PrimaryButton title="Save Expense" onPress={handleSave} style={{ marginTop: 20 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  label: { fontWeight: '600', color: colors.text, marginTop: 14, marginBottom: 6 },
  input: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap' },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    marginRight: 8,
    marginBottom: 8,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { color: colors.text },
  chipTextActive: { color: '#fff', fontWeight: '600' },
  preview: { marginTop: 8, color: colors.primary, fontWeight: '600' },
  error: { color: colors.red, marginTop: 12 },
});