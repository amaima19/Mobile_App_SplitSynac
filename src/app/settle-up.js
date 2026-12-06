import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import PrimaryButton from '../components/PrimaryButton';
import EmptyState from '../components/EmptyState';
import { colors } from '../theme';
import { findGroup, expenses as allExpenses, getUserName } from '../data/dummyData';
import { computeBalances, computeSettlements, formatRs } from '../utils/settlement';

export default function SettleUpScreen() {
  const { groupId, name } = useLocalSearchParams();
  const group = findGroup(groupId, name);
  const expenses = allExpenses.filter((e) => e.groupId === groupId);
  const payments = computeSettlements(computeBalances(group.members, expenses));

  const [paid, setPaid] = useState([]); // keys of payments marked as paid
  const keyOf = (p) => `${p.from}-${p.to}`;
  const allPaid = payments.length > 0 && payments.every((p) => paid.includes(keyOf(p)));

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }}>
      <Stack.Screen options={{ title: 'Settle Up' }} />

      {payments.length === 0 && <EmptyState message="Everyone is settled up." />}

      {allPaid && (
        <View style={styles.settled}>
          <Text style={styles.settledText}>✓ Group Settled</Text>
        </View>
      )}

      {payments.map((p) => {
        const done = paid.includes(keyOf(p));
        return (
          <View key={keyOf(p)} style={styles.card}>
            <Text style={[styles.text, done && styles.doneText]}>
              {getUserName(p.from)} pays {getUserName(p.to)} {formatRs(p.amount)}
            </Text>
            {done ? (
              <Text style={styles.paidLabel}>Paid</Text>
            ) : (
              <PrimaryButton
                title="Mark as Paid"
                onPress={() => setPaid([...paid, keyOf(p)])}
                style={{ marginTop: 10, paddingVertical: 10 }}
              />
            )}
          </View>
        );
      })}

      {payments.length > 0 && (
        <Text style={styles.note}>No real money moves. The app only records payments.</Text>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  card: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  text: { fontSize: 16, color: colors.text, fontWeight: '600' },
  doneText: { textDecorationLine: 'line-through', color: colors.muted },
  paidLabel: { color: colors.green, fontWeight: '700', marginTop: 8 },
  settled: {
    backgroundColor: '#DDF3E6',
    padding: 14,
    borderRadius: 12,
    marginBottom: 14,
    alignItems: 'center',
  },
  settledText: { color: colors.green, fontWeight: '800', fontSize: 16 },
  note: { color: colors.muted, textAlign: 'center', marginTop: 10, fontSize: 13 },
});