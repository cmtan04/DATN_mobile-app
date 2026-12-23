import React, { useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { theme } from "@/app/theme";
import { useBanks } from "@/modules/payment/hooks/usePaymentQueries";
import { RefundAccountForm, filterBanks } from "../utils/refundUtils";
import { sheetStyles } from "./BookingSheet";

interface RefundAccountFieldsProps {
  value: RefundAccountForm;
  onChange: (value: RefundAccountForm) => void;
}

/** Bank, account number and holder. The list opens in place: a nested Modal is unsafe on iOS. */
export const RefundAccountFields: React.FC<RefundAccountFieldsProps> = ({
  value,
  onChange,
}) => {
  const [query, setQuery] = useState("");
  const banks = useBanks();
  const matches = filterBanks(banks.data ?? [], query);

  return (
    <>
      {value.bank ? (
        <TouchableOpacity
          style={styles.selected}
          onPress={() => {
            setQuery("");
            onChange({ ...value, bank: null });
          }}
          accessibilityRole="button"
          accessibilityLabel={`Ngân hàng ${value.bank.name}, chạm để đổi`}
        >
          <Text style={[sheetStyles.text, styles.bankName]}>{value.bank.name}</Text>
          <Text style={styles.change}>Đổi</Text>
        </TouchableOpacity>
      ) : banks.data ? (
        <View style={styles.picker}>
          <TextInput
            style={sheetStyles.input}
            placeholder="Tìm ngân hàng"
            accessibilityLabel="Tìm ngân hàng"
            placeholderTextColor={theme.colors.mutedForeground}
            value={query}
            onChangeText={setQuery}
            autoCorrect={false}
          />
          <ScrollView
            style={styles.list}
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
          >
            {matches.map((bank) => (
              <TouchableOpacity
                key={bank.bin}
                style={styles.option}
                onPress={() => onChange({ ...value, bank })}
                accessibilityRole="button"
                accessibilityLabel={`Chọn ngân hàng ${bank.name}`}
              >
                <Text style={sheetStyles.text}>{bank.name}</Text>
              </TouchableOpacity>
            ))}
            {matches.length === 0 && (
              <Text style={[sheetStyles.hint, styles.empty]}>
                Không tìm thấy ngân hàng phù hợp.
              </Text>
            )}
          </ScrollView>
        </View>
      ) : banks.isFetching ? (
        <ActivityIndicator color={theme.colors.primary} />
      ) : (
        <View style={styles.picker}>
          <Text style={sheetStyles.error}>Không tải được danh sách ngân hàng.</Text>
          <TouchableOpacity
            style={styles.retry}
            onPress={() => void banks.refetch()}
            accessibilityRole="button"
            accessibilityLabel="Tải lại danh sách ngân hàng"
          >
            <Text style={styles.change}>Thử lại</Text>
          </TouchableOpacity>
        </View>
      )}
      <TextInput
        style={sheetStyles.input}
        placeholder="Số tài khoản nhận tiền"
        accessibilityLabel="Số tài khoản nhận tiền"
        placeholderTextColor={theme.colors.mutedForeground}
        value={value.accountNumber}
        onChangeText={(accountNumber) => onChange({ ...value, accountNumber })}
        autoCapitalize="characters"
        autoCorrect={false}
      />
      <TextInput
        style={sheetStyles.input}
        placeholder="Tên chủ tài khoản"
        accessibilityLabel="Tên chủ tài khoản"
        placeholderTextColor={theme.colors.mutedForeground}
        value={value.accountHolder}
        onChangeText={(accountHolder) => onChange({ ...value, accountHolder })}
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={100}
      />
    </>
  );
};

const styles = StyleSheet.create({
  picker: { gap: theme.spacing.sm },
  list: {
    maxHeight: 176,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
  },
  option: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: theme.spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.colors.border,
  },
  empty: { padding: theme.spacing.md },
  selected: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.primary,
    borderRadius: theme.radius.md,
  },
  bankName: { flex: 1, fontWeight: "600" },
  change: {
    ...theme.typography.body,
    color: theme.colors.primary,
    fontWeight: "700",
    textDecorationLine: "underline",
  },
  retry: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start" },
});
