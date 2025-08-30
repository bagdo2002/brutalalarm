import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  TextInput,
  SafeAreaView,
  StyleSheet,
} from "react-native";
import { useTranslation } from "react-i18next";

/**
 * RecordingModal Component
 *
 * Handles all recording-related UI including recording interface and naming modal.
 * Provides a complete flow for recording custom alarm sounds.
 *
 * Props:
 *
 * - showRecordingModal: boolean - Whether recording modal is visible
 * - showNamingModal: boolean - Whether naming modal is visible
 * - isRecording: boolean - Whether currently recording
 * - recordingName: string - Name for the recording
 * - onOpenRecordingModal: function - Callback to open recording modal
 * - onCloseRecordingModal: function - Callback to close recording modal
 * - onStartRecording: function - Callback to start recording
 * - onStopRecording: function - Callback to stop recording
 * - onCancelRecording: function - Callback to cancel recording
 * - onRecordingNameChange: function - Callback when recording name changes
 * - onSaveRecording: function - Callback to save recording with name
 * - onCancelNaming: function - Callback to cancel naming process
 * - onOpenCustomVoiceModal: function - Callback to open custom voice modal
 *
 * Features:
 * - Record button in main UI
 * - Hold-to-record interface with visual feedback
 * - Recording tips and instructions
 * - Naming interface for saved recordings
 * - Real-time recording status indicators
 */
