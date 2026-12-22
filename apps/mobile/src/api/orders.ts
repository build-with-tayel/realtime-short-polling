import { config } from '../config';

export type OrderStatus = 'Placed' | 'Preparing' | 'OnTheWay' | 'Delivered';

export type Order = {
  id: string;
  status: OrderStatus;
  updatedAt: string;
  version: number;
};

export type PollOrderResult =
  | { kind: 'not-modified'; etag?: string }
  | { kind: 'updated'; etag?: string; order: Order };

export async function createOrder(): Promise<Order> {
  const response = await fetch(`${config.apiBaseUrl}/orders`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Could not create an order. The API returned ${response.status}.`);
  }

  return response.json() as Promise<Order>;
}

export async function pollOrderStatus(
  orderId: string,
  etag: string | undefined,
  signal: AbortSignal,
): Promise<PollOrderResult> {
  const response = await fetch(`${config.apiBaseUrl}/orders/${orderId}/status`, {
    headers: {
      Accept: 'application/json',
      ...(etag ? { 'If-None-Match': etag } : {}),
    },
    signal,
  });

  const responseEtag = response.headers.get('ETag') ?? undefined;

  if (response.status === 304) {
    return { kind: 'not-modified', etag: responseEtag ?? etag };
  }

  if (!response.ok) {
    throw new Error(
      `Could not poll order ${orderId}. The API returned ${response.status}.`,
    );
  }

  const order = await response.json() as Order;

  return {
    kind: 'updated',
    // Some React Native transports do not expose ETag even when the server
    // sends it. The API's strong ETag is the quoted order version, so derive
    // the same value to keep conditional polling working.
    etag: responseEtag ?? `"${order.version}"`,
    order,
  };
}
