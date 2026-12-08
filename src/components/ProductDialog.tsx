import { useState } from "react";
import {
  Button,
  Dialog,
  HelperText,
  Portal,
  TextInput,
} from "react-native-paper";
import type { ManagedProduct } from "../db/products";
import { parsePrice } from "../utils/lines";

type Props = {
  /** The product being edited, or null to add a new one. */
  product: ManagedProduct | null;
  currencySymbol: string;
  onCancel: () => void;
  /** Returns an error message to show, or null when saved. */
  onSave: (name: string, priceMinor: number) => Promise<string | null>;
};

export function ProductDialog({
  product,
  currencySymbol,
  onCancel,
  onSave,
}: Props) {
  const [name, setName] = useState(product?.name ?? "");
  const [price, setPrice] = useState(
    product ? String(product.priceMinor / 100) : "",
  );
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const save = async () => {
    const trimmed = name.trim();
    const minor = parsePrice(price);
    if (!trimmed) return setError("Enter the product name");
    if (minor === null)
      return setError("Enter a price above 0 (up to 2 decimals)");
    setBusy(true);
    const problem = await onSave(trimmed, minor);
    if (problem) {
      setError(problem);
      setBusy(false);
    }
  };

  return (
    <Portal>
      <Dialog visible onDismiss={onCancel}>
        <Dialog.Title>{product ? "Edit Product" : "Add Product"}</Dialog.Title>
        <Dialog.Content style={{ gap: 12 }}>
          <TextInput
            mode="outlined"
            label="Product name *"
            value={name}
            onChangeText={(t) => {
              setName(t);
              setError("");
            }}
          />
          <TextInput
            mode="outlined"
            label="Default unit price *"
            left={<TextInput.Affix text={currencySymbol} />}
            keyboardType="decimal-pad"
            value={price}
            onChangeText={(t) => {
              setPrice(t);
              setError("");
            }}
          />
          {error ? <HelperText type="error">{error}</HelperText> : null}
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={onCancel}>Cancel</Button>
          <Button
            mode="contained"
            onPress={save}
            loading={busy}
            disabled={busy}
          >
            Save
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}
