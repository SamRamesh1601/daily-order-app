import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, useFonts } from "@expo-google-fonts/inter";
import { DefaultTheme, NavigationContainer } from "@react-navigation/native";
import { SQLiteProvider } from "expo-sqlite";
import { StatusBar } from "expo-status-bar";
import { PaperProvider } from "react-native-paper";
import { en, registerTranslation } from "react-native-paper-dates";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { migrate } from "./src/db/migrations/migrate";
import { theme } from "./src/theme";
import StackRouter from "./src/navigation/StackRouter";

registerTranslation("en", en);

const navigationTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: theme.colors.primary,
    background: theme.colors.background,
  },
};

export default function App() {
  const [loaded, error] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });
  if (!loaded && !error) return null;

  return (
    <SafeAreaProvider>
      <PaperProvider theme={theme}>
        <SQLiteProvider databaseName="daily-orders.db" onInit={migrate}>
          <NavigationContainer theme={navigationTheme}>
            <StatusBar style="light" />
            <StackRouter />
          </NavigationContainer>
        </SQLiteProvider>
      </PaperProvider>
    </SafeAreaProvider>
  );
}
