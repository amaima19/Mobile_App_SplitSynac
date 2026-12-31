import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { Stack, useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import PrimaryButton from '../../components/PrimaryButton';
import EmptyState from '../../components/EmptyState';
import BalanceBadge from '../../components/BalanceBadge';
import InputModal from '../../components/InputModal';
import Loading from '../../components/Loading';
import ErrorState from '../../components/ErrorState';
import { colors } from '../../theme';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { fetchGroupData, nameOf } from '../../lib/groupData';
import { computeBalances, formatRs } from '../../utils/settlement';

const TABS = ['Expenses', 'Balances', 'Members'];

export default function GroupDetailsScreen() {
  const router = useRouter();
  const { userId } = useAuth();
  const { id, name } = useLocalSearchParams();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [tab, setTab] = useState('Expenses');
  const [showAdd, setShowAdd] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const result = await fetchGroupData(id);
      setData(result);
      setFailed(false);
    } catch (e) {
      setFailed(true);
    }
    setLoading(false);
  }, [id]);

  // reload when the screen comes back into view (for example after Add Expense)
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  // real-time: reload whenever another member changes this group's data
  useEffect(() => {
    const channel = supabase
      .channel('group-details-' + id)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'expenses', filter: `group_id=eq.${id}` }, load)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'settlements', filter: `group_id=eq.${id}` }, load)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'group_members', filter: `group_id=eq.${id}` }, load)
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [id, load]);

  const retry = () => {
    setLoading(true);
    setFailed(false);
    load();
  };

  const title = data ? data.group.name : name || 'Group';

  if (loading) {
    return (
      <View style={styles.container}>
        <Stack.Screen options={{ title }} />
        <Loading />
      </View>
    );
  }
  if (failed || !data) {
    return (
      <View style={styles.container}>
        <Stack.Screen options={{ title }} />
        <ErrorState onRetry={retry} />
      </View>
    );
  }

  const { group, members, expenses, settlements } = data;
  const memberIds = members.map((m) => m.id);
  const balances = computeBalances(memberIds, expenses, settlements);
  const total = expenses.reduce((sum, e) => sum + e.amount, 0);
  const isCreator = group.created_by === userId;

  const handleAddMember = async (email) => {
    const clean = email.trim().toLowerCase();
    if (!clean) return setError('Please enter an email.');

    const { data: found, error: searchError } = await supabase
      .from('profiles')
      .select('id')
      .eq('email', clean)
      .maybeSingle();
    if (searchError) return setError('Could not search. Check your internet and try again.');
    if (!found) return setError('No user found with this email');
    if (memberIds.includes(found.id)) return setError('This user is already in the group');

    const { error: insertError } = await supabase
      .from('group_members')
      .insert({ group_id: id, user_id: found.id });
    if (insertError) return setError('Could not add the member. Try again.');

    setError('');
    setShowAdd(false);
    load();
  };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: group.name }} />

      {/* Tab switcher */}
      <View style={styles.tabs}>
        {TABS.map((t) => (
          <TouchableOpacity
            key={t}
            style={[styles.tab, tab === t && styles.tabActive]}
            onPress={() => setTab(t)}
          >
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>{t}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={{ padding: 16 }}>
        {/* EXPENSES */}
        {tab === 'Expenses' && (
          <>
            {expenses.length === 0 ? (
              <EmptyState message="No expenses yet. Tap Add Expense." />
            ) : (
              expenses.map((e) => (
                <View key={e.id} style={styles.card}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>{e.title}</Text>
                    <Text style={styles.sub}>
                      Paid by {nameOf(members, e.paid_by)} • {e.date}
                    </Text>
                  </View>
                  <Text style={styles.amount}>{formatRs(e.amount)}</Text>
                </View>
              ))
            )}
            <PrimaryButton
              title="Add Expense"
              onPress={() =>
                router.push({ pathname: '/add-expense', params: { groupId: id, name: group.name } })
              }
              style={{ marginTop: 8 }}
            />
          </>
        )}

        {/* BALANCES */}
        {tab === 'Balances' && (
          <>
            <View style={styles.totalCard}>
              <Text style={styles.totalLabel}>Total group spending</Text>
              <Text style={styles.totalValue}>{formatRs(total)}</Text>
            </View>
            {members.map((m) => (
              <View key={m.id} style={styles.card}>
                <Text style={[styles.cardTitle, { flex: 1 }]}>
                  {m.name}
                  {m.id === userId ? ' (You)' : ''}
                </Text>
                <BalanceBadge balance={balances[m.id] ?? 0} />
              </View>
            ))}
            <PrimaryButton
              title="Settle Up"
              onPress={() =>
                router.push({ pathname: '/settle-up', params: { groupId: id, name: group.name } })
              }
              style={{ marginTop: 8 }}
            />
          </>
        )}

        {/* MEMBERS */}
        {tab === 'Members' && (
          <>
            {members.map((m) => (
              <View key={m.id} style={styles.card}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{m.name}</Text>
                  <Text style={styles.sub}>{m.email}</Text>
                </View>
                {m.id === group.created_by && <Text style={styles.creator}>Creator</Text>}
              </View>
            ))}
            {isCreator && (
              <PrimaryButton
                title="Add Member"
                onPress={() => {
                  setError('');
                  setShowAdd(true);
                }}
                style={{ marginTop: 8 }}
              />
            )}
          </>
        )}
      </ScrollView>

      <InputModal
        visible={showAdd}
        title="Add Member"
        placeholder="Registered email"
        confirmText="Add"
        error={error}
        keyboardType="email-address"
        autoCapitalize="none"
        onCancel={() => setShowAdd(false)}
        onSubmit={handleAddMember}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  tabs: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  tab: { flex: 1, paddingVertical: 14, alignItems: 'center' },
  tabActive: { borderBottomWidth: 3, borderColor: colors.primary },
  tabText: { color: colors.muted, fontWeight: '600' },
  tabTextActive: { color: colors.primary },
  card: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardTitle: { fontSize: 16, fontWeight: '600', color: colors.text },
  sub: { color: colors.muted, marginTop: 2, fontSize: 13 },
  amount: { fontSize: 16, fontWeight: '700', color: colors.text },
  totalCard: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    padding: 18,
    marginBottom: 14,
    alignItems: 'center',
  },
  totalLabel: { color: '#D8EEE8' },
  totalValue: { color: '#fff', fontSize: 28, fontWeight: '800', marginTop: 4 },
  creator: { color: colors.primary, fontWeight: '700', fontSize: 12 },
});