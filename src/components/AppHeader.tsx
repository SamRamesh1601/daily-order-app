import { View } from "react-native";
import { Appbar, Icon } from "react-native-paper";
import { colors } from "../theme";

type Props = { title: string; icon?: string; onBack?: () => void; onReset?: () => void };

export function AppHeader({ title, icon,onReset, onBack }: Props) {
  return (
    <Appbar.Header elevated mode="small">
      {onBack ? <Appbar.BackAction onPress={onBack} /> : null}
      {icon && !onBack ? (
        <View style={{ marginLeft: 12, marginRight: 8 }}>
          <Icon source={icon} size={28} color={colors.primary} />
        </View>
      ) : null}
      <Appbar.Content title={title} />
      {onReset && <Appbar.Action icon="book-refresh-outline" size={32} onPress={onReset} />}
    </Appbar.Header>
  );
}
