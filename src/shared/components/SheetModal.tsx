import React, { useEffect, useRef } from "react";
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  StyleProp,
  StyleSheet,
  useWindowDimensions,
  View,
  ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { theme } from "@/app/theme";

interface SheetModalProps {
  visible: boolean;
  onClose: () => void;
  /** iOS only: runs once the sheet is gone, when another one may open. */
  onDismiss?: () => void;
  style?: StyleProp<ViewStyle>;
  /** `close` slides the sheet down, then calls `onClose`. */
  children: (close: () => void) => React.ReactNode;
}

/** Bottom sheet: the grey area fades in place while only the sheet slides. */
export const SheetModal: React.FC<SheetModalProps> = ({
  visible,
  onClose,
  onDismiss,
  style,
  children,
}) => {
  const { height } = useWindowDimensions();
  const { bottom } = useSafeAreaInsets();
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) {
      progress.setValue(0);
      return;
    }
    Animated.timing(progress, {
      toValue: 1,
      duration: 300,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [visible, progress]);

  const close = () =>
    Animated.timing(progress, {
      toValue: 0,
      duration: 200,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) onClose();
    });

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="fade"
      onRequestClose={close}
      onDismiss={onDismiss}
    >
      <KeyboardAvoidingView style={styles.container} behavior="padding">
        <Animated.View style={[styles.backdrop, { opacity: progress }]}>
          {/* Screen readers use the sheet's own close button */}
          <Pressable
            testID="sheet-backdrop"
            accessible={false}
            style={styles.fill}
            onPress={close}
          />
        </Animated.View>
        <Animated.View
          accessibilityViewIsModal
          style={[
            styles.sheet,
            {
              paddingBottom: bottom,
              transform: [
                {
                  translateY: progress.interpolate({
                    inputRange: [0, 1],
                    outputRange: [height, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <View style={[styles.content, style]}>{children(close)}</View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "flex-end" },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0,0,0,0.45)",
  },
  fill: { flex: 1 },
  sheet: {
    maxHeight: "90%",
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: theme.radius.xl,
    borderTopRightRadius: theme.radius.xl,
  },
  content: { flexShrink: 1 },
});
