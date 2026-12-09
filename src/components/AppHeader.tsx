import { StyleSheet, View } from "react-native";
import { Appbar, Icon, useTheme } from "react-native-paper";
import { colors } from "../theme";

type Props = {
  title: string;
  icon?: string;
  onReset?: () => void;
  onBack?: () => void;
};

export function AppHeader({ title, icon, onReset, onBack }: Props) {
  // Everything on the green bar uses onPrimary (white) so title, back arrow,
  // icon and actions stay readable. Change it once in the theme if needed.
  const { colors: themeColors } = useTheme();
  const onPrimary = themeColors.onPrimary;

  return (
    <Appbar.Header
      mode="small"
      style={[styles.header, { backgroundColor: colors.primary }]}
    >
      {onBack ? <Appbar.BackAction color={onPrimary} onPress={onBack} /> : null}
      {icon && !onBack ? (
        <View style={styles.iconBadge}>
          <Icon source={icon} size={24} color={onPrimary} />
        </View>
      ) : null}
      <Appbar.Content
        title={title}
        color={onPrimary}
        titleStyle={styles.title}
      />
      {onReset ? (
        <Appbar.Action
          icon="invoice-text-plus"
          size={28}
          color={onPrimary}
          onPress={onReset}
          accessibilityLabel="Start a new bill"
        />
      ) : null}
    </Appbar.Header>
  );
}

const styles = StyleSheet.create({
  header: { elevation: 2 },
  title: { fontFamily: "Inter_600SemiBold" },
  iconBadge: {
    width: 40,
    height: 40,
    marginLeft: 12,
    marginRight: 8,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.18)",
  },
});