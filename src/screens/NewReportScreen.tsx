import { View } from 'react-native';
import { AppHeader } from '../components/AppHeader';
import { EmptyState } from '../components/EmptyState';

export function NewReportScreen() {
  return (
    <View style={{ flex: 1 }}>
      <AppHeader title="New Report" />
      <EmptyState icon="plus-circle-outline" title="New Report" message="This screen is built in a later section." />
    </View>
  );
}
