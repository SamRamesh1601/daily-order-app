import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { FlatList, StyleSheet, View } from "react-native";
import { Button, Chip, Divider, Searchbar, Snackbar, Surface, Text } from "react-native-paper";
import { AppHeader } from "../components/AppHeader";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { EmptyState } from "../components/EmptyState";
import { ProductDialog } from "../components/ProductDialog";
import {
  addProduct,
  deleteProduct,
  listAllProducts,
  ManagedProduct,
  productNameExists,
  setProductActive,
  updateProduct,
} from "../db/products";
import { colors, spacing, theme } from "../theme";
import { CURRENCIES } from "../utils/currency";
import { formatMoney } from "../utils/money";
import { ORGANIZATION } from "../config";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../navigation/StackRouter";
import {ProductCard} from "../components/ProductCard";

const organization = ORGANIZATION;

export function ProductsScreen() {
  const db = useSQLiteContext();
  const [products, setProducts] = useState<ManagedProduct[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [search, setSearch] = useState("");
  // undefined = dialog closed, null = adding, a product = editing
  const [dialog, setDialog] = useState<ManagedProduct | null | undefined>(undefined);
  const [removing, setRemoving] = useState<ManagedProduct | null>(null);
  const [message, setMessage] = useState("");
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const load = useCallback(async () => {
    try {
      setProducts(await listAllProducts(db));
      setLoaded(true);
    } catch {
      setMessage("Could not load products");
    }
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const symbol = CURRENCIES.find((c) => c.value === organization.currency)!.label.split(" ")[0];
  const shown = products.filter((p) => p.name.toLowerCase().includes(search.trim().toLowerCase()));

  const save = async (name: string, priceMinor: number) => {
    const editing = dialog;
    try {
      if (await productNameExists(db, name, editing?.id)) return "A product with this name already exists";
      if (editing) await updateProduct(db, editing.id, name, priceMinor);
      else await addProduct(db, name, priceMinor);
    } catch {
      return "Could not save. Please try again.";
    }
    setDialog(undefined);
    await load();
    setMessage(editing ? "Product updated" : "Product added");
    return null;
  };

  const toggle = async (product: ManagedProduct) => {
    try {
      await setProductActive(db, product.id, !product.active);
      await load();
    } catch {
      setMessage("Could not save the change");
    }
  };

  const remove = async () => {
    const product = removing!;
    setRemoving(null);
    try {
      await deleteProduct(db, product.id);
      await load();
      setMessage("Product deleted");
    } catch {
      setMessage("Could not delete the product");
    }
  };

  return (
    <View style={styles.screen}>
      <AppHeader title="Products" onBack={() => navigation.goBack()} />
      <View style={styles.top}>
        <Searchbar placeholder="Search products" value={search} onChangeText={setSearch} />
      </View>

      {loaded && shown.length === 0 ? (
        <EmptyState
          icon="package-variant-closed"
          title={products.length === 0 ? "No products yet" : "No matching products"}
          message={products.length === 0 ? "Add products here to pick them quickly in daily reports." : "Try a different search."}
        />
      ) : (
        <FlatList
          data={shown}
          keyExtractor={(p) => String(p.id)}
          contentContainerStyle={styles.list}
      ItemSeparatorComponent={Divider}
  renderItem={({ item }) => (
    <ProductCard
      item={item}
      currency={organization.currency}
      onEdit={() => setDialog(item)}
      onDelete={() => setRemoving(item)}
    />
  )}
/>
      )}
     <Button
        icon="plus-circle"
        onPress={() => setDialog(null)}
        style={styles.fab}
        contentStyle={styles.fabContent}
        labelStyle={theme.fonts.titleMedium}
        buttonColor={colors.primary}
        textColor="#FFFFFF"
        accessibilityLabel="Add Product"
      >
        Add Product
      </Button>
      {dialog !== undefined ? (
        <ProductDialog
          key={dialog?.id ?? "new"}
          product={dialog}
          currencySymbol={symbol}
          onCancel={() => setDialog(undefined)}
          onSave={save}
        />
      ) : null}
      <ConfirmDialog
        visible={removing !== null}
        title="Delete product?"
        message={`Delete "${removing?.name ?? ""}"? Past reports keep their lines. Use Hide instead to remove it from the product picker.`}
        confirmLabel="Delete"
        onCancel={() => setRemoving(null)}
        onConfirm={remove}
      />
      <Snackbar visible={!!message} onDismiss={() => setMessage("")} duration={2500}>
        {message}
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  top: {
    padding: spacing.sm,
    gap: spacing.md,
    backgroundColor: colors.surface,
  },
  list: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl + spacing.lg,
    gap: spacing.sm,
  },
  row: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: spacing.md,
    gap: spacing.sm,
  },
  info: { gap: spacing.xs, alignItems: "flex-start" },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "flex-end",
  },
  muted: { color: colors.textSecondary },
  chip: { alignSelf: "flex-start" },
  active: { backgroundColor: colors.primaryContainer },
  inactive: { backgroundColor: "#F3F4F6" },
  fab: {
    marginBottom: spacing.md,
   borderRadius: 12,
    elevation: 6,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    alignSelf: "center",
    width: "90%",
  },

  fabContent: {
    height: 56,
    paddingHorizontal: spacing.md,
    flexDirection: "row-reverse",
  },

  fabLabel: {
    fontSize: 18,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
});
