import type { ComponentProps, Ref } from "react";
import type { TextInput as NativeTextInput } from "react-native";
import { TextInput } from "react-native-paper";
import { fontSizes } from "../theme";

type Props = ComponentProps<typeof TextInput> & {
  /** Leading icon that shows what to type in the field. */
  icon?: string;
  ref?: Ref<NativeTextInput>;
};

/** Outlined Paper input with large text and an optional leading icon. */
export function AppTextInput({ icon, style, left, ...props }: Props) {
  return (
    <TextInput
      mode="outlined"
      left={left ?? (icon ? <TextInput.Icon icon={icon} /> : undefined)}
      style={[{ fontSize: fontSizes.input }, style]}
      {...props}
    />
  );
}
