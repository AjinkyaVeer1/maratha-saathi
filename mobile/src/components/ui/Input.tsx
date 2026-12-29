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
  error?: string;
  containerStyle?: StyleProp<ViewStyle>;
}

export function FormInput({
  label,
  required = false,
  rightIcon,
  error,
  multiline = false,
  editable = true,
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
          focused && !error && editable && styles.inputBoxFocused,
          Boolean(error) && styles.inputBoxError,
          !editable && styles.inputBoxDisabled,
        ]}
      >
        <TextInput
          placeholderTextColor={COLORS.placeholder}
          multiline={multiline}
          editable={editable}
          textAlignVertical={multiline ? "top" : "center"}
          style={[
            styles.input,
            multiline && styles.inputMultiline,
            !editable && styles.inputDisabled,
            style,
          ]}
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

      {error ? <Text style={styles.errorText}>{error}</Text> : null}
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
  inputBoxError: {
    borderColor: COLORS.error,
  },
  inputBoxDisabled: {
    backgroundColor: COLORS.background,
    opacity: 0.72,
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
  inputDisabled: {
    color: COLORS.textSecondary,
  },
  rightIcon: {
    marginLeft: 8,
  },
  errorText: {
    fontSize: 11.5,
    color: COLORS.error,
    marginTop: 4,
  },
});