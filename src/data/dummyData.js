export const currentUserId = 'u1';

export const users = [
  { id: 'u1', name: 'Amaima Iqbal', email: 'amaima@example.com' },
  { id: 'u2', name: 'Ali Raza', email: 'ali@example.com' },
  { id: 'u3', name: 'Sara Khan', email: 'sara@example.com' },
  { id: 'u4', name: 'Hamza Malik', email: 'hamza@example.com' },
];

export const groups = [
  { id: 'g1', name: 'Murree Trip', createdBy: 'u1', members: ['u1', 'u2', 'u3', 'u4'] },
  { id: 'g2', name: 'Hostel Mess', createdBy: 'u2', members: ['u1', 'u2', 'u3'] },
];

export const expenses = [
  { id: 'e1', groupId: 'g1', title: 'Hotel booking', amount: 2400000, date: '2026-11-02', paidBy: 'u1', sharedBy: ['u1', 'u2', 'u3', 'u4'] },
  { id: 'e2', groupId: 'g1', title: 'Dinner at Pindi Point', amount: 800000, date: '2026-11-02', paidBy: 'u2', sharedBy: ['u1', 'u2', 'u3', 'u4'] },
  { id: 'e3', groupId: 'g1', title: 'Fuel', amount: 1200000, date: '2026-11-03', paidBy: 'u3', sharedBy: ['u1', 'u2', 'u3', 'u4'] },
  { id: 'e4', groupId: 'g2', title: 'Mess bill', amount: 900000, date: '2026-11-05', paidBy: 'u2', sharedBy: ['u1', 'u2', 'u3'] },
  { id: 'e5', groupId: 'g2', title: 'Groceries', amount: 450000, date: '2026-11-06', paidBy: 'u1', sharedBy: ['u1', 'u2', 'u3'] },
];

export const getUser = (id) => users.find((u) => u.id === id);
export const getUserName = (id) => getUser(id)?.name ?? 'Unknown';

export const findGroup = (groupId, fallbackName = 'New Group') =>
  groups.find((g) => g.id === groupId) ?? {
    id: groupId,
    name: fallbackName,
    createdBy: currentUserId,
    members: [currentUserId],
  };