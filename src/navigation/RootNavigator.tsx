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
import { MainTabs } from "./MainTabs";
import { HistoryScreen } from "../screens/HistoryScreen";

export type RootStackParamList = {
  NewReport: undefined;
  History: undefined;
  OrganizationProfile: undefined;
  ReportEntry: { reportId: number };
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
        <Stack.Screen name="History" component={HistoryScreen} />
        <Stack.Screen name="NewReport" component={NewReportScreen} />
        <Stack.Screen
          name="OrganizationProfile"
          component={OrganizationProfile}
        />
        <Stack.Screen name="ReportEntry" component={ReportEntry} />
      </Stack.Navigator>
    </OrganizationContext.Provider>
  );
}
