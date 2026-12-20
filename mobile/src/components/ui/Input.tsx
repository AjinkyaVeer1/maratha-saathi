import { type ComponentProps, useState } from "react";
import {
  type StyleProp,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  View,
  type ViewStyle,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS, RADIUS } from "../../constants/theme";

type IconName = ComponentProps<typeof Ionicons>["name"];

interface FormInputProps extends TextInputProps {
  label?: string;
  required?: boolean;
  rightIcon?: IconName;
  containerStyle?: StyleProp<ViewStyle>;
}

export function FormInput({
  label,
  required = false,
  rightIcon,
  multiline = false,
  containerStyle,
  style,
  onFocus,
  onBlur,
  ...rest
}: FormInputProps) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={[styles.wrapper, containerStyle]}>
      {label ? (
        <Text style={styles.label}>
          {label}
          {required ? <Text style={styles.asterisk}>*</Text> : null}
        </Text>
      ) : null}

      <View
        style={[
          styles.inputBox,
          multiline && styles.inputBoxMultiline,
          focused && styles.inputBoxFocused,
        ]}
      >
        <TextInput
          placeholderTextColor={COLORS.placeholder}
          multiline={multiline}
          textAlignVertical={multiline ? "top" : "center"}
          style={[styles.input, multiline && styles.inputMultiline, style]}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          {...rest}
        />

        {rightIcon ? (
          <Ionicons
            name={rightIcon}
            size={18}
            color={COLORS.accent}
            style={styles.rightIcon}
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
  },
  label: {
    fontSize: 12,
    fontWeight: "500",
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  asterisk: {
    color: COLORS.error,
  },
  inputBox: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surface,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
  },
  inputBoxMultiline: {
    minHeight: 96,
    alignItems: "flex-start",
    paddingVertical: 10,
  },
  inputBoxFocused: {
    borderColor: COLORS.accent,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textPrimary,
    paddingVertical: 8,
  },
  inputMultiline: {
    minHeight: 74,
    paddingTop: 0,
  },
  rightIcon: {
    marginLeft: 8,
  },
});