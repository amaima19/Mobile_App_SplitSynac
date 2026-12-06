import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import PrimaryButton from '../../components/PrimaryButton';
import EmptyState from '../../components/EmptyState';
import BalanceBadge from '../../components/BalanceBadge';
import InputModal from '../../components/InputModal';
import { colors } from '../../theme';
import {
  findGroup, expenses as allExpenses, users, currentUserId, getUser, getUserName,
} from '../../data/dummyData';
import { computeBalances, formatRs } from '../../utils/settlement';

const TABS = ['Expenses', 'Balances', 'Members'];

export default function GroupDetailsScreen() {
  const router = useRouter();
  const { id, name } = useLocalSearchParams();
  const group = findGroup(id, name);

  const [tab, setTab] = useState('Expenses');
  const [memberIds, setMemberIds] = useState(group.members);
  const [showAdd, setShowAdd] = useState(false);
  const [error, setError] = useState('');

  const expenses = allExpenses.filter((e) => e.groupId === id);
  const balances = computeBalances(memberIds, expenses);
  const total = expenses.reduce((sum, e) => sum + e.amount, 0);
  const isCreator = group.createdBy === currentUserId;

  const handleAddMember = (email) => {
    const found = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (!found) return setError('No user found with this email');
    if (memberIds.includes(found.id)) return setError('This user is already in the group');
    setMemberIds([...memberIds, found.id]);
    setError('');
    setShowAdd(false);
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
                      Paid by {getUserName(e.paidBy)} • {e.date}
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
            {memberIds.map((mid) => (
              <View key={mid} style={styles.card}>
                <Text style={[styles.cardTitle, { flex: 1 }]}>
                  {getUserName(mid)}
                  {mid === currentUserId ? ' (You)' : ''}
                </Text>
                <BalanceBadge balance={balances[mid] ?? 0} />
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
            {memberIds.map((mid) => (
              <View key={mid} style={styles.card}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{getUserName(mid)}</Text>
                  <Text style={styles.sub}>{getUser(mid)?.email}</Text>
                </View>
                {mid === group.createdBy && <Text style={styles.creator}>Creator</Text>}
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