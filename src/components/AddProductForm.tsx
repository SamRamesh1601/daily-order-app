import { useState } from "react";
import { ScrollView, StyleSheet, TextInput as NativeTextInput, View } from "react-native";
import {
  Button,
  Checkbox,
  Dialog,
  HelperText,
  List,
  Portal,
  Searchbar,
  SegmentedButtons,
  Text,
  TextInput,
} from "react-native-paper";
import type { Product } from "../db/products";
import type { LineInput } from "../db/reports";
import { colors, spacing } from "../theme";
import type { CurrencyCode } from "../utils/currency";
import { parsePrice, parseQuantity } from "../utils/lines";
import { formatMoney } from "../utils/money";
import { FormSection } from "./FormSection";
import React from "react";

type Props = {
  products: Product[];
  currency: CurrencyCode;
  /** Resolves to false if the line could not be saved, so the typed values are kept. */
  onAdd: (line: LineInput, saveToProducts: boolean) => Promise<boolean>;
};

export function AddProductForm({ products, currency, onAdd }: Props) {
  const [mode, setMode] = useState("manual");
  const [selected, setSelected] = useState<Product | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [quantity, setQuantity] = useState("");
  const [saveToProducts, setSaveToProducts] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const productTitleRef = React.useRef<NativeTextInput>(null);

  const qty = parseQuantity(quantity);
  const unitPrice =
    mode === "saved" ? (selected?.priceMinor ?? null) : parsePrice(price);
  const matches = products.filter((p) =>
    p.name.toLowerCase().includes(search.trim().toLowerCase()),
  );

  const submit = async () => {
    const lineName = mode === "saved" ? selected?.name : name.trim();
    if (!lineName)
      return setError(
        mode === "saved" ? "Select a product" : "Enter the product name",
      );
    if (unitPrice === null)
      return setError("Enter a unit price above 0 (up to 2 decimals)");
    if (qty === null) return setError("Enter a whole quantity above 0");
    setError("");
    setBusy(true);
    const saved = await onAdd(
      { name: lineName, priceMinor: unitPrice, quantity: qty },
      mode === "manual" && saveToProducts,
    );
    setBusy(false);
    if (!saved) return;
    setSelected(null);
    setName("");
    setPrice("");
    setQuantity("");
    setSaveToProducts(false);
    productTitleRef.current?.focus();
  };

  return (
    <FormSection title="Add Product">
      <SegmentedButtons
        value={mode}
        onValueChange={(value) => {
          setMode(value);
          setError("");
        }}
        buttons={[
          { value: "saved", label: "Saved Products" },
          { value: "manual", label: "Manual Entry" },
        ]}
      />
      {mode === "saved" ? (
        <Button
          mode="outlined"
          icon="magnify"
          onPress={() => setPickerOpen(true)}
        >
          {selected
            ? `${selected.name} — ${formatMoney(selected.priceMinor, currency)}`
            : "Select saved product"}
        </Button>
      ) : (
        <TextInput
          ref={productTitleRef}
          mode="outlined"
          label="Product name *"
          value={name}
          onChangeText={setName}
        />
      )}
      <View style={styles.row}>
        {mode === "manual" ? (
          <TextInput
            mode="outlined"
            label="Unit price *"
            keyboardType="decimal-pad"
            value={price}
            onChangeText={setPrice}
            style={styles.flex}
          />
        ) : null}
        <TextInput
          mode="outlined"
          label="Quantity *"
          keyboardType="number-pad"
          value={quantity}
          onChangeText={setQuantity}
          style={styles.flex}
        />
      </View>
      {mode === "manual" ? (
        <Checkbox.Item
          label="Save to Products"
          mode="android"
          position="leading"
          labelStyle={styles.checkboxLabel}
          status={saveToProducts ? "checked" : "unchecked"}
          onPress={() => setSaveToProducts((value) => !value)}
        />
      ) : null}
      <View style={styles.amount}>
        <Text variant="bodyMedium">Amount</Text>
        <Text variant="titleMedium">
          {formatMoney((unitPrice ?? 0) * (qty ?? 0), currency)}
        </Text>
      </View>
      {error ? <HelperText type="error">{error}</HelperText> : null}
      <Button
        mode="contained"
        icon="plus-circle"
        onPress={submit}
        loading={busy}
        disabled={busy}
      >
        Add Product
      </Button>

      <Portal>
        <Dialog
          visible={pickerOpen}
          onDismiss={() => setPickerOpen(false)}
          style={styles.dialog}
        >
          <Dialog.Title>Saved products</Dialog.Title>
          <Dialog.Content>
            <Searchbar
              placeholder="Search products"
              value={search}
              onChangeText={setSearch}
            />
          </Dialog.Content>
          <Dialog.ScrollArea style={styles.list}>
            <ScrollView keyboardShouldPersistTaps="handled">
              {matches.map((product) => (
                <List.Item
                  key={product.id}
                  title={product.name}
                  description={formatMoney(product.priceMinor, currency)}
                  onPress={() => {
                    setSelected(product);
                    setSearch("");
                    setPickerOpen(false);
                  }}
                />
              ))}
              {matches.length === 0 ? (
                <Text style={styles.none}>
                  {products.length === 0
                    ? 'No saved products yet. Use Manual Entry and tick "Save to Products".'
                    : "No matching products."}
                </Text>
              ) : null}
            </ScrollView>
          </Dialog.ScrollArea>
          <Dialog.Actions>
            <Button onPress={() => setPickerOpen(false)}>Close</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </FormSection>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: spacing.md },
  flex: { flex: 1 },
  checkboxLabel: { textAlign: "left" },
  amount: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: colors.primaryContainer,
    borderRadius: 8,
    padding: spacing.md,
  },
  dialog: { maxHeight: "80%" },
  list: { maxHeight: 280, paddingHorizontal: 0 },
  none: { padding: spacing.xl, color: colors.textSecondary },
});
