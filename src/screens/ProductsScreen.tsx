import { useFocusEffect } from "@react-navigation/native";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { FlatList, StyleSheet, View } from "react-native";
import {
  Button,
  Chip,
  IconButton,
  Menu,
  Searchbar,
  Snackbar,
  Surface,
  Text,
} from "react-native-paper";
import { AppHeader } from "../components/AppHeader";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { EmptyState } from "../components/EmptyState";
import { ProductDialog } from "../components/ProductDialog";
import { useOrganization } from "../context/OrganizationContext";
import {
  addProduct,
  deleteProduct,
  listAllProducts,
  ManagedProduct,
  productNameExists,
  setProductActive,
  updateProduct,
} from "../db/products";
import { colors, spacing } from "../theme";
import { CURRENCIES } from "../utils/currency";
import { formatMoney } from "../utils/money";

export function ProductsScreen() {
  const db = useSQLiteContext();
  const { organization } = useOrganization();
  const [products, setProducts] = useState<ManagedProduct[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [search, setSearch] = useState("");
  // undefined = dialog closed, null = adding, a product = editing
  const [dialog, setDialog] = useState<ManagedProduct | null | undefined>(
    undefined,
  );
  const [menuFor, setMenuFor] = useState<number | null>(null);
  const [removing, setRemoving] = useState<ManagedProduct | null>(null);
  const [message, setMessage] = useState("");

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

  const symbol = CURRENCIES.find(
    (c) => c.value === organization.currency,
  )!.label.split(" ")[0];
  const shown = products.filter((p) =>
    p.name.toLowerCase().includes(search.trim().toLowerCase()),
  );

  const save = async (name: string, priceMinor: number) => {
    const editing = dialog;
    try {
      if (await productNameExists(db, name, editing?.id))
        return "A product with this name already exists";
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
    setMenuFor(null);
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
      <AppHeader title="Product Management" />
      <View style={styles.top}>
        <Searchbar
          placeholder="Search products"
          value={search}
          onChangeText={setSearch}
        />
        <Button mode="contained" icon="plus" onPress={() => setDialog(null)}>
          Add Product
        </Button>
      </View>

      {loaded && shown.length === 0 ? (
        <EmptyState
          icon="package-variant-closed"
          title={
            products.length === 0 ? "No products yet" : "No matching products"
          }
          message={
            products.length === 0
              ? "Add products here to pick them quickly in daily reports."
              : "Try a different search."
          }
        />
      ) : (
        <FlatList
          data={shown}
          keyExtractor={(p) => String(p.id)}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <Surface elevation={0} style={styles.row}>
              <View style={styles.info}>
                <Text variant="titleMedium">{item.name}</Text>
                <Text variant="bodyMedium" style={styles.muted}>
                  {formatMoney(item.priceMinor, organization.currency)}
                </Text>
                <Chip
                  compact
                  style={[
                    styles.chip,
                    item.active ? styles.active : styles.inactive,
                  ]}
                >
                  {item.active ? "Active" : "Inactive"}
                </Chip>
              </View>
              <IconButton
                icon="pencil"
                accessibilityLabel={`Edit ${item.name}`}
                onPress={() => setDialog(item)}
              />
              <Menu
                visible={menuFor === item.id}
                onDismiss={() => setMenuFor(null)}
                anchor={
                  <IconButton
                    icon="dots-vertical"
                    accessibilityLabel={`More actions for ${item.name}`}
                    onPress={() => setMenuFor(item.id)}
                  />
                }
              >
                <Menu.Item
                  leadingIcon={item.active ? "eye-off" : "eye"}
                  title={item.active ? "Mark inactive" : "Mark active"}
                  onPress={() => toggle(item)}
                />
                <Menu.Item
                  leadingIcon="delete"
                  title="Delete"
                  onPress={() => {
                    setMenuFor(null);
                    setRemoving(item);
                  }}
                />
              </Menu>
            </Surface>
          )}
        />
      )}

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
        message={`Delete "${removing?.name ?? ""}"? Past reports keep their lines. Mark it inactive instead to hide it from the product picker.`}
        confirmLabel="Delete"
        onCancel={() => setRemoving(null)}
        onConfirm={remove}
      />
      <Snackbar
        visible={!!message}
        onDismiss={() => setMessage("")}
        duration={2500}
      >
        {message}
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  top: {
    padding: spacing.lg,
    gap: spacing.md,
    backgroundColor: colors.surface,
  },
  list: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl + spacing.lg,
    gap: spacing.sm,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingLeft: spacing.lg,
    paddingVertical: spacing.sm,
  },
  info: { flex: 1, gap: spacing.xs, alignItems: "flex-start" },
  muted: { color: colors.textSecondary },
  chip: { alignSelf: "flex-start" },
  active: { backgroundColor: colors.primaryContainer },
  inactive: { backgroundColor: "#F3F4F6" },
});
