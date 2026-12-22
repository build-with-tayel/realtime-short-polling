import { StyleSheet, Text, View } from 'react-native';

import type { PollStatistics } from '../hooks/useOrderPolling';

type PollStatsProps = {
  statistics: PollStatistics;
};

export function PollStats({ statistics }: PollStatsProps) {
  return (
    <View accessibilityLabel={getAccessibilityLabel(statistics)} style={styles.container}>
      <Stat label="Polls sent" value={statistics.sent} />
      <Stat label="No change" value={statistics.unchanged} />
      <Stat label="Changed" value={statistics.changed} />
    </View>
  );
}

type StatProps = {
  label: string;
  value: number;
};

function Stat({ label, value }: StatProps) {
  return (
    <View style={styles.stat}>
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

function getAccessibilityLabel(statistics: PollStatistics) {
  return [
    `${statistics.sent} polls sent`,
    `${statistics.unchanged} polls with no change`,
    `${statistics.changed} changed responses`,
  ].join(', ');
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#eff6ff',
    borderColor: '#bfdbfe',
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    marginTop: 20,
    paddingVertical: 12,
    width: '100%',
  },
  stat: {
    alignItems: 'center',
    flex: 1,
  },
  value: {
    color: '#1e3a8a',
    fontSize: 18,
    fontWeight: '700',
  },
  label: {
    color: '#475569',
    fontSize: 12,
    marginTop: 2,
  },
});
