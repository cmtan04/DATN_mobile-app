import React, { useState } from "react";
import {
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/app/theme";

const FAQ_ITEMS = [
  {
    q: "Làm sao để thanh toán đơn đặt phòng?",
    a: "Sau khi chọn ngày và số lượng phòng, hệ thống sẽ tạo mã VietQR động. Bạn mở app ngân hàng quét mã và chuyển đúng nội dung, đơn sẽ tự động xác nhận sau vài giây.",
  },
  {
    q: "Thời gian giữ chỗ tạm thời là bao lâu?",
    a: "Hệ thống giữ phòng trong vòng 15 phút kể từ lúc tạo mã QR. Nếu quá thời gian này chưa thanh toán, đơn sẽ tự động hủy.",
  },
  {
    q: "Chính sách hủy phòng và hoàn tiền như thế nào?",
    a: "Bạn có thể hủy phòng tại mục Chuyến đi của tôi. Tỷ lệ hoàn tiền phụ thuộc vào thời điểm hủy so với ngày nhận phòng (hủy trước 7 ngày hoàn 100%, 3–7 ngày hoàn 80%).",
  },
  {
    q: "Tôi muốn đăng ký làm Chủ nhà thì làm thế nào?",
    a: "Vào mục Cá nhân > Đăng ký trở thành Chủ nhà để gửi yêu cầu xét duyệt lên Ban quản trị.",
  },
];

export const SupportScreen: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      <Text style={styles.sectionTitle}>Câu hỏi thường gặp (FAQ)</Text>
      <View style={styles.faqList}>
        {FAQ_ITEMS.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <TouchableOpacity
              key={item.q}
              style={styles.faqCard}
              onPress={() => setOpenIndex(isOpen ? null : idx)}
              activeOpacity={0.8}
            >
              <View style={styles.faqHeader}>
                <Text style={styles.faqQuestion}>{item.q}</Text>
                <Ionicons
                  name={isOpen ? "chevron-up" : "chevron-down"}
                  size={18}
                  color={theme.colors.primary}
                />
              </View>
              {isOpen && <Text style={styles.faqAnswer}>{item.a}</Text>}
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={styles.sectionTitle}>Liên hệ hỗ trợ 24/7</Text>
      <View style={styles.contactCard}>
        <TouchableOpacity
          style={styles.contactRow}
          onPress={() => Linking.openURL("tel:19001234")}
        >
          <Ionicons name="call-outline" size={22} color={theme.colors.primary} />
          <View style={styles.contactInfo}>
            <Text style={styles.contactLabel}>Hotline</Text>
            <Text style={styles.contactValue}>1900 1234</Text>
          </View>
        </TouchableOpacity>

        <View style={styles.divider} />

        <TouchableOpacity
          style={styles.contactRow}
          onPress={() => Linking.openURL("mailto:support@bookingdatn.vn")}
        >
          <Ionicons name="mail-outline" size={22} color={theme.colors.primary} />
          <View style={styles.contactInfo}>
            <Text style={styles.contactLabel}>Email hỗ trợ</Text>
            <Text style={styles.contactValue}>support@bookingdatn.vn</Text>
          </View>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  content: {
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.xxxl,
  },
  sectionTitle: {
    ...theme.typography.h3,
    color: theme.colors.foreground,
    marginBottom: theme.spacing.md,
    marginTop: theme.spacing.sm,
  },
  faqList: {
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.xl,
  },
  faqCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
    ...theme.shadows.card,
  },
  faqHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: theme.spacing.sm,
  },
  faqQuestion: {
    ...theme.typography.bodyLarge,
    color: theme.colors.foreground,
    fontWeight: "600",
    flex: 1,
  },
  faqAnswer: {
    ...theme.typography.body,
    color: theme.colors.mutedForeground,
    marginTop: theme.spacing.sm,
    lineHeight: 20,
  },
  contactCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
    ...theme.shadows.card,
  },
  contactRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  contactInfo: {
    flex: 1,
  },
  contactLabel: {
    ...theme.typography.caption,
    color: theme.colors.mutedForeground,
  },
  contactValue: {
    ...theme.typography.bodyLarge,
    color: theme.colors.primary,
    fontWeight: "700",
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.border,
    marginVertical: theme.spacing.xs,
  },
});
