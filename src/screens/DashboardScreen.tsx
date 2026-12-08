import { View } from 'react-native';
import { AppHeader } from '../components/AppHeader';
import { EmptyState } from '../components/EmptyState';

export function DashboardScreen() {
  return (
    <View style={{ flex: 1 }}>
      <AppHeader title="Dashboard" />
      <EmptyState icon="view-dashboard-outline" title="Dashboard" message="This screen is built in a later section." />
    </View>
  );
}
