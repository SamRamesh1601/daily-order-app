import { useState } from "react";
import { StyleSheet } from "react-native";
import {
  Button,
  Dialog,
  HelperText,
  Portal,
  TextInput,
} from "react-native-paper";
import type { LineInput, ReportItem } from "../db/reports";
import { spacing } from "../theme";
import { parsePrice, parseQuantity } from "../utils/lines";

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
          <TextInput
            mode="outlined"
            label="Product name"
            value={name}
            onChangeText={setName}
          />
          <TextInput
            mode="outlined"
            label="Unit price"
            keyboardType="decimal-pad"
            value={price}
            onChangeText={setPrice}
          />
          <TextInput
            mode="outlined"
            label="Quantity"
            keyboardType="number-pad"
            value={quantity}
            onChangeText={setQuantity}
          />
          {error ? <HelperText type="error">{error}</HelperText> : null}
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={onCancel}>Cancel</Button>
          <Button onPress={save}>Save</Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}

const styles = StyleSheet.create({ content: { gap: spacing.md } });
