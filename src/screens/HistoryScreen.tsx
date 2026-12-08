import { View } from 'react-native';
import { AppHeader } from '../components/AppHeader';
import { EmptyState } from '../components/EmptyState';

export function HistoryScreen() {
  return (
    <View style={{ flex: 1 }}>
      <AppHeader title="History" />
      <EmptyState icon="history" title="History" message="This screen is built in a later section." />
    </View>
  );
}
