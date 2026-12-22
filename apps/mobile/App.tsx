import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { createOrder, type Order } from './src/api/orders';
import { OrderList } from './src/components/OrderList';
import { PollStats } from './src/components/PollStats';
import { config } from './src/config';
import { useOrderPolling } from './src/hooks/useOrderPolling';

export default function App() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [errorMessage, setErrorMessage] = useState<string>();
  const [isCreating, setIsCreating] = useState(false);

  const handleOrderChanged = useCallback((changedOrder: Order) => {
    setOrders((currentOrders) => {
      const currentOrder = currentOrders.find((order) => order.id === changedOrder.id);

      if (!currentOrder || currentOrder.version >= changedOrder.version) {
        return currentOrders;
      }

      return currentOrders.map((order) =>
        order.id === changedOrder.id ? changedOrder : order,
      );
    });
  }, []);

  const handlePollingError = useCallback((error: Error) => {
    setErrorMessage(error.message);
  }, []);

  const pollStatistics = useOrderPolling({
    orders,
    onError: handlePollingError,
    onOrderChanged: handleOrderChanged,
  });

  async function handleCreateOrder() {
    setIsCreating(true);
    setErrorMessage(undefined);

    try {
      const order = await createOrder();
      setOrders((currentOrders) => [order, ...currentOrders]);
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

      {errorMessage ? (
        <Text accessibilityLiveRegion="assertive" style={styles.error}>
          {errorMessage}
        </Text>
      ) : null}

      <PollStats statistics={pollStatistics} />

      <OrderList orders={orders} />

      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    padding: 24,
    paddingTop: 72,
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
  error: {
    color: '#b91c1c',
    marginTop: 20,
    textAlign: 'center',
  },
});
