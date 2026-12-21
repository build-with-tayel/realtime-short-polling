import { useEffect, useRef } from 'react';

import { pollOrderStatus, type Order } from '../api/orders';

const pollingIntervalMs = 2_000;

type UseOrderPollingOptions = {
  orders: Order[];
  onError: (error: Error) => void;
  onOrderChanged: (order: Order) => void;
};

export function useOrderPolling({
  orders,
  onError,
  onOrderChanged,
}: UseOrderPollingOptions) {
  const etags = useRef(new Map<string, string>());

  useEffect(() => {
    const activeOrders = orders.filter((order) => order.status !== 'Delivered');

    if (activeOrders.length === 0) {
      return;
    }

    const controller = new AbortController();
    let cycleInProgress = false;

    async function pollActiveOrders() {
      if (cycleInProgress) {
        return;
      }

      cycleInProgress = true;

      await Promise.all(
        activeOrders.map(async (order) => {
          try {
            const result = await pollOrderStatus(
              order.id,
              etags.current.get(order.id),
              controller.signal,
            );

            if (result.etag) {
              etags.current.set(order.id, result.etag);
            }

            if (result.kind === 'updated') {
              onOrderChanged(result.order);
            }
          } catch (error) {
            if (!controller.signal.aborted) {
              onError(
                error instanceof Error ? error : new Error('Order polling failed.'),
              );
            }
          }
        }),
      );

      cycleInProgress = false;
    }

    void pollActiveOrders();
    const interval = setInterval(() => void pollActiveOrders(), pollingIntervalMs);

    return () => {
      clearInterval(interval);
      controller.abort();
    };
  }, [onError, onOrderChanged, orders]);
}
