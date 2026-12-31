import React, { useCallback, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import EmptyState from '../../components/EmptyState';
import BalanceBadge from '../../components/BalanceBadge';
import InputModal from '../../components/InputModal';
import Loading from '../../components/Loading';
import ErrorState from '../../components/ErrorState';
import { colors } from '../../theme';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { computeBalances } from '../../utils/settlement';

export default function GroupsScreen() {
  const router = useRouter();
  const { userId } = useAuth();

  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [error, setError] = useState('');

  // one query: my groups with their members, expenses and payments
  const load = useCallback(async () => {
    const { data, error: loadError } = await supabase
      .from('groups')
      .select('id, name, created_by, group_members(user_id), expenses(*), settlements(*)')
      .order('created_at', { ascending: false });
    if (loadError) {
      setFailed(true);
    } else {
      setGroups(data);
      setFailed(false);
    }
    setLoading(false);
  }, []);

  // reload every time this screen comes into view
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const retry = () => {
    setLoading(true);
    setFailed(false);
    load();
  };

  const handleCreate = async (name) => {
    if (!name) return setError('Please enter a group name.');
    const { data: group, error: groupError } = await supabase
      .from('groups')
      .insert({ name, created_by: userId })
      .select()
      .single();
    if (groupError) return setError('Could not create the group. Try again.');

    const { error: memberError } = await supabase
      .from('group_members')
      .insert({ group_id: group.id, user_id: userId });
    if (memberError) return setError('Could not add you to the group. Try again.');

    setError('');
    setShowCreate(false);
    load();
  };

  const myBalance = (group) => {
    const memberIds = group.group_members.map((m) => m.user_id);
    return computeBalances(memberIds, group.expenses, group.settlements)[userId] ?? 0;
  };

  if (loading) return <Loading />;
  if (failed) return <ErrorState onRetry={retry} />;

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
              <Text style={styles.members}>{item.group_members.length} members</Text>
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