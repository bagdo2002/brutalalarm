import React, { useState, useEffect } from "react";
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  SafeAreaView,
  Animated,
  Dimensions,
  ScrollView,
} from "react-native";
import { useTranslation } from "react-i18next";
import AsyncStorage from "@react-native-async-storage/async-storage";

const { width: screenWidth, height: screenHeight } = Dimensions.get("window");
const isSmallScreen = screenHeight < 700;

const ONBOARDING_STORAGE_KEY = "@brutal_alarm_onboarding_complete";
const ONBOARDING_PREFERENCES_KEY = "@brutal_alarm_onboarding_preferences";

export default function OnboardingFlow({ onComplete }) {
  const { t } = useTranslation();
  const [currentStep, setCurrentStep] = useState(0);
  const [preferences, setPreferences] = useState({
    wakeUpStyle: null,
    voiceType: null,
    alarmCount: null,
    dailyReminders: null,
    premiumVoices: null,
  });
  const [slideAnim] = useState(new Animated.Value(0));
  const [scaleAnim] = useState(new Animated.Value(1));

  const questions = [
    {
      id: "wakeUpStyle",
      question: t("onboarding.wakeUpStyle.question"),
      options: [
        {
          id: "calm",
          text: t("onboarding.wakeUpStyle.options.calm"),
          emoji: "🌅",
          color: "#4a90e2",
        },
        {
          id: "loud",
          text: t("onboarding.wakeUpStyle.options.loud"),
          emoji: "💥",
          color: "#e74c3c",
        },
        {
          id: "motivational",
          text: t("onboarding.wakeUpStyle.options.motivational"),
          emoji: "💪",
          color: "#f39c12",
        },
        {
          id: "funny",
          text: t("onboarding.wakeUpStyle.options.funny"),
          emoji: "😂",
          color: "#9b59b6",
        },
      ],
    },
    {
      id: "voiceType",
      question: t("onboarding.voiceType.question"),
      options: [
        {
          id: "own",
          text: t("onboarding.voiceType.options.own"),
          emoji: "🎤",
          color: "#2ecc71",
        },
        {
          id: "navySeal",
          text: t("onboarding.voiceType.options.navySeal"),
          emoji: "🎖️",
          color: "#34495e",
        },
        {
          id: "yogaInstructor",
          text: t("onboarding.voiceType.options.yogaInstructor"),
          emoji: "🧘",
          color: "#1abc9c",
        },
        {
          id: "drillSergeant",
          text: t("onboarding.voiceType.options.drillSergeant"),
          emoji: "⚡",
          color: "#c0392b",
        },
        {
          id: "motivationalCoach",
          text: t("onboarding.voiceType.options.motivationalCoach"),
          emoji: "🏆",
          color: "#f1c40f",
        },
      ],
    },
    {
      id: "alarmCount",
      question: t("onboarding.alarmCount.question"),
      options: [
        {
          id: "one",
          text: t("onboarding.alarmCount.options.one"),
          emoji: "🎯",
          color: "#e67e22",
        },
        {
          id: "multiple",
          text: t("onboarding.alarmCount.options.multiple"),
          emoji: "⏰",
          color: "#8e44ad",
        },
        {
          id: "randomized",
          text: t("onboarding.alarmCount.options.randomized"),
          emoji: "🎲",
          color: "#27ae60",
        },
      ],
    },
    {
      id: "dailyReminders",
      question: t("onboarding.dailyReminders.question"),
      options: [
        {
          id: "yes",
          text: t("onboarding.dailyReminders.options.yes"),
          emoji: "✨",
          color: "#3498db",
        },
        {
          id: "no",
          text: t("onboarding.dailyReminders.options.no"),
          emoji: "🚫",
          color: "#95a5a6",
        },
      ],
    },
    {
      id: "premiumVoices",
      question: t("onboarding.premiumVoices.question"),
      options: [
        {
          id: "yes",
          text: t("onboarding.premiumVoices.options.yes"),
          emoji: "🌟",
          color: "#f39c12",
        },
        {
          id: "no",
          text: t("onboarding.premiumVoices.options.no"),
          emoji: "👍",
          color: "#2ecc71",
        },
      ],
    },
  ];

  useEffect(() => {
    animateSlide();
  }, [currentStep]);

  const animateSlide = () => {
    slideAnim.setValue(-screenWidth);
    Animated.spring(slideAnim, {
      toValue: 0,
      tension: 100,
      friction: 8,
      useNativeDriver: true,
    }).start();
  };

  const animateSelection = (callback) => {
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.95,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setTimeout(callback, 300);
    });
  };

  const handleOptionSelect = (questionId, optionId) => {
    const newPreferences = {
      ...preferences,
      [questionId]: optionId,
    };
    setPreferences(newPreferences);

    animateSelection(() => {
      if (currentStep < questions.length - 1) {
        setCurrentStep(currentStep + 1);
      } else {
        completeOnboarding(newPreferences);
      }
    });
  };

  const completeOnboarding = async (finalPreferences) => {
    try {
      await AsyncStorage.setItem(ONBOARDING_STORAGE_KEY, "true");
      await AsyncStorage.setItem(
        ONBOARDING_PREFERENCES_KEY,
        JSON.stringify(finalPreferences)
      );
      onComplete(finalPreferences);
    } catch (error) {
      console.error("Error saving onboarding data:", error);
      onComplete(finalPreferences);
    }
  };

  const currentQuestion = questions[currentStep];
  const progress = ((currentStep + 1) / questions.length) * 100;

  return (
    <SafeAreaView style={styles.container}>
      {/* Progress Bar */}
      <View style={styles.progressContainer}>
        <View style={styles.progressBar}>
          <Animated.View
            style={[
              styles.progressFill,
              {
                width: `${progress}%`,
              },
            ]}
          />
        </View>
        <Text style={styles.progressText}>
          {currentStep + 1} {t("onboarding.of")} {questions.length}
        </Text>
      </View>

      {/* Question Content */}
      <Animated.View
        style={[
          styles.questionContainer,
          {
            transform: [
              { translateX: slideAnim },
              { scale: scaleAnim },
            ],
          },
        ]}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContainer}
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <View style={styles.contentWrapper}>
            <Text style={styles.questionTitle}>{currentQuestion.question}</Text>

            <View style={styles.optionsContainer}>
              {currentQuestion.options.map((option) => (
                <TouchableOpacity
                  key={option.id}
                  style={[
                    styles.optionButton,
                    { borderColor: option.color },
                  ]}
                  onPress={() =>
                    handleOptionSelect(currentQuestion.id, option.id)
                  }
                  activeOpacity={0.8}
                >
                  <View style={styles.optionContent}>
                    <Text style={styles.optionEmoji}>{option.emoji}</Text>
                    <Text style={[styles.optionText, { color: option.color }]}>
                      {option.text}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>

            {/* Fun Tip */}
            <View style={styles.tipContainer}>
              <Text style={styles.tipEmoji}>💡</Text>
              <Text style={styles.tipText}>
                {t("onboarding.tips")[currentStep] || t("onboarding.tips.default")}
              </Text>
            </View>
          </View>
        </ScrollView>
      </Animated.View>

      {/* Skip Button */}
      <TouchableOpacity
        style={styles.skipButton}
        onPress={() => completeOnboarding(preferences)}
      >
        <Text style={styles.skipButtonText}>{t("onboarding.skip")}</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

// Helper function to check if onboarding is complete
export const isOnboardingComplete = async () => {
  try {
    const value = await AsyncStorage.getItem(ONBOARDING_STORAGE_KEY);
    return value === "true";
  } catch (error) {
    console.error("Error checking onboarding status:", error);
    return false;
  }
};

// Helper function to get onboarding preferences
export const getOnboardingPreferences = async () => {
  try {
    const value = await AsyncStorage.getItem(ONBOARDING_PREFERENCES_KEY);
    return value ? JSON.parse(value) : null;
  } catch (error) {
    console.error("Error getting onboarding preferences:", error);
    return null;
  }
};

// Helper function to reset onboarding (for testing)
export const resetOnboarding = async () => {
  try {
    await AsyncStorage.removeItem(ONBOARDING_STORAGE_KEY);
    await AsyncStorage.removeItem(ONBOARDING_PREFERENCES_KEY);
  } catch (error) {
    console.error("Error resetting onboarding:", error);
  }
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#ffffff",
  },
  progressContainer: {
    paddingHorizontal: 20,
    paddingTop: isSmallScreen ? 10 : 20,
    paddingBottom: isSmallScreen ? 5 : 10,
  },
  progressBar: {
    height: 4,
    backgroundColor: "#e0e0e0",
    borderRadius: 2,
    marginBottom: 10,
  },
  progressFill: {
    height: "100%",
    backgroundColor: "#000000",
    borderRadius: 2,
  },
  progressText: {
    fontSize: 14,
    color: "#666666",
    textAlign: "center",
    fontWeight: "500",
  },
  questionContainer: {
    flex: 1,
    paddingHorizontal: isSmallScreen ? 16 : 20,
  },
  scrollContainer: {
    flexGrow: 1,
    paddingVertical: isSmallScreen ? 8 : 10,
  },
  contentWrapper: {
    flex: 1,
    justifyContent: 'center',
    minHeight: screenHeight * 0.6,
  },
  questionTitle: {
    fontSize: isSmallScreen ? 20 : 24,
    fontWeight: "700",
    color: "#000000",
    textAlign: "center",
    marginBottom: isSmallScreen ? 16 : 24,
    lineHeight: isSmallScreen ? 26 : 30,
    paddingHorizontal: 10,
  },
  optionsContainer: {
    marginBottom: isSmallScreen ? 12 : 20,
  },
  optionButton: {
    backgroundColor: "#ffffff",
    borderWidth: 2,
    borderRadius: 12,
    marginBottom: isSmallScreen ? 8 : 12,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  optionContent: {
    flexDirection: "row",
    alignItems: "center",
    padding: isSmallScreen ? 12 : 16,
  },
  optionEmoji: {
    fontSize: 28,
    marginRight: 14,
  },
  optionText: {
    fontSize: 16,
    fontWeight: "600",
    flex: 1,
    lineHeight: 20,
  },
  tipContainer: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: "#f8f9fa",
    padding: 12,
    borderRadius: 10,
    marginTop: 16,
  },
  tipEmoji: {
    fontSize: 18,
    marginRight: 10,
    marginTop: 1,
  },
  tipText: {
    fontSize: 13,
    color: "#666666",
    lineHeight: 18,
    flex: 1,
    fontStyle: "italic",
  },
  skipButton: {
    padding: isSmallScreen ? 16 : 20,
    alignItems: "center",
  },
  skipButtonText: {
    fontSize: 16,
    color: "#999999",
    fontWeight: "500",
  },
});
