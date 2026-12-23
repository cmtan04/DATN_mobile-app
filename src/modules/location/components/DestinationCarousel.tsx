import React from "react";
import {
  ScrollView,
  TouchableOpacity,
  Text,
  Image,
  ImageSourcePropType,
  StyleSheet,
  View,
} from "react-native";
import { theme } from "@/app/theme";

interface DestinationItem {
  id: string;
  name: string;
  image: ImageSourcePropType;
}

// Photo authors and licenses: assets/destinations/CREDITS.md
const DESTINATIONS: DestinationItem[] = [
  {
    id: "dalat",
    name: "Đà Lạt",
    image: require("@/../assets/destinations/dalat.jpg"),
  },
  {
    id: "danang",
    name: "Đà Nẵng",
    image: {
      uri: "https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=600&q=80",
    },
  },
  {
    id: "hanoi",
    name: "Hà Nội",
    image: require("@/../assets/destinations/hanoi.jpg"),
  },
  {
    id: "phuquoc",
    name: "Phú Quốc",
    image: require("@/../assets/destinations/phuquoc.jpg"),
  },
  {
    id: "sapa",
    name: "Sapa",
    image: require("@/../assets/destinations/sapa.jpg"),
  },
];

interface DestinationCarouselProps {
  onSelectDestination: (keyword: string) => void;
}

export const DestinationCarousel: React.FC<DestinationCarouselProps> = ({
  onSelectDestination,
}) => {
  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.sectionTitle}>Điểm Đến Phổ Biến</Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollList}
      >
        {DESTINATIONS.map((dest) => (
          <TouchableOpacity
            key={dest.id}
            activeOpacity={0.88}
            onPress={() => onSelectDestination(dest.name)}
            style={styles.card}
          >
            <Image
              source={dest.image}
              style={styles.cardImage}
              resizeMode="cover"
            />
            {/* Gradient Dark Overlay */}
            <View style={styles.overlay} />

            <View style={styles.textContainer}>
              <Text style={styles.cityName}>{dest.name}</Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: theme.spacing.md,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: theme.spacing.lg,
    marginBottom: theme.spacing.sm,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: theme.colors.foreground,
  },
  scrollList: {
    paddingHorizontal: theme.spacing.lg,
    gap: theme.spacing.md,
  },
  card: {
    width: 140,
    height: 180,
    borderRadius: theme.radius.lg,
    overflow: "hidden",
    position: "relative",
    ...theme.shadows.card,
  },
  cardImage: {
    width: "100%",
    height: "100%",
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(24, 24, 27, 0.35)",
  },
  textContainer: {
    position: "absolute",
    bottom: theme.spacing.md,
    left: theme.spacing.md,
    right: theme.spacing.md,
  },
  cityName: {
    fontSize: 16,
    fontWeight: "700",
    color: "#ffffff",
  },
});
