import {
  createNativeStackNavigator,
  NativeStackScreenProps,
} from "@react-navigation/native-stack";
import { ReportEditor } from "../screens/ReportEditor";
import ReportsList from "../screens/ReportsList";
import { NewReportScreen } from "../screens/NewReport";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors } from "../theme";
import { ProductsScreen } from "../screens/ProductsScreen";

export type RootStackParamList = {
  NewReport: undefined;
  History: undefined;
  OrganizationProfile: undefined;
  ReportEntry: { reportId: number };
  ProductsScreen: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

function ReportEntry({
  navigation,
  route,
}: NativeStackScreenProps<RootStackParamList, "ReportEntry">) {
  return (
    <ReportEditor reportId={route.params.reportId} onBack={navigation.goBack} />
  );
}

export default function StackRouter() {
  return (
    <SafeAreaView edges={['left', "right","bottom"]} style={{flex: 1, backgroundColor: colors.surface}}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="History" component={ReportsList} />
        <Stack.Screen name="NewReport" component={NewReportScreen} />
        <Stack.Screen name="ReportEntry" component={ReportEntry} />
        <Stack.Screen name="ProductsScreen" component={ProductsScreen} />
      </Stack.Navigator>
    </SafeAreaView>
  );
}
