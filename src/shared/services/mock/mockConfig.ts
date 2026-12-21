export const isMockModeEnabled = (): boolean => {
  return (
    process.env.EXPO_PUBLIC_USE_MOCK === "true" &&
    process.env.NODE_ENV !== "test" &&
    !process.env.JEST_WORKER_ID
  );
};
