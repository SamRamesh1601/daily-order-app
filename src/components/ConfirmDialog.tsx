import { Button, Dialog, Portal, Text, useTheme } from "react-native-paper";
import { colors } from "../theme";

type Props = {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
};

export function ConfirmDialog({ visible, title, message, confirmLabel, onCancel, onConfirm }: Props) {
  const theme = useTheme()
  return (
    <Portal>
      <Dialog visible={visible} onDismiss={onCancel}>
        <Dialog.Icon icon="alert" color={colors.warning} size={40} />
        <Dialog.Title style={{ textAlign: "center" }}>{title}</Dialog.Title>
        <Dialog.Content>
          <Text variant="bodyMedium">{message}</Text>
        </Dialog.Content>
        <Dialog.Actions>
          <Button   icon="close"
  mode="contained-tonal"
  buttonColor={theme.colors.secondaryContainer}
  textColor={theme.colors.onSecondaryContainer}
  onPress={onCancel}
  style={{minWidth: 110}}>
            Cancel
          </Button>
     <Button
  icon="delete"
  mode="contained-tonal"
  buttonColor={theme.colors.errorContainer}
  textColor={theme.colors.onErrorContainer}
  onPress={onConfirm}
  style={{minWidth: 120}}
>
  {confirmLabel}
</Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}
