import React, { useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import EmptyState from '../../components/EmptyState';
import BalanceBadge from '../../components/BalanceBadge';
import InputModal from '../../components/InputModal';
import { colors } from '../../theme';
import { groups as initialGroups, expenses, currentUserId } from '../../data/dummyData';
import { computeBalances } from '../../utils/settlement';

export default function GroupsScreen() {
  const router = useRouter();
  const [groups, setGroups] = useState(
    initialGroups.filter((g) => g.members.includes(currentUserId))
  );
  const [showCreate, setShowCreate] = useState(false);
  const [error, setError] = useState('');

  const handleCreate = (name) => {
    if (!name) return setError('Please enter a group name.');
    setGroups([
      ...groups,
      { id: 'g' + Date.now(), name, createdBy: currentUserId, members: [currentUserId] },
    ]);
    setError('');
    setShowCreate(false);
  };

  const myBalance = (group) => {
    const groupExpenses = expenses.filter((e) => e.groupId === group.id);
    return computeBalances(group.members, groupExpenses)[currentUserId] ?? 0;
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={groups}
        keyExtractor={(g) => g.id}
        contentContainerStyle={{ padding: 16 }}
        ListEmptyComponent={
          <EmptyState message="You are not in any group yet. Tap + to create one." />
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.card}
            activeOpacity={0.8}
            onPress={() =>
              router.push({ pathname: '/group/[id]', params: { id: item.id, name: item.name } })
            }
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.groupName}>{item.name}</Text>
              <Text style={styles.members}>{item.members.length} members</Text>
            </View>
            <BalanceBadge balance={myBalance(item)} />
          </TouchableOpacity>
        )}
      />

      <TouchableOpacity
        style={styles.fab}
        onPress={() => {
          setError('');
          setShowCreate(true);
        }}
      >
        <Ionicons name="add" size={30} color="#fff" />
      </TouchableOpacity>

      <InputModal
        visible={showCreate}
        title="Create Group"
        placeholder='e.g. "Murree Trip"'
        confirmText="Create"
        error={error}
        onCancel={() => setShowCreate(false)}
        onSubmit={handleCreate}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  card: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  groupName: { fontSize: 17, fontWeight: '700', color: colors.text },
  members: { color: colors.muted, marginTop: 2 },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 24,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
});