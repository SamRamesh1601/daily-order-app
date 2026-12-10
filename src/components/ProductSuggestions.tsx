import { Pressable, StyleSheet, View } from "react-native";
import { Icon, Text } from "react-native-paper";
import { ORGANIZATION } from "../config";
import type { Product } from "../db/products";
import { colors, spacing } from "../theme";
import { formatMoney } from "../utils/money";

type Props = {
  products: Product[];
  onPick: (product: Product) => void;
};

/**
 * Saved products that match what is being typed. It is a full-width block
 * under the row (not a floating popup), so it is never clipped by the table
 * and every item is easy to tap.
 */
export function ProductSuggestions({ products, onPick }: Props) {
  return (
    <View style={styles.box} accessibilityLabel="Saved products">
      <View style={styles.heading}>
        <Icon source="bookmark-multiple" size={20} color={colors.primary} />
        <Text variant="labelMedium" style={styles.headingText}>
          Saved products - tap to fill the price
        </Text>
      </View>
      {products.map((product) => (
        <Pressable
          key={product.id}
          onPress={() => onPick(product)}
          accessibilityRole="button"
          accessibilityLabel={`${product.name}, ${formatMoney(product.priceMinor, ORGANIZATION.currency)}`}
          style={({ pressed }) => [styles.item, pressed && styles.pressed]}
        >
          <Icon source="package-variant" size={24} color={colors.secondary} />
          <Text variant="bodyLarge" numberOfLines={1} style={styles.name}>
            {product.name}
          </Text>
         <Text variant="titleMedium" style={{ color: colors.primary }}>
            {formatMoney(product.priceMinor, ORGANIZATION.currency)}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: colors.primaryContainer,
    borderTopWidth: 1,
    borderTopColor: "#D1D5DB",
    paddingBottom: spacing.xs,
  },
  heading: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
  },
  headingText: { color: colors.onPrimaryContainer },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    minHeight: 52,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  pressed: { backgroundColor: colors.primaryContainer },
  name: { flex: 1, color: colors.text },
  price: { color: colors.text },
});
