import { useRef, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  TextInput as NativeTextInput,
  View,
} from "react-native";
import {
  Button,
  Checkbox,
  Dialog,
  List,
  Portal,
  Searchbar,
  SegmentedButtons,
  Text,
  TextInput,
} from "react-native-paper";
import type { Product } from "../db/products";
import type { LineInput } from "../db/reports";
import { colors, fontSizes, spacing } from "../theme";
import type { CurrencyCode } from "../utils/currency";
import { parsePrice, parseQuantity } from "../utils/lines";
import { formatMoney } from "../utils/money";
import { AppTextInput } from "./AppTextInput";
import { ErrorText } from "./ErrorText";
import { FormSection } from "./FormSection";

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
  const productTitleRef = useRef<NativeTextInput>(null);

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
    <FormSection title="Add Product" icon="cart-plus">
      <SegmentedButtons
        value={mode}
        onValueChange={(value) => {
          setMode(value);
          setError("");
        }}
        buttons={[
          { value: "saved", label: "Saved", icon: "bookmark" },
          { value: "manual", label: "Manual", icon: "keyboard" },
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
          label="Product *"
          value={name}
          onChangeText={(text) => {
            setName(text);
            setSaveToProducts((prev) => prev && !!text ? prev : !!text)
          }}
          style={{ fontSize: fontSizes.input }}
        />
      )}
      <View style={styles.row}>
        {mode === "manual" ? (
          <AppTextInput
            icon="cash"
            label="Price *"
            keyboardType="decimal-pad"
            value={price}
            onChangeText={setPrice}
            style={styles.flex}
          />
        ) : null}
        <AppTextInput
          icon="counter"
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
        <Text variant="bodyLarge">Amount</Text>
        <Text variant="titleMedium">
          {formatMoney((unitPrice ?? 0) * (qty ?? 0), currency)}
        </Text>
      </View>
      {error ? <ErrorText>{error}</ErrorText> : null}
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
                  titleStyle={styles.itemTitle}
                  descriptionStyle={styles.itemDescription}
                  left={(p) => <List.Icon {...p} icon="package-variant" />}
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
                    ? 'No saved products yet. Use Manual and tick "Save to Products".'
                    : "No matching products."}
                </Text>
              ) : null}
            </ScrollView>
          </Dialog.ScrollArea>
          <Dialog.Actions>
            <Button icon="close" onPress={() => setPickerOpen(false)}>
              Close
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </FormSection>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: "row", gap: spacing.md },
  itemTitle: { fontSize: fontSizes.listTitle },
  itemDescription: { fontSize: fontSizes.listDescription },
  checkboxLabel: { textAlign: "left", fontSize: fontSizes.input },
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
