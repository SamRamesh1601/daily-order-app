import {
  createNativeStackNavigator,
  NativeStackScreenProps,
} from "@react-navigation/native-stack";
import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { ActivityIndicator } from "react-native-paper";
import { EmptyState } from "../components/EmptyState";
import {
  OrganizationContext,
  useOrganization,
} from "../context/OrganizationContext";
import { getOrganization, Organization } from "../db/organization";
import { OrganizationSetupScreen } from "../screens/OrganizationSetupScreen";
import { ReportEditor } from "../screens/ReportEditor";
import { NewReportScreen } from "../screens/NewReportScreen";
import { PdfPreviewScreen } from "../screens/PdfPreviewScreen";
import { ReportSummaryScreen } from "../screens/ReportSummaryScreen";
import { MainTabs } from "./MainTabs";

export type RootStackParamList = {
  Main: undefined;
  NewReport: undefined;
  OrganizationProfile: undefined;
  ReportEntry: { reportId: number };
  ReportSummary: { reportId: number; fromEditor?: boolean };
  PdfPreview: { reportId: number };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

function OrganizationProfile({
  navigation,
}: NativeStackScreenProps<RootStackParamList, "OrganizationProfile">) {
  const { organization, setOrganization } = useOrganization();
  return (
    <OrganizationSetupScreen
      initial={organization}
      onBack={navigation.goBack}
      onSaved={(saved) => {
        setOrganization(saved);
        navigation.goBack();
      }}
    />
  );
}

function ReportEntry({
  navigation,
  route,
}: NativeStackScreenProps<RootStackParamList, "ReportEntry">) {
  return (
    <ReportEditor reportId={route.params.reportId} onBack={navigation.goBack} />
  );
}

export function RootNavigator() {
  const db = useSQLiteContext();
  // undefined = still loading, null = first launch
  const [organization, setOrganization] = useState<
    Organization | null | undefined
  >(undefined);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    getOrganization(db).then(setOrganization, () => setFailed(true));
  }, [db]);

  if (failed) {
    return (
      <EmptyState
        icon="alert-circle-outline"
        title="Could not load data"
        message="Close the app and open it again."
      />
    );
  }
  if (organization === undefined) {
    return (
      <View style={{ flex: 1, justifyContent: "center" }}>
        <ActivityIndicator />
      </View>
    );
  }
  if (organization === null) {
    return <OrganizationSetupScreen initial={null} onSaved={setOrganization} />;
  }
  return (
    <OrganizationContext.Provider value={{ organization, setOrganization }}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Main" component={MainTabs} />
        <Stack.Screen name="NewReport" component={NewReportScreen} />
        <Stack.Screen
          name="OrganizationProfile"
          component={OrganizationProfile}
        />
        <Stack.Screen name="ReportEntry" component={ReportEntry} />
        <Stack.Screen name="ReportSummary" component={ReportSummaryScreen} />
        <Stack.Screen name="PdfPreview" component={PdfPreviewScreen} />
      </Stack.Navigator>
    </OrganizationContext.Provider>
  );
}
