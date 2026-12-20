import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';

import { config } from './src/config';

export default function App() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Realtime Short Polling</Text>
      <Text style={styles.label}>API: {config.apiBaseUrl}</Text>
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: '600',
  },
  label: {
    color: '#475569',
    marginTop: 8,
  },
});
