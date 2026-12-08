import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { View } from 'react-native';
import { List } from 'react-native-paper';
import { AppHeader } from '../components/AppHeader';
import { useOrganization } from '../context/OrganizationContext';
import type { RootStackParamList } from '../navigation/RootNavigator';

export function SettingsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { organization } = useOrganization();

  return (
    <View style={{ flex: 1 }}>
      <AppHeader title="Settings" />
      <List.Section>
        <List.Subheader>Organization</List.Subheader>
        <List.Item
          title="Organization Profile"
          description={organization.name}
          left={(props) => <List.Icon {...props} icon="domain" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
          onPress={() => navigation.navigate('OrganizationProfile')}
        />
      </List.Section>
    </View>
  );
}
