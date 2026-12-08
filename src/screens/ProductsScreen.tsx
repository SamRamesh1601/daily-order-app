import { View } from 'react-native';
import { AppHeader } from '../components/AppHeader';
import { EmptyState } from '../components/EmptyState';

export function ProductsScreen() {
  return (
    <View style={{ flex: 1 }}>
      <AppHeader title="Products" />
      <EmptyState icon="package-variant-closed" title="Products" message="This screen is built in a later section." />
    </View>
  );
}
