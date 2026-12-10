import { Keyboard, StyleSheet, View } from "react-native";
import { Appbar, Avatar, Icon, useTheme } from "react-native-paper";
import { colors } from "../theme";
import { ORGANIZATION_LOGO } from "../config";

type Props = {
  title: string;
  showLogo?: boolean;
  icon?: string;
  onReset?: () => void;
  onBack?: () => void;
};

export function AppHeader({ title,icon, showLogo = false, onReset, onBack }: Props) {
  // Everything on the green bar uses onPrimary (white) so title, back arrow,
  // icon and actions stay readable. Change it once in the theme if needed.
  const { colors: themeColors } = useTheme();
  const onPrimary = themeColors.onPrimary;

  return (
    <Appbar.Header
    onTouchStart={Keyboard.dismiss}
      mode="small"
      style={[styles.header, { backgroundColor: colors.primary }]}
    >
      {onBack ? <Appbar.BackAction color={onPrimary} onPress={onBack} /> : null}
      {showLogo && !onBack ? (
        <View style={styles.iconBadge}>
          <Avatar.Image size={45} source={ORGANIZATION_LOGO}   />
        </View>
      ) : null}
      <Appbar.Content
        title={title}
        color={onPrimary}
        titleStyle={styles.title}
      />
      {onReset ? (
        <Appbar.Action
          icon={icon ?? "invoice-text-plus"}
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
    marginHorizontal: 12,
  },
});