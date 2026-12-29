import { Platform } from "react-native";

const ENV_API_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, "");

export const API_BASE_URL =
  ENV_API_URL ||
  Platform.select({
    android: "http://10.0.2.2:8787/api", // Android emulator default
    ios: "http://localhost:8787/api",    // iOS simulator default
    web: "http://localhost:8787/api",
    default: "http://localhost:8787/api",
  })!;

export const CHAT_READ_ONLY = true;