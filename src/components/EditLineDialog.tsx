import { useState } from "react";
import { StyleSheet } from "react-native";
import { Button, Dialog, Portal } from "react-native-paper";
import type { LineInput, ReportItem } from "../db/reports";
import { spacing } from "../theme";
import { parsePrice, parseQuantity } from "../utils/lines";
import { AppTextInput } from "./AppTextInput";
import { ErrorText } from "./ErrorText";

type Props = {
  item: ReportItem;
  onCancel: () => void;
  onSave: (line: LineInput) => void;
};

export function EditLineDialog({ item, onCancel, onSave }: Props) {
  const [name, setName] = useState(item.name);
  const [price, setPrice] = useState(String(item.priceMinor / 100));
  const [quantity, setQuantity] = useState(String(item.quantity));
  const [error, setError] = useState("");

  const save = () => {
    const priceMinor = parsePrice(price);
    const qty = parseQuantity(quantity);
    if (!name.trim() || priceMinor === null || qty === null) {
      setError("Enter a name, a price above 0 and a whole quantity above 0");
      return;
    }
    onSave({ name: name.trim(), priceMinor, quantity: qty });
  };

  return (
    <Portal>
      <Dialog visible onDismiss={onCancel}>
        <Dialog.Title>Edit line</Dialog.Title>
        <Dialog.Content style={styles.content}>
          <AppTextInput
            icon="tag"
            label="Product name"
            value={name}
            onChangeText={setName}
          />
          <AppTextInput
            icon="cash"
            label="Unit price"
            keyboardType="decimal-pad"
            value={price}
            onChangeText={setPrice}
          />
          <AppTextInput
            icon="counter"
            label="Quantity"
            keyboardType="number-pad"
            value={quantity}
            onChangeText={setQuantity}
          />
          {error ? <ErrorText>{error}</ErrorText> : null}
        </Dialog.Content>
        <Dialog.Actions>
          <Button icon="close" onPress={onCancel}>
            Cancel
          </Button>
          <Button mode="contained" icon="content-save" onPress={save}>
            Save
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}

const styles = StyleSheet.create({ content: { gap: spacing.md } });