const RecordingModal = ({
  showRecordingModal,
  showNamingModal,
  isRecording,
  recordingName,
  onOpenRecordingModal,
  onCloseRecordingModal,
  onStartRecording,
  onStopRecording,
  onCancelRecording,
  onRecordingNameChange,
  onSaveRecording,
  onCancelNaming,
  onOpenCustomVoiceModal,
}) => {
  const { t } = useTranslation();

  return (
    <>
      {/* Recording Button in Main UI */}
      <View style={styles.recordingSection}>
        <Text style={styles.sectionTitle}>{t("customSounds")}</Text>
        <TouchableOpacity
          style={styles.recordButton}
          onPress={onOpenRecordingModal}
          accessibilityLabel={t("recordVoice")}
          accessibilityRole="button"
        >
          <Text style={styles.recordButtonText}>{t("recordVoice")}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.customVoiceButton}
          onPress={onOpenCustomVoiceModal}
          accessibilityLabel={t("createCustomVoice")}
          accessibilityRole="button"
        >
          <Text style={styles.customVoiceButtonText}>
            {t("createCustomVoice")}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Recording Modal */}
      <Modal
        visible={showRecordingModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <SafeAreaView style={styles.modalContainer}>
          {/* Modal Header */}
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{t("recordCustomAlarm")}</Text>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={onCancelRecording}
              accessibilityLabel={t("cancel")}
              accessibilityRole="button"
            >
              <Text style={styles.closeButtonText}>{t("cancel")}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.recordingContent}>
            {/* Recording Instructions */}
            <Text style={styles.recordingInstructions}>
              {t("holdToRecordInstructions")}
            </Text>

            {/* Recording Controls */}
            <View style={styles.recordingControls}>
              <TouchableOpacity
                style={[
                  styles.holdToRecordButton,
                  isRecording && styles.holdToRecordButtonActive,
                ]}
                onPressIn={onStartRecording}
                onPressOut={onStopRecording}
                activeOpacity={0.8}
                accessibilityLabel={
                  isRecording ? t("releaseToStop") : t("holdToRecord")
                }
                accessibilityRole="button"
              >
                <View style={styles.recordButtonInner}>
                  {!isRecording ? (
                    <>
                      {/* Record Circle Icon */}
                      <View style={styles.recordCircle} />
                      <Text style={styles.holdToRecordText}>
                        {t("holdToRecord")}
                      </Text>
                    </>
                  ) : (
                    <>
                      {/* Stop Bars Icon */}
                      <View style={styles.stopBars}>
                        <View style={styles.stopBar} />
                        <View style={styles.stopBar} />
                      </View>
                      <Text style={styles.releaseToStopText}>
                        {t("releaseToStop")}
                      </Text>
                    </>
                  )}
                </View>
              </TouchableOpacity>
            </View>

            {/* Recording Status (shown when recording) */}
            {isRecording && (
              <View style={styles.recordingStatusContainer}>
                <Text style={styles.recordingStatus}>
                  🔴 {t("recordingInProgress")}
                </Text>
                <Text style={styles.recordingTip}>{t("speakClearlyTip")}</Text>
              </View>
            )}

            {/* Recording Tips (shown when not recording) */}
            {!isRecording && (
              <View style={styles.recordingTipsContainer}>
                <Text style={styles.recordingTips}>
                  💡 საუკეთესო შედეგისთვის რჩევები:
                </Text>
                <Text style={styles.recordingTipText}>
                  • იპოვე მშვიდი ადგილი{"\n"}• დაიჭირე მოწყობილობა ახლოს პირთან
                  {"\n"}• ისაუბრე ხმამაღლა და მკაფიოდ{"\n"}• შეინახე 30 წამზე
                  ნაკლებად
                </Text>
              </View>
            )}
          </View>
        </SafeAreaView>
      </Modal>

      {/* Recording Naming Modal */}
      <Modal
        visible={showNamingModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <SafeAreaView style={styles.modalContainer}>
          {/* Naming Modal Header */}
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{t("nameYourRecording")}</Text>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={onCancelNaming}
              accessibilityLabel={t("cancel")}
              accessibilityRole="button"
            >
              <Text style={styles.closeButtonText}>{t("cancel")}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.namingContent}>
            {/* Naming Instructions */}
            <Text style={styles.namingInstructions}>
              {t("namingInstructions")}
            </Text>

            {/* Name Input Field */}
            <TextInput
              style={styles.nameInput}
              value={recordingName}
              onChangeText={onRecordingNameChange}
              placeholder={t("enterRecordingName")}
              placeholderTextColor="#999999"
              autoFocus={true}
              maxLength={50}
              returnKeyType="done"
              onSubmitEditing={onSaveRecording}
              accessibilityLabel={t("enterRecordingName")}
            />

            {/* Naming Action Buttons */}
            <View style={styles.namingButtons}>
              <TouchableOpacity
                style={styles.cancelNamingButton}
                onPress={onCancelNaming}
                accessibilityLabel={t("cancel")}
                accessibilityRole="button"
              >
                <Text style={styles.cancelNamingButtonText}>{t("cancel")}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveNamingButton}
                onPress={onSaveRecording}
                accessibilityLabel={t("saveRecording")}
                accessibilityRole="button"
              >
                <Text style={styles.saveNamingButtonText}>
                  {t("saveRecording")}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </SafeAreaView>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  // Recording section styles (main UI)
  recordingSection: {
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000000",
    marginBottom: 8,
  },
  recordButton: {
    backgroundColor: "#666666",
    padding: 12,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 8,
  },
  recordButtonText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "600",
  },
  customVoiceButton: {
    backgroundColor: "#333333",
    padding: 12,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 8,
  },
  customVoiceButtonText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "600",
  },

  // Modal container styles
  modalContainer: {
    flex: 1,
    backgroundColor: "#ffffff",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    width: "80%",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#000000",
  },
  closeButton: {
    padding: 8,
  },
  closeButtonText: {
    fontSize: 16,
    color: "#666666",
    fontWeight: "600",
  },

  // Recording interface styles
  recordingContent: {
    flex: 1,
    padding: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  recordingInstructions: {
    fontSize: 18,
    color: "#777777",
    textAlign: "center",
    lineHeight: 26,
    marginBottom: 50,
    paddingHorizontal: 10,
  },
  recordingControls: {
    alignItems: "center",
    marginBottom: 30,
  },
  holdToRecordButton: {
    backgroundColor: "#f5f5f5",
    width: 140,
    height: 140,
    borderRadius: 70,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
    borderWidth: 3,
    borderColor: "#e0e0e0",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  holdToRecordButtonActive: {
    backgroundColor: "#ff4444",
    borderColor: "#cc3333",
    transform: [{ scale: 0.95 }],
  },
  recordButtonInner: {
    alignItems: "center",
    justifyContent: "center",
  },
  recordCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#ff4444",
    marginBottom: 8,
  },
  stopBars: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  stopBar: {
    width: 20,
    height: 40,
    backgroundColor: "#ffffff",
    marginHorizontal: 3,
    borderRadius: 2,
  },
  holdToRecordText: {
    color: "#666666",
    fontSize: 12,
    fontWeight: "600",
    textAlign: "center",
  },
  releaseToStopText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "600",
    textAlign: "center",
  },

  // Recording status styles
  recordingStatusContainer: {
    alignItems: "center",
    marginTop: 20,
  },
  recordingStatus: {
    fontSize: 18,
    color: "#e74c3c",
    fontWeight: "700",
    textAlign: "center",
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: "#f8f9fa",
    borderRadius: 20,
    borderWidth: 2,
    borderColor: "#e74c3c",
    marginBottom: 10,
  },
  recordingTip: {
    fontSize: 14,
    color: "#666666",
    textAlign: "center",
    fontStyle: "italic",
    paddingHorizontal: 20,
  },

  // Recording tips styles
  recordingTipsContainer: {
    alignItems: "center",
    marginTop: 20,
    backgroundColor: "#f8f9fa",
    padding: 20,
    borderRadius: 15,
    marginHorizontal: 10,
  },
  recordingTips: {
    fontSize: 16,
    color: "#333333",
    fontWeight: "600",
    marginBottom: 10,
    textAlign: "center",
  },
  recordingTipText: {
    fontSize: 16,
    color: "#666666",
    lineHeight: 25,
    textAlign: "left",
  },

  // Naming modal styles
  namingContent: {
    flex: 1,
    padding: 30,
    marginBottom: 160,
    justifyContent: "center",
  },
  namingInstructions: {
    fontSize: 18,
    color: "#777777",
    textAlign: "center",
    lineHeight: 24,
    marginBottom: 30,
  },
  nameInput: {
    backgroundColor: "#f5f5f5",
    borderWidth: 2,
    borderColor: "#e0e0e0",
    borderRadius: 12,
    padding: 15,
    fontSize: 16,
    color: "#000000",
    marginBottom: 30,
    textAlign: "center",
  },
  namingButtons: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 15,
  },
  cancelNamingButton: {
    flex: 1,
    backgroundColor: "#777777",
    padding: 15,
    borderRadius: 12,
    alignItems: "center",
  },
  cancelNamingButtonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "600",
  },
  saveNamingButton: {
    flex: 1,
    backgroundColor: "#000000",
    padding: 15,
    borderRadius: 12,
    alignItems: "center",
  },
  saveNamingButtonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "600",
  },
});

export default RecordingModal;
