import { FlatList, StyleSheet, Text, View } from 'react-native';

import type { Order } from '../api/orders';
import { OrderProgress } from './OrderProgress';

type OrderListProps = {
  orders: Order[];
};

export function OrderList({ orders }: OrderListProps) {
  if (orders.length === 0) {
    return <Text style={styles.empty}>Create an order to start tracking it.</Text>;
  }

  return (
    <FlatList
      contentContainerStyle={styles.content}
      data={orders}
      keyExtractor={(order) => order.id}
      renderItem={({ item }) => (
        <View style={styles.card}>
          <View style={styles.header}>
            <Text style={styles.orderId}>{item.id}</Text>
            <Text style={styles.status}>{formatStatus(item.status)}</Text>
          </View>
          <OrderProgress status={item.status} />
        </View>
      )}
      style={styles.list}
    />
  );
}

function formatStatus(status: Order['status']) {
  return status === 'OnTheWay' ? 'On the way' : status;
}

const styles = StyleSheet.create({
  list: {
    marginTop: 20,
    width: '100%',
  },
  content: {
    gap: 12,
    paddingBottom: 24,
  },
  card: {
    backgroundColor: '#f8fafc',
    borderColor: '#e2e8f0',
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  orderId: {
    color: '#0f172a',
    fontSize: 16,
    fontWeight: '700',
  },
  status: {
    color: '#1d4ed8',
    fontSize: 14,
    fontWeight: '600',
  },
  empty: {
    color: '#64748b',
    marginTop: 28,
  },
});
