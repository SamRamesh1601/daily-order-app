import { useFocusEffect } from "@react-navigation/native";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { FlatList, StyleSheet, View } from "react-native";
import {
  Button,
  Chip,
  Divider,
  Icon,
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
import { colors, fontSizes, spacing, theme } from "../theme";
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
      <AppHeader title="Products" icon="package-variant-closed" />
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
    
<Surface
  elevation={1}
  style={[
    styles.card,
    {
      backgroundColor: theme.colors.surface,
      borderRadius: theme.roundness * 3,
    },
  ]}
>
  <View style={styles.cardContent}>
    {/* Product information */}
    <View style={styles.topRow}>
      <View style={styles.info}>
        <Text
          style={[
            styles.itemName,
            {
              color: theme.colors.onSurface,
              fontSize: fontSizes.listTitle,
            },
          ]}
        >
          {item.name}
        </Text>

        <Text
          variant="titleLarge"
          style={{ color: theme.colors.primary }}
        >
          {formatMoney(item.priceMinor, organization.currency)}
        </Text>
      </View>

      {/* Visibility status */}
      <View
        style={[
          styles.statusBadge,
          {
            backgroundColor: item.active
              ? theme.colors.secondaryContainer
              : theme.colors.surfaceVariant,
          },
        ]}
      >
        <Text
          variant="labelMedium"
          style={{
            color: item.active
              ? theme.colors.onSecondaryContainer
              : theme.colors.onSurfaceVariant,
          }}
        >
          {item.active ? "Active" : "Hidden"}
        </Text>
      </View>
    </View>

    <Divider
      style={[
        styles.divider,
        { backgroundColor: theme.colors.outlineVariant },
      ]}
    />

        <View style={styles.actions}>
                <Button
                  icon="pencil"
                  accessibilityLabel={`Edit ${item.name}`}
                  onPress={() => setDialog(item)}
                >
                  Edit
                </Button>
                <Button
                  icon={item.active ? "eye-off" : "eye"}
                  accessibilityLabel={`${item.active ? "Hide" : "Show"} ${item.name}`}
                  onPress={() => toggle(item)}
                >
                  {item.active ? "Hide" : "Show"}
                </Button>
                <Button
                  icon="delete"
                  textColor={colors.error}
                  accessibilityLabel={`Delete ${item.name}`}
                  onPress={() => setRemoving(item)}
                >
                  Delete
                </Button>
              </View>
  </View>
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
        message={`Delete "${removing?.name ?? ""}"? Past reports keep their lines. Use Hide instead to remove it from the product picker.`}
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

  topRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },

  card: {
    marginVertical: spacing.xs,
    marginHorizontal: spacing.xs,
    overflow: "hidden",
  },

  cardContent: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },

  itemName: {
    fontWeight: "normal",
    lineHeight: 26,
  },

  statusBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: 20,
  },

  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: spacing.md,
  },

  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },

  visibilityInfo: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },

});
