import {
  BottomTabBarProps,
  createBottomTabNavigator,
} from "@react-navigation/bottom-tabs";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { StyleSheet, View } from "react-native";
import { FAB, Icon, Text, TouchableRipple } from "react-native-paper";
import { DashboardScreen } from "../screens/DashboardScreen";
import { HistoryScreen } from "../screens/HistoryScreen";
import { SettingsScreen } from "../screens/SettingsScreen";
import { colors, spacing } from "../theme";
import type { RootStackParamList } from "./RootNavigator";

export type MainTabParamList = {
  Dashboard: undefined;
  History: undefined;
  Settings: undefined;
};

const Tab = createBottomTabNavigator<MainTabParamList>();

const tabs = [
  {
    name: "Dashboard",
    label: "Home",
    icon: "home",
    component: DashboardScreen,
  },
  {
    name: "History",
    label: "History",
    icon: "history",
    component: HistoryScreen,
  },
  {
    name: "Settings",
    label: "Settings",
    icon: "cog",
    component: SettingsScreen,
  },
] as const;

/** Four tabs with a centred button that opens the New Report stack screen. */
function TabBar({ state, descriptors, navigation, insets }: BottomTabBarProps) {
  const item = (index: number) => {
    const route = state.routes[index];
    const focused = state.index === index;
    const { title, tabBarIcon } = descriptors[route.key].options;
    const color = focused ? colors.onPrimaryContainer : colors.textSecondary;
    return (
      <TouchableRipple
        key={route.key}
        style={styles.item}
        accessibilityRole="tab"
        accessibilityState={{ selected: focused }}
        onPress={() => {
          const event = navigation.emit({
            type: "tabPress",
            target: route.key,
            canPreventDefault: true,
          });
          if (!focused && !event.defaultPrevented)
            navigation.navigate(route.name);
        }}
      >
        <View style={styles.itemInner}>
          <View style={[styles.pill, focused && styles.pillActive]}>
            {tabBarIcon?.({ focused, color, size: 28 })}
          </View>
          <Text
            variant="labelSmall"
            style={{ color }}
            numberOfLines={1}
            maxFontSizeMultiplier={1.15}
          >
            {title ?? route.name}
          </Text>
        </View>
      </TouchableRipple>
    );
  };

  return (
    <View style={[styles.bar, { paddingBottom: insets.bottom }]}>
      <View style={styles.row}>
        {item(0)}
        <View style={styles.fabGap}>
          <Text
            variant="labelSmall"
            style={styles.fabLabel}
            maxFontSizeMultiplier={1.15}
          >
            New
          </Text>
        </View>
        {item(1)}
        {item(2)}
      </View>
      <View style={styles.fabWrap} pointerEvents="box-none">
        <View style={styles.item} />
        <View style={styles.fabSlot} pointerEvents="box-none">
          <FAB
            icon="plus"
            size="medium"
            color="#FFFFFF"
            accessibilityLabel="New invoice"
            style={styles.fab}
            onPress={() =>
              navigation
                .getParent<NativeStackNavigationProp<RootStackParamList>>()
                ?.navigate("NewReport")
            }
          />
        </View>
        <View style={styles.item} />
        <View style={styles.item} />
      </View>
    </View>
  );
}

export function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <TabBar {...props} />}
    >
      {tabs.map(({ name, label, icon, component }) => (
        <Tab.Screen
          key={name}
          name={name}
          component={component}
          options={{
            title: label,
            tabBarIcon: ({ color, size }) => (
              <Icon source={icon} color={color} size={size} />
            ),
          }}
        />
      ))}
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },
  item: { flex: 1, borderRadius: 16 },
  itemInner: { alignItems: "center", gap: spacing.xs },
  pill: {
    width: 56,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  pillActive: { backgroundColor: colors.primaryContainer },
  fabGap: {
    width: 72,
    alignSelf: "stretch",
    alignItems: "center",
    justifyContent: "flex-end",
  },
  fabLabel: { color: colors.primary },
  // Same widths as the row above, so the button sits exactly over its gap.
  fabWrap: {
    position: "absolute",
    left: 0,
    right: 0,
    top: -28,
    flexDirection: "row",
  },
  fabSlot: { width: 72, alignItems: "center" },
  fab: { backgroundColor: colors.primary, borderRadius: 18 },
});
