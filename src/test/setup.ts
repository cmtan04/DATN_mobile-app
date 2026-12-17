import { jest } from "@jest/globals";

if (typeof (globalThis as { __DEV__?: boolean }).__DEV__ === "undefined") {
  (globalThis as { __DEV__?: boolean }).__DEV__ = true;
}

const mockSecureStoreMemory = new Map<string, string>();

export const resetMockSecureStore = () => {
  mockSecureStoreMemory.clear();
};

export const seedMockSecureStore = (entries: Record<string, string>) => {
  Object.entries(entries).forEach(([k, v]) => mockSecureStoreMemory.set(k, v));
};

export const getMockSecureStoreSnapshot = () =>
  Object.fromEntries(mockSecureStoreMemory.entries());

jest.mock("expo-secure-store", () => ({
  getItemAsync: jest.fn(async (key: string) => mockSecureStoreMemory.get(key) ?? null),
  setItemAsync: jest.fn(async (key: string, value: string) => {
    mockSecureStoreMemory.set(key, value);
  }),
  deleteItemAsync: jest.fn(async (key: string) => {
    mockSecureStoreMemory.delete(key);
  }),
}));

jest.mock("expo-image-picker", () => ({
  MediaTypeOptions: { Images: "Images" },
  requestMediaLibraryPermissionsAsync: jest.fn(async () => ({
    status: "granted",
    granted: true,
  })),
  launchImageLibraryAsync: jest.fn(async () => ({
    canceled: true,
    assets: [],
  })),
}));

jest.mock("expo-device", () => ({
  isDevice: false,
  modelName: "TestSimulator",
}));

jest.mock("@expo/vector-icons", () => {
  const React = require("react");
  const { Text } = require("react-native");
  const createIcon =
    (family: string) =>
    ({ name }: { name: string }) =>
      React.createElement(Text, { testID: `icon-${family}-${name}` }, name);
  return {
    Ionicons: createIcon("Ionicons"),
    MaterialIcons: createIcon("MaterialIcons"),
    Feather: createIcon("Feather"),
  };
});

jest.mock("react-native-safe-area-context", () => {
  const React = require("react");
  const { View } = require("react-native");
  const insets = { top: 0, right: 0, bottom: 0, left: 0 };
  const frame = { x: 0, y: 0, width: 390, height: 844 };
  const SafeAreaInsetsContext = React.createContext(insets);
  const SafeAreaFrameContext = React.createContext(frame);
  return {
    SafeAreaInsetsContext,
    SafeAreaFrameContext,
    initialWindowMetrics: { frame, insets },
    SafeAreaProvider: ({ children }: { children?: unknown }) =>
      React.createElement(
        SafeAreaInsetsContext.Provider,
        { value: insets },
        React.createElement(View, null, children)
      ),
    SafeAreaView: ({ children }: { children?: unknown }) =>
      React.createElement(View, null, children),
    useSafeAreaInsets: () => insets,
    useSafeAreaFrame: () => frame,
  };
});
