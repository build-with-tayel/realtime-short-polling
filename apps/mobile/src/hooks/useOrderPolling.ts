import { useEffect, useRef, useState } from 'react';

import { pollOrderStatus, type Order } from '../api/orders';

const pollingIntervalMs = 2_000;

type UseOrderPollingOptions = {
  orders: Order[];
  onError: (error: Error) => void;
  onOrderChanged: (order: Order) => void;
};

export type PollStatistics = {
  changed: number;
  sent: number;
  unchanged: number;
};

const initialStatistics: PollStatistics = {
  changed: 0,
  sent: 0,
  unchanged: 0,
};

export function useOrderPolling({
  orders,
  onError,
  onOrderChanged,
}: UseOrderPollingOptions) {
  const etags = useRef(new Map<string, string>());
  const [statistics, setStatistics] = useState(initialStatistics);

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
          setStatistics((current) => ({
            ...current,
            sent: current.sent + 1,
          }));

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
              setStatistics((current) => ({
                ...current,
                changed: current.changed + 1,
              }));
              onOrderChanged(result.order);
            } else {
              setStatistics((current) => ({
                ...current,
                unchanged: current.unchanged + 1,
              }));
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

  return statistics;
}
