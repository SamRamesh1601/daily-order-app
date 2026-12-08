import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { ScrollView, StyleSheet, View } from "react-native";
import { List } from "react-native-paper";
import { AppHeader } from "../components/AppHeader";
import { useOrganization } from "../context/OrganizationContext";
import type { RootStackParamList } from "../navigation/RootNavigator";
import { colors, fontSizes } from "../theme";
import { CURRENCIES } from "../utils/currency";
import appJson from "../../app.json";

export function SettingsScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { organization } = useOrganization();
  const openProfile = () => navigation.navigate("OrganizationProfile");
  const chevron = (props: object) => (
    <List.Icon {...props} icon="chevron-right" />
  );
  const currency =
    CURRENCIES.find((c) => c.value === organization.currency)?.label ??
    organization.currency;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <AppHeader title="Settings" icon="cog" />
      <ScrollView>
        <List.Section>
          <List.Subheader>Organization</List.Subheader>
          <List.Item
            titleStyle={styles.title}
            descriptionStyle={styles.description}
            title="Organization Profile"
            description={`${organization.name} • ${organization.contact}`}
            left={(p) => <List.Icon {...p} icon="domain" />}
            right={chevron}
            onPress={openProfile}
          />
          <List.Item
            titleStyle={styles.title}
            descriptionStyle={styles.description}
            title="Logo"
            description={organization.logoFile ? "Logo set" : "No logo"}
            left={(p) => <List.Icon {...p} icon="image-outline" />}
            right={chevron}
            onPress={openProfile}
          />
        </List.Section>
        <List.Section>
          <List.Subheader>Reports</List.Subheader>
          <List.Item
            titleStyle={styles.title}
            descriptionStyle={styles.description}
            title="Currency"
            description={currency}
            left={(p) => <List.Icon {...p} icon="currency-inr" />}
            right={chevron}
            onPress={openProfile}
          />
          <List.Item
            titleStyle={styles.title}
            descriptionStyle={styles.description}
            title="Slogan"
            description={organization.footer || "Not set"}
            left={(p) => <List.Icon {...p} icon="text-short" />}
            right={chevron}
            onPress={openProfile}
          />
        </List.Section>
        <List.Section>
          <List.Subheader>Information</List.Subheader>
          <List.Item
            titleStyle={styles.title}
            descriptionStyle={styles.description}
            title="Version"
            description={appJson.expo.version}
            left={(p) => <List.Icon {...p} icon="check-decagram-outline" />}
          />
        </List.Section>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: fontSizes.listTitle },
  description: { fontSize: fontSizes.listDescription },
});
