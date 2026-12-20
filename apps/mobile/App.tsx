import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { createOrder } from './src/api/orders';
import { config } from './src/config';

export default function App() {
  const [orderId, setOrderId] = useState<string>();
  const [errorMessage, setErrorMessage] = useState<string>();
  const [isCreating, setIsCreating] = useState(false);

  async function handleCreateOrder() {
    setIsCreating(true);
    setErrorMessage(undefined);

    try {
      const order = await createOrder();
      setOrderId(order.id);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Could not create an order.',
      );
    } finally {
      setIsCreating(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Realtime Short Polling</Text>
      <Text style={styles.label}>API: {config.apiBaseUrl}</Text>

      <Pressable
        accessibilityRole="button"
        disabled={isCreating}
        onPress={handleCreateOrder}
        style={({ pressed }) => [
          styles.button,
          pressed && styles.buttonPressed,
          isCreating && styles.buttonDisabled,
        ]}
      >
        {isCreating ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Create order</Text>
        )}
      </Pressable>

      {orderId ? (
        <Text accessibilityLiveRegion="polite" style={styles.orderId}>
          Created order: {orderId}
        </Text>
      ) : null}

      {errorMessage ? (
        <Text accessibilityLiveRegion="assertive" style={styles.error}>
          {errorMessage}
        </Text>
      ) : null}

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
  button: {
    alignItems: 'center',
    backgroundColor: '#2563eb',
    borderRadius: 8,
    justifyContent: 'center',
    marginTop: 24,
    minHeight: 48,
    minWidth: 160,
    paddingHorizontal: 20,
  },
  buttonPressed: {
    backgroundColor: '#1d4ed8',
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  orderId: {
    color: '#166534',
    fontSize: 16,
    fontWeight: '600',
    marginTop: 20,
  },
  error: {
    color: '#b91c1c',
    marginTop: 20,
    textAlign: 'center',
  },
});
