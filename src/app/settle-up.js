import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { Stack, useLocalSearchParams, useFocusEffect } from 'expo-router';
import PrimaryButton from '../components/PrimaryButton';
import EmptyState from '../components/EmptyState';
import Loading from '../components/Loading';
import ErrorState from '../components/ErrorState';
import { colors } from '../theme';
import { supabase } from '../lib/supabase';
import { fetchGroupData, nameOf } from '../lib/groupData';
import { computeBalances, computeSettlements, formatRs } from '../utils/settlement';

export default function SettleUpScreen() {
  const { groupId } = useLocalSearchParams();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [actionError, setActionError] = useState('');

  const load = useCallback(async () => {
    try {
      const result = await fetchGroupData(groupId);
      setData(result);
      setFailed(false);
    } catch (e) {
      setFailed(true);
    }
    setLoading(false);
  }, [groupId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  // real-time: another member's payment or expense updates this screen
  useEffect(() => {
    const channel = supabase
      .channel('settle-up-' + groupId)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'expenses', filter: `group_id=eq.${groupId}` }, load)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'settlements', filter: `group_id=eq.${groupId}` }, load)
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [groupId, load]);

  const markPaid = async (p) => {
    setActionError('');
    const { error } = await supabase.from('settlements').insert({
      group_id: groupId,
      from_user: p.from,
      to_user: p.to,
      amount: p.amount,
    });
    if (error) return setActionError('Could not record the payment. Check your internet and try again.');
    load();
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <Stack.Screen options={{ title: 'Settle Up' }} />
        <Loading />
      </View>
    );
  }
  if (failed || !data) {
    return (
      <View style={styles.container}>
        <Stack.Screen options={{ title: 'Settle Up' }} />
        <ErrorState
          onRetry={() => {
            setLoading(true);
            load();
          }}
        />
      </View>
    );
  }

  const { members, expenses, settlements } = data;
  const memberIds = members.map((m) => m.id);
  const payments = computeSettlements(computeBalances(memberIds, expenses, settlements));
  const allSettled = expenses.length > 0 && payments.length === 0;

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }}>
      <Stack.Screen options={{ title: 'Settle Up' }} />

      {payments.length === 0 && <EmptyState message="Everyone is settled up." />}

      {allSettled && (
        <View style={styles.settled}>
          <Text style={styles.settledText}>✓ Group Settled</Text>
        </View>
      )}

      {!!actionError && <Text style={styles.error}>{actionError}</Text>}

      {payments.map((p) => (
        <View key={`${p.from}-${p.to}`} style={styles.card}>
          <Text style={styles.text}>
            {nameOf(members, p.from)} pays {nameOf(members, p.to)} {formatRs(p.amount)}
          </Text>
          <PrimaryButton
            title="Mark as Paid"
            onPress={() => markPaid(p)}
            style={{ marginTop: 10, paddingVertical: 10 }}
          />
        </View>
      ))}

      {settlements.length > 0 && (
        <>
          <Text style={styles.heading}>Recorded payments</Text>
          {settlements.map((s) => (
            <View key={s.id} style={styles.card}>
              <Text style={[styles.text, styles.doneText]}>
                {nameOf(members, s.from_user)} paid {nameOf(members, s.to_user)} {formatRs(s.amount)}
              </Text>
              <Text style={styles.paidLabel}>Paid</Text>
            </View>
          ))}
        </>
      )}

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
  doneText: { color: colors.muted },
  paidLabel: { color: colors.green, fontWeight: '700', marginTop: 8 },
  heading: { fontSize: 15, fontWeight: '700', color: colors.text, marginTop: 8, marginBottom: 10 },
  error: { color: colors.red, marginBottom: 12 },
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