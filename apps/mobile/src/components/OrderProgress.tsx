import { StyleSheet, Text, View } from 'react-native';

import type { OrderStatus } from '../api/orders';

const steps: ReadonlyArray<{ status: OrderStatus; label: string }> = [
  { status: 'Placed', label: 'Placed' },
  { status: 'Preparing', label: 'Preparing' },
  { status: 'OnTheWay', label: 'On the way' },
  { status: 'Delivered', label: 'Delivered' },
];

type OrderProgressProps = {
  status: OrderStatus;
};

export function OrderProgress({ status }: OrderProgressProps) {
  const currentStep = steps.findIndex((step) => step.status === status);

  return (
    <View accessibilityLabel={`Order status: ${steps[currentStep].label}`}>
      <View style={styles.track}>
        {steps.map((step, index) => (
          <View
            key={step.status}
            style={[
              styles.segment,
              index <= currentStep ? styles.segmentComplete : styles.segmentPending,
            ]}
          />
        ))}
      </View>

      <View style={styles.labels}>
        {steps.map((step, index) => (
          <Text
            key={step.status}
            style={index <= currentStep ? styles.labelComplete : styles.labelPending}
          >
            {step.label}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    gap: 4,
    marginTop: 14,
  },
  segment: {
    borderRadius: 3,
    flex: 1,
    height: 6,
  },
  segmentComplete: {
    backgroundColor: '#2563eb',
  },
  segmentPending: {
    backgroundColor: '#dbeafe',
  },
  labels: {
    flexDirection: 'row',
    gap: 4,
    justifyContent: 'space-between',
    marginTop: 6,
  },
  labelComplete: {
    color: '#1e40af',
    flex: 1,
    fontSize: 10,
    fontWeight: '600',
    textAlign: 'center',
  },
  labelPending: {
    color: '#94a3b8',
    flex: 1,
    fontSize: 10,
    textAlign: 'center',
  },
});
