import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  FlatList,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { TOPOGRAPHY } from "../constants/typography";
import { COLORS } from "../constants/colors";
import { LAYOUT } from "../constants/layout";

const MonthSelectorModal = ({
  visible,
  onClose,
  data,
  currentMonthIndex,
  onSelectMonth,
  availableYears = [],
  selectedYear,
  onSelectYear,
}) => {
  return (
    <Modal
      animationType="fade"
      transparent={true}
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          activeOpacity={1}
        />

        <View style={styles.modalContent}>
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Jump to Month</Text>
              <Text style={styles.subtitle}>Select a month to view</Text>
            </View>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={onClose}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Close month selector"
            >
              <Ionicons name="close" size={24} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>

          {availableYears.length > 1 && onSelectYear && (
            <View style={styles.yearRow}>
              {availableYears.map((year) => {
                const isActive = year === selectedYear;
                return (
                  <TouchableOpacity
                    key={year}
                    style={[
                      styles.yearChip,
                      isActive && styles.yearChipSelected,
                    ]}
                    onPress={() => onSelectYear(year)}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityLabel={`Year ${year}`}
                    accessibilityState={{ selected: isActive }}
                  >
                    <Text
                      style={[
                        styles.yearChipText,
                        isActive && styles.yearChipTextSelected,
                      ]}
                    >
                      {year}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          <FlatList
            data={data}
            numColumns={2}
            key={2}
            columnWrapperStyle={styles.columnWrapper}
            contentContainerStyle={styles.listContent}
            keyExtractor={(item) => item.id.toString()}
            renderItem={({ item, index }) => {
              const isSelected = index === currentMonthIndex;
              return (
                <TouchableOpacity
                  style={[
                    styles.gridItem,
                    isSelected && styles.gridItemSelected,
                  ]}
                  onPress={() => onSelectMonth(index)}
                  activeOpacity={0.7}
                  accessibilityRole="button"
                  accessibilityLabel={item.monthName}
                  accessibilityState={{ selected: isSelected }}
                >
                  <Text
                    style={[
                      styles.gridItemText,
                      isSelected && styles.gridItemTextSelected,
                    ]}
                  >
                    {item.monthName}
                  </Text>
                  {isSelected && (
                    <Ionicons
                      name="checkmark-circle"
                      size={18}
                      color={COLORS.white}
                      style={styles.checkIcon}
                    />
                  )}
                </TouchableOpacity>
              );
            }}
            showsVerticalScrollIndicator={false}
          />
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)", // Darker, cleaner dim
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContent: {
    width: "100%",
    maxWidth: 400,
    backgroundColor: COLORS.surface,
    borderRadius: LAYOUT.radius.modal,
    padding: LAYOUT.spacing.l,
    maxHeight: "80%",

    // Elevation (Android) & Shadow (iOS)
    elevation: 8,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 24,
  },
  title: {
    ...TOPOGRAPHY.h2,
    marginBottom: 4,
  },
  subtitle: {
    ...TOPOGRAPHY.bodySecondary,
  },
  closeButton: {
    padding: LAYOUT.spacing.s,
    backgroundColor: COLORS.background,
    borderRadius: LAYOUT.radius.pill,
  },

  listContent: {
    paddingBottom: 8,
  },
  yearRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 16,
  },
  yearChip: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  yearChipSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primaryDark,
  },
  yearChipText: {
    ...TOPOGRAPHY.label,
    color: COLORS.textPrimary,
  },
  yearChipTextSelected: {
    color: COLORS.white,
  },
  columnWrapper: {
    gap: 12,
    marginBottom: 12,
  },
  gridItem: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: "transparent",
  },
  gridItemSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primaryDark,
  },
  gridItemText: {
    ...TOPOGRAPHY.bodySecondary,
    fontWeight: "600",
    color: COLORS.textPrimary,
  },
  gridItemTextSelected: {
    color: COLORS.white,
  },
  checkIcon: {
    marginLeft: 8,
  },
});

export default MonthSelectorModal;
