import { supabase } from './supabase';

// Loads a group, its members (with names), expenses and recorded payments.
export async function fetchGroupData(groupId) {
  const [g, m, e, s] = await Promise.all([
    supabase.from('groups').select('*').eq('id', groupId).single(),
    supabase.from('group_members').select('user_id, profiles(id, name, email)').eq('group_id', groupId),
    supabase
      .from('expenses')
      .select('*')
      .eq('group_id', groupId)
      .order('date', { ascending: false })
      .order('created_at', { ascending: false }),
    supabase.from('settlements').select('*').eq('group_id', groupId).order('created_at'),
  ]);

  const error = g.error || m.error || e.error || s.error;
  if (error) throw error;

  return {
    group: g.data,
    members: m.data.map((row) => row.profiles).filter(Boolean),
    expenses: e.data,
    settlements: s.data,
  };
}

export const nameOf = (members, id) => {
  const found = members.find((m) => m.id === id);
  return found ? found.name : 'Unknown';
};