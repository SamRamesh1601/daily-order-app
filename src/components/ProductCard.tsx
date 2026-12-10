import { Card, Button, Avatar, useTheme } from "react-native-paper";
import { Product } from "../db/products";
import { formatMoney } from "../utils/money";
import { Organization } from "../db/organization";

type Props = {
  item: Product;
  currency: Organization['currency'];
  onEdit: () => void;
  onDelete: () => void;
};

export function ProductCard({ item, currency, onEdit, onDelete }: Props) {
  const { colors } = useTheme();

  return (
    <Card mode="elevated" onPress={onEdit} accessibilityLabel={`${item.name}. Tap to edit`}>
      <Card.Title
        title={item.name}
        titleVariant="titleMedium"
        subtitle={formatMoney(item.priceMinor, currency)}
        subtitleVariant="bodyMedium"
        subtitleStyle={{ color: colors.onSurfaceVariant }}
        left={(props) => (
          <Avatar.Text
            {...props}
            label={item.name.charAt(0).toUpperCase()}
            style={{ backgroundColor: colors.primaryContainer }}
            color={colors.onPrimaryContainer}
          />
        )}
      />

      <Card.Actions>
        <Button
          mode="text"
          icon="delete"
          textColor={colors.error}
          onPress={onDelete}
          accessibilityLabel={`Delete ${item.name}`}
        >
          Delete
        </Button>
        <Button
          mode="contained-tonal"
          icon="pencil"
          onPress={onEdit}
          accessibilityLabel={`Edit ${item.name}`}
        >
          Edit
        </Button>
      </Card.Actions>
    </Card>
  );
}