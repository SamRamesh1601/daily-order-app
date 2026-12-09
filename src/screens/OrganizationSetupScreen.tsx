import { useSQLiteContext } from "expo-sqlite";
import { useState } from "react";
import {
  Image,
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import {
  Button,
  SegmentedButtons,
  Snackbar,
  Text,
  TouchableRipple,
  Icon,
} from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppHeader } from "../components/AppHeader";
import { FormSection } from "../components/FormSection";
import { Organization, saveOrganization } from "../db/organization";
import { deleteLogo, logoUri, pickLogo, storeLogo } from "../services/logo";
import { colors, spacing } from "../theme";
import { CURRENCIES, CurrencyCode } from "../utils/currency";
import {
  OrganizationErrors,
  validateOrganization,
} from "../utils/validateOrganization";
import { AppTextInput } from "../components/AppTextInput";
import { ErrorText } from "../components/ErrorText";
import { ORGANIZATION } from "../config";

type Props = {
  initial: Organization | null;
  onSaved: (organization: Organization) => void;
  onBack?: () => void;
};

export function OrganizationSetupScreen({ initial, onSaved, onBack }: Props) {
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();
  const [form, setForm] = useState({
    name: initial?.name ?? "",
    address: initial?.address ?? "",
    contact: initial?.contact ?? "",
    footer: initial?.footer ?? "",
  });
  const [currency, setCurrency] = useState<CurrencyCode>(
    initial?.currency ?? "INR",
  );
  const [logo, setLogo] = useState(
    initial?.logoFile ? logoUri(initial.logoFile) : null,
  );
  const [errors, setErrors] = useState<OrganizationErrors>({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const field = (key: keyof typeof form) => ({
    value: form[key],
    onChangeText: (text: string) => {
      setForm((current) => ({ ...current, [key]: text }));
      setErrors((current) => ({ ...current, [key]: undefined }));
    },
  });

  const errorText = (key: keyof OrganizationErrors) =>
    errors[key] ? <ErrorText>{errors[key]}</ErrorText> : null;

  const chooseLogo = async () => {
    try {
      const uri = await pickLogo();
      if (uri) setLogo(uri);
    } catch {
      setMessage("Could not open the photo library");
    }
  };

  const save = async () => {
    const found = validateOrganization(form);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setMessage("Please correct the highlighted fields");
      return;
    }
    setSaving(true);
    try {
      const oldFile = initial?.logoFile ?? null;
      let logoFile: string | null = null;
      if (logo) {
        logoFile =
          oldFile && logo === logoUri(oldFile)
            ? oldFile
            : await storeLogo(logo);
      }
      const organization: Organization = {
        name: form.name.trim(),
        address: form.address.trim(),
        contact: form.contact.trim(),
        footer: form.footer.trim(),
        currency,
        logoFile,
      };
      await saveOrganization(db, organization);
      if (oldFile && oldFile !== logoFile) deleteLogo(oldFile);
      onSaved(organization);
    } catch {
      setMessage("Could not save. Please try again.");
      setSaving(false);
    }
  };

  return (
    <View style={styles.screen}>
      <AppHeader
        title={initial ? "Organization Profile" : "Organization Setup"}
        icon="domain"
        onBack={onBack}
      />
      <KeyboardAvoidingView behavior="padding" style={styles.screen}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <FormSection title="Logo (optional)" icon="image">
            <View style={styles.logoRow}>
              <TouchableRipple
                onPress={chooseLogo}
                style={styles.logoBox}
                accessibilityLabel="Choose organization logo"
              >
                {logo ? (
                  <Image source={{ uri: logo }} style={styles.logoImage} />
                ) : (
                  <Icon
                    source="image-plus"
                    size={28}
                    color={colors.textSecondary}
                  />
                )}
              </TouchableRipple>
              <View style={styles.flex}>
                <Text variant="bodySmall" style={styles.hint}>
                  Square image, shown on the PDF header.
                </Text>
                {logo ? (
                  <Button compact icon="delete" onPress={() => setLogo(null)}>
                    Remove logo
                  </Button>
                ) : null}
              </View>
            </View>
          </FormSection>

          <FormSection title="Organization Details" icon="domain">
            <View>
              <AppTextInput
                icon="domain"
                label="Organization name *"
                {...field("name")}
                error={!!errors.name}
              />
              {errorText("name")}
            </View>
            <View>
              <AppTextInput
                icon="phone"
                label="Contact number *"
                keyboardType="phone-pad"
                {...field("contact")}
                error={!!errors.contact}
              />
              {errorText("contact")}
            </View>
            <AppTextInput
              icon="map-marker"
              label="Address (optional)"
              multiline
              numberOfLines={4}
              style={{ minHeight: 100 }}
              {...field("address")}
            />
          </FormSection>

          <FormSection title="Report Formatting" icon="file-cog">
            <SegmentedButtons
              value={currency}
              onValueChange={(value) => setCurrency(value as CurrencyCode)}
              buttons={CURRENCIES.map((c) => ({
                ...c,
                showSelectedCheck: false,
              }))}
            />
            <AppTextInput
              icon="format-quote-close"
              label="Slogan (optional)"
              {...field("footer")}
            />
          </FormSection>
        </ScrollView>
        <View
          style={[
            styles.actions,
            { paddingBottom: spacing.md + insets.bottom },
          ]}
        >
          <Button
            mode="contained"
            icon="content-save"
            onPress={save}
            loading={saving}
            disabled={saving}
            contentStyle={styles.button}
          >
            {initial ? "Save Changes" : "Save & Continue"}
          </Button>
        </View>
      </KeyboardAvoidingView>
      <Snackbar
        visible={!!message}
        onDismiss={() => setMessage("")}
        duration={3000}
      >
        {message}
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1, alignItems: "flex-start" },
  content: { padding: spacing.lg, gap: spacing.lg },
  logoRow: { flexDirection: "row", alignItems: "center", gap: spacing.lg },
  logoBox: {
    width: 80,
    height: 80,
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.textSecondary,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  logoImage: { width: 80, height: 80 },
  hint: { color: colors.textSecondary },
  actions: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  button: { minHeight: 56 },
});
