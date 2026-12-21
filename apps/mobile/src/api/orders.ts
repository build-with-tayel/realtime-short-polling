import { config } from '../config';

export type OrderStatus = 'Placed' | 'Preparing' | 'OnTheWay' | 'Delivered';

export type Order = {
  id: string;
  status: OrderStatus;
  updatedAt: string;
  version: number;
};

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
