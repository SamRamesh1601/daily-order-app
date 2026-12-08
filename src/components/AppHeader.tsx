import { Appbar } from "react-native-paper";

type Props = { title: string; onBack?: () => void };

export function AppHeader({ title, onBack }: Props) {
  return (
    <Appbar.Header elevated mode="small">
      {onBack ? <Appbar.BackAction onPress={onBack} /> : null}
      <Appbar.Content title={title} />
    </Appbar.Header>
  );
}
