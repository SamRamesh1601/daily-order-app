import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useState } from "react";
import { DatePickerModal } from "react-native-paper-dates";
import type { RootStackParamList } from "../navigation/RootNavigator";
import { fromDateKey, todayKey } from "../utils/date";
import { ReportEditor } from "./ReportEditor";

/**
 * Opened from the tab bar button. The operator can pick any date; the screen is a stack screen,
 * so leaving it (for example after a submission) drops this state and the next visit starts fresh on today.
 */
export function NewReportScreen({
  navigation,
}: NativeStackScreenProps<RootStackParamList, "NewReport">) {
  const [date, setDate] = useState(todayKey);
  const [picking, setPicking] = useState(false);

  return (
    <>
      <ReportEditor
        date={date}
        onPickDate={() => setPicking(true)}
        onBack={navigation.goBack}
      />
      <DatePickerModal
        locale="en"
        mode="single"
        label="Select report date"
        visible={picking}
        date={fromDateKey(date)}
        onDismiss={() => setPicking(false)}
        onConfirm={({ date: picked }) => {
          setPicking(false);
          if (picked) setDate(todayKey(picked));
        }}
      />
    </>
  );
}
