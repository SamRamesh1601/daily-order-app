import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { CommonActions } from '@react-navigation/native';
import { BottomNavigation, Icon } from 'react-native-paper';
import { DashboardScreen } from '../screens/DashboardScreen';
import { HistoryScreen } from '../screens/HistoryScreen';
import { NewReportScreen } from '../screens/NewReportScreen';
import { ProductsScreen } from '../screens/ProductsScreen';
import { SettingsScreen } from '../screens/SettingsScreen';

export type MainTabParamList = {
  Dashboard: undefined;
  NewReport: undefined;
  History: undefined;
  Products: undefined;
  Settings: undefined;
};

const Tab = createBottomTabNavigator<MainTabParamList>();

const tabs = [
  { name: 'Dashboard', label: 'Dashboard', icon: 'view-dashboard', component: DashboardScreen },
  { name: 'NewReport', label: 'New Report', icon: 'plus-circle', component: NewReportScreen },
  { name: 'History', label: 'History', icon: 'history', component: HistoryScreen },
  { name: 'Products', label: 'Products', icon: 'package-variant-closed', component: ProductsScreen },
  { name: 'Settings', label: 'Settings', icon: 'cog', component: SettingsScreen },
] as const;

export function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{ headerShown: false }}
      tabBar={({ navigation, state, descriptors, insets }) => (
        <BottomNavigation.Bar
          navigationState={state}
          safeAreaInsets={insets}
          onTabPress={({ route, preventDefault }) => {
            const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (event.defaultPrevented) {
              preventDefault();
              return;
            }
            navigation.dispatch({ ...CommonActions.navigate(route.name, route.params), target: state.key });
          }}
          renderIcon={({ route, focused, color }) =>
            descriptors[route.key].options.tabBarIcon?.({ focused, color, size: 24 }) ?? null
          }
          getLabelText={({ route }) => descriptors[route.key].options.title ?? route.name}
        />
      )}
    >
      {tabs.map(({ name, label, icon, component }) => (
        <Tab.Screen
          key={name}
          name={name}
          component={component}
          options={{
            title: label,
            tabBarIcon: ({ color, size }) => <Icon source={icon} color={color} size={size} />,
          }}
        />
      ))}
    </Tab.Navigator>
  );
}
