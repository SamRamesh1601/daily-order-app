import { StyleSheet, View } from "react-native";
import { Icon, Text } from "react-native-paper";
import { colors, spacing } from "../theme";

export function ErrorText({ children }: { children: string }) {
  return (
    <View style={styles.row} accessibilityRole="alert">
      <Icon source="alert-circle" size={22} color={colors.error} />
      <Text variant="bodyMedium" style={styles.text}>
        {children}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  text: { flex: 1, color: colors.error },
});
