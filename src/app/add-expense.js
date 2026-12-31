import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import PrimaryButton from '../components/PrimaryButton';
import Loading from '../components/Loading';
import ErrorState from '../components/ErrorState';
import { colors } from '../theme';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { fetchGroupData } from '../lib/groupData';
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
  const { userId } = useAuth();
  const { groupId } = useLocalSearchParams();

  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [paidBy, setPaidBy] = useState(userId);
  const [sharedBy, setSharedBy] = useState([]);
  const [error, setError] = useState('');

  const loadMembers = async () => {
    try {
      const result = await fetchGroupData(groupId);
      setMembers(result.members);
      setSharedBy(result.members.map((m) => m.id)); // everyone shares by default
      setFailed(false);
    } catch (e) {
      setFailed(true);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadMembers();
  }, [groupId]);

  const toggleShare = (id) =>
    setSharedBy(sharedBy.includes(id) ? sharedBy.filter((x) => x !== id) : [...sharedBy, id]);

  const amountPaisa = Math.round((parseFloat(amount) || 0) * 100);
  const perPerson = sharedBy.length ? amountPaisa / sharedBy.length : 0;

  const handleSave = async () => {
    if (saving) return;
    if (!title.trim()) return setError('Please enter a title.');
    if (!(amountPaisa > 0)) return setError('Please enter a valid amount.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return setError('Date must look like 2026-12-30.');
    if (sharedBy.length === 0) return setError('Select at least one member to share the cost.');
    setError('');
    setSaving(true);

    const { error: saveError } = await supabase.from('expenses').insert({
      group_id: groupId,
      title: title.trim(),
      amount: amountPaisa,
      date,
      paid_by: paidBy,
      shared_by: sharedBy,
    });
    setSaving(false);

    if (saveError) return setError('Could not save the expense. Check your internet and try again.');
    router.back(); // other members see it instantly through real-time
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <Stack.Screen options={{ title: 'Add Expense' }} />
        <Loading />
      </View>
    );
  }
  if (failed) {
    return (
      <View style={styles.container}>
        <Stack.Screen options={{ title: 'Add Expense' }} />
        <ErrorState
          onRetry={() => {
            setLoading(true);
            loadMembers();
          }}
        />
      </View>
    );
  }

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
        {members.map((m) => (
          <Chip key={m.id} label={m.name} selected={paidBy === m.id} onPress={() => setPaidBy(m.id)} />
        ))}
      </View>

      <Text style={styles.label}>Shared by (equal split)</Text>
      <View style={styles.chipRow}>
        {members.map((m) => (
          <Chip
            key={m.id}
            label={m.name}
            selected={sharedBy.includes(m.id)}
            onPress={() => toggleShare(m.id)}
          />
        ))}
      </View>

      {amountPaisa > 0 && sharedBy.length > 0 && (
        <Text style={styles.preview}>Each person pays {formatRs(perPerson)}</Text>
      )}

      {!!error && <Text style={styles.error}>{error}</Text>}

      <PrimaryButton
        title={saving ? 'Saving…' : 'Save Expense'}
        onPress={handleSave}
        style={{ marginTop: 20 }}
      />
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