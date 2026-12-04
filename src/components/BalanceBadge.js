import React from 'react';
import { Text } from 'react-native';
import { colors } from '../theme';
import { formatRs } from '../utils/settlement';

// balance is in paisa: positive = gets back, negative = owes
export default function BalanceBadge({ balance, style }) {
  let label = 'settled';
  let color = colors.muted;
  if (balance > 0) {
    label = `gets back ${formatRs(balance)}`;
    color = colors.green;
  } else if (balance < 0) {
    label = `owes ${formatRs(balance)}`;
    color = colors.red;
  }
  return <Text style={[{ color, fontWeight: '600' }, style]}>{label}</Text>;
}
