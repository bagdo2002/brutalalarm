import React, { useState, useEffect } from "react";
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  StatusBar,
  Platform,
  Alert,
  AppState,
} from "react-native";
import { Audio } from "expo-av";
import * as Notifications from "expo-notifications";
import { useTranslation } from "react-i18next";
import "./i18n";

// Component imports
import LanguageSelector from "./components/LanguageSelector";
import OnboardingFlow, {
  isOnboardingComplete,
  getOnboardingPreferences,
  resetOnboarding,
} from "./components/OnboardingFlow";
import SplashScreenComponent from "./components/SplashScreen";
import FeaturesSplashScreen from "./components/FeaturesSplashScreen";
import { TimeDisplay } from "./components/TimeDisplay";
import { AlarmStatus } from "./components/AlarmStatus";
import SoundSelector from "./components/SoundSelector";
import RecordingModal from "./components/RecordingModal";
import CustomVoiceModal from "./components/CustomVoiceModal";
import TimePickerModal from "./components/TimePickerModal";
import * as SplashScreen from "expo-splash-screen";

SplashScreen.preventAutoHideAsync?.().catch?.(() => {}) || Promise.resolve();

// Hook imports
import useAlarmLogic from "./hooks/useAlarmLogic";
import useAudioManager from "./hooks/useAudioManager";

// Utility imports
import {
  generateCharacterVoice,
  generateVoiceFromPreferences,
  generateAndSaveVoice,
} from "./elevenlabs";

// Configure notifications for maximum alarm reliability
// Note: Push notifications are limited in Expo Go. Use development build for full functionality.
Notifications.setNotificationHandler({
  handleNotification: async (notification) => {
    const isAlarm = notification.request.content.data?.isAlarm;

    return {
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
      // For alarm notifications, make them more persistent
      priority: isAlarm
        ? Notifications.AndroidNotificationPriority.MAX
        : Notifications.AndroidNotificationPriority.DEFAULT,
    };
  },
});

// Global variable to store the current alarm sound for background playback
let globalAlarmSound = null;

const getDefaultAlarmSounds = (t) => [
  {
    id: "maleadga",
    name: t("defaultAlarmSounds.maleadga.name"),
    path: require("./assets/audio/maleadga.m4a"),
    isCustom: false,
    text: t("defaultAlarmSounds.maleadga.text"),
  },
  {
    id: "trakiawi",
    name: t("defaultAlarmSounds.trakiawi.name"),
    path: require("./assets/audio/trakiawi.m4a"),
    isCustom: false,
    text: t("defaultAlarmSounds.trakiawi.text"),
  },
  {
    id: "brutal1",
    name: t("defaultAlarmSounds.brutal1.name"),
    path: null,
    isCustom: false,
    text: t("defaultAlarmSounds.brutal1.text"),
  },
];

/**
 * Main App Component
 *
 * The root component that manages the overall app state and coordinates between
 * different sections of the alarm app. Uses custom hooks for business logic
 * and renders modular components for different features.
 *
 * Features:
 * - Splash screen and onboarding flow
 * - Time display and alarm status
 * - Sound selection and custom recording
 * - Multi-language support
 */

export default function App() {
  const { t, i18n } = useTranslation();

  // Custom hooks for business logic
  const alarmLogic = useAlarmLogic();
  const audioManager = useAudioManager();

  // UI state management
  const [selectedSoundId, setSelectedSoundId] = useState("trakiawi");
  const [availableSounds, setAvailableSounds] = useState([]);
  const [showSoundSelector, setShowSoundSelector] = useState(false);
  const [showRecordingModal, setShowRecordingModal] = useState(false);
  const [showNamingModal, setShowNamingModal] = useState(false);
  const [showCustomVoiceModal, setShowCustomVoiceModal] = useState(false);
  const [recordingName, setRecordingName] = useState("");
  const [isGeneratingVoice, setIsGeneratingVoice] = useState(false);
  const [isSavingNavySealVoice, setIsSavingNavySealVoice] = useState(false);
  const [isPreviewingNavySealVoice, setIsPreviewingNavySealVoice] =
    useState(false);
  const [previewingSoundId, setPreviewingSoundId] = useState(null);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [showLanguageSelector, setShowLanguageSelector] = useState(false);
  const [navySealText, setNavySealText] = useState("");
  const [showNavySealModal, setShowNavySealModal] = useState(false);
  const [selectedNavySealVoice, setSelectedNavySealVoice] =
    useState("navySeal");

  // App lifecycle state
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showFeaturesSplash, setShowFeaturesSplash] = useState(false);
  const [onboardingPreferences, setOnboardingPreferences] = useState(null);
  const [isAppReady, setIsAppReady] = useState(false);
  const [showSplashScreen, setShowSplashScreen] = useState(true);
  const [appState, setAppState] = useState(AppState.currentState);

  SplashScreen.hideAsync();

  /**
   * Handle app state changes for background alarm functionality
   */

  useEffect(() => {
    const handleAppStateChange = (nextAppState) => {
      console.log("App state changed from", appState, "to", nextAppState);

      if (appState.match(/inactive|background/) && nextAppState === "active") {
        console.log("App has come to the foreground");
        // Re-setup audio when app comes back to foreground
        audioManager.setupAudio();
      } else if (nextAppState.match(/inactive|background/)) {
        console.log("App has gone to the background");
        // Ensure background audio is configured when app goes to background
        setupBackgroundAudio();
      }

      setAppState(nextAppState);
    };

    const subscription = AppState.addEventListener(
      "change",
      handleAppStateChange
    );

    return () => {
      subscription?.remove();
    };
  }, [appState]);

  /**
   * Setup background audio configuration
   */
  const setupBackgroundAudio = async () => {
    try {
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
        staysActiveInBackground: true,
        shouldDuckAndroid: false,
        playThroughEarpieceAndroid: false,
      });
      console.log("Background audio configured");
    } catch (error) {
      console.error("Failed to setup background audio:", error);
    }
  };

  /**
   * Get the currently selected sound object
   */
  const selectedSound = availableSounds.find((s) => s.id === selectedSoundId);

  /**
   * Handles onboarding completion and applies user preferences
   */
    const handleOnboardingComplete = (preferences) => {
    setOnboardingPreferences(preferences);
    setShowOnboarding(false);
    console.log("Onboarding completed with preferences:", preferences);
    applyOnboardingPreferences(preferences);
  };

  /**
   * Applies user preferences from onboarding to app settings
   */
  const applyOnboardingPreferences = (preferences) => {
  // Apply wake-up style preferences
  if (preferences.wakeUpStyle === "loud") {
    setSelectedSoundId("maleadga");
    console.log("User prefers loud wake-ups - set to aggressive sound");
  } else if (preferences.wakeUpStyle === "calm") {
    setSelectedSoundId("trakiawi");
    console.log("User prefers calm wake-ups - set to gentler sound");
  } else if (preferences.wakeUpStyle === "motivational") {
    setSelectedSoundId("brutal1");
    console.log("User prefers motivational style");
  } else if (preferences.wakeUpStyle === "funny") {
    setSelectedSoundId("maleadga");
    console.log("User prefers funny/insulting wake-ups");
  }

  // Apply daily reminders preferences
  if (preferences.dailyReminders === "yes") {
    console.log("User wants daily motivational reminders");
    scheduleMotivationalReminders();
  }
};

  /**
   * Schedules daily motivational reminders at 2PM
   */
  const scheduleMotivationalReminders = async () => {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();

    const motivationalMessages = [
      "Time to crush your goals! 💪",
      "No excuses today - make it happen! 🔥",
      "Your future self will thank you! ⭐",
      "Push through - you've got this! 🚀",
      "Excellence is a habit, not an act! 🏆",
    ];

    const now = new Date();
    const reminderTime = new Date();
    reminderTime.setHours(14, 0, 0, 0); // 2:00 PM

    if (reminderTime <= now) {
      reminderTime.setDate(reminderTime.getDate() + 1);
    }

    await Notifications.scheduleNotificationAsync({
      content: {
        title: "💪 Daily Motivation",
        body: motivationalMessages[
          Math.floor(Math.random() * motivationalMessages.length)
        ],
        sound: true,
      },
      trigger: {
        type: "date",
        date: reminderTime,
        repeats: true,
      },
    });

    console.log("Daily motivational reminders scheduled for 2PM");
  } catch (error) {
    console.error("Error scheduling motivational reminders:", error);
  }
};

  /**
   * Handlers for recording functionality
   */
const handleRecordingComplete = async () => {
  const uri = await audioManager.stopRecording();
  if (uri) {
    setShowRecordingModal(false);
    setShowNamingModal(true);
  }
};

  const handleSaveRecording = async () => {
  const newSound = await audioManager.saveRecordingWithName(
    recordingName,
    availableSounds
  );
  if (newSound) {
    const updatedSounds = [...availableSounds, newSound];
    setAvailableSounds(updatedSounds);
    setSelectedSoundId(newSound.id);
    setShowNamingModal(false);
    setRecordingName("");
  }
};

const handleDeleteCustomSound = async (soundId) => {
  const updatedSounds = await audioManager.deleteCustomSound(
    soundId,
    availableSounds
  );
  setAvailableSounds(updatedSounds);
  if (selectedSoundId === soundId) {
    setSelectedSoundId("trakiawi");
  }
};

const handlePreviewSound = async (soundObject) => {
  try {
    // Set the sound as currently previewing
    setPreviewingSoundId(soundObject.id);

    await audioManager.previewCustomSound(soundObject);

    // Auto-clear the previewing state after 10 seconds (matching the auto-stop in useAudioManager)
    setTimeout(() => {
      setPreviewingSoundId(null);
    }, 1000);
  } catch (error) {
    // Clear previewing state on error
    setPreviewingSoundId(null);
    console.error("Error previewing sound:", error);
  }
};

/**
 * Handlers for custom voice functionality
 */
const handleGenerateCustomVoice = async (text, voiceId, name) => {
  try {
    setIsGeneratingVoice(true);

    const newVoiceSound = await generateAndSaveVoice(text, voiceId, name);

    if (newVoiceSound) {
      const savedSound = await audioManager.saveTTSAsCustomVoice(
        newVoiceSound,
        availableSounds
      );
      if (savedSound) {
        const updatedSounds = [...availableSounds, savedSound];
        setAvailableSounds(updatedSounds);
        setSelectedSoundId(savedSound.id);
        setShowCustomVoiceModal(false);
      }
    }
  } catch (error) {
    console.error("Failed to generate custom voice:", error);
    Alert.alert(t("error"), error.message || t("failedToGenerateVoice"));
  } finally {
    setIsGeneratingVoice(false);
  }
};

  /**
   * Handler for saving Navy SEAL custom voice
   */
  const handleSaveNavySealVoice = async () => {
    if (!navySealText.trim()) return;
    
    try {
      setIsSavingNavySealVoice(true);
      
      // Generate a name based on the voice character and timestamp
      const characterName = selectedNavySealVoice === 'navySeal' ? 'Navy SEAL' :
                           selectedNavySealVoice === 'drillSergeant' ? 'Drill Sergeant' :
                           selectedNavySealVoice === 'motivationalCoach' ? 'Coach' :
                           selectedNavySealVoice === 'energetic' ? 'Energetic' :
                           selectedNavySealVoice === 'yogaInstructor' ? 'Yoga' :
                           selectedNavySealVoice === 'gentle' ? 'Gentle' : 'Custom';
      
      const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const voiceName = `${characterName} - ${timestamp}`;
      
      const newVoiceSound = await generateAndSaveVoice(navySealText.trim(), selectedNavySealVoice, voiceName);
      
      if (newVoiceSound) {
        const savedSound = await audioManager.saveTTSAsCustomVoice(newVoiceSound, availableSounds);
        if (savedSound) {
          const updatedSounds = [...availableSounds, savedSound];
          setAvailableSounds(updatedSounds);
          setSelectedSoundId(savedSound.id);
          handleCloseNavySealModal();
        }
      }
    } catch (error) {
      console.error("Failed to save Navy SEAL voice:", error);
      Alert.alert(t("error"), error.message || t("failedToGenerateVoice"));
    } finally {
      setIsSavingNavySealVoice(false);
    }
  };

  /**
   * Handler for previewing Navy SEAL custom voice
   */
  const handlePreviewNavySealVoice = async () => {
  if (!navySealText.trim()) return;

  try {
    setIsPreviewingNavySealVoice(true);
    await generateCharacterVoice(selectedNavySealVoice, navySealText.trim());
  } catch (error) {
    console.error("Failed to preview Navy SEAL voice:", error);
    Alert.alert(t("error"), error.message || t("failedToGenerateVoice"));
  } finally {
    setIsPreviewingNavySealVoice(false);
  }
};

  /**
   * Handlers for alarm functionality
   */
  const handleSetAlarm = () => {
  if (!selectedSound) {
    console.warn("No sound selected, using fallback");
    const fallbackSound = {
      id: "fallback",
      name: t("defaultAlarmSounds.trakiawi.name"),
      text: t("defaultAlarmSounds.trakiawi.text"),
      path: require("./assets/audio/trakiawi.m4a"),
      isCustom: false,
    };
    alarmLogic.setAlarm(fallbackSound);
  } else {
    alarmLogic.setAlarm(selectedSound);
  }
  setShowTimePicker(false);
};

  const handleTriggerAlarm = () => {
  if (!selectedSound) {
    console.warn("No sound selected, using fallback");
    const fallbackSound = {
      id: "fallback",
      name: t("defaultAlarmSounds.trakiawi.name"),
      text: t("defaultAlarmSounds.trakiawi.text"),
      path: require("./assets/audio/trakiawi.m4a"),
      isCustom: false,
    };
    alarmLogic.triggerAlarm(fallbackSound);
  } else {
    alarmLogic.triggerAlarm(selectedSound);
  }
};

  /**
   * Test alarm function - sets an alarm for 30 seconds from now
   */
  const handleTestAlarm = () => {
  const testTime = new Date();
  testTime.setSeconds(testTime.getSeconds() + 30); // 30 seconds from now
  alarmLogic.setAlarmTime(testTime);

  setTimeout(() => {
    handleSetAlarm();
    Alert.alert(
      "Test Alarm Set! 🚨",
      "Test alarm will ring in 30 seconds. Close the app and lock your phone to test background functionality!",
      [{ text: "OK" }]
    );
  }, 100);
};

  const handleTimePickerChange = (event, selectedTime) => {
  if (Platform.OS === "android") {
    setShowTimePicker(false);
  }
  alarmLogic.onTimeChange(event, selectedTime);
};

  /**
   * Splash screen handlers
   */
  const handleSplashFinish = () => {
  setShowSplashScreen(false);
  setShowFeaturesSplash(true);
};

  const handleFeaturesSplashNext = () => {
  setShowFeaturesSplash(false);
  setShowOnboarding(true);
};

  /**
   * Set up notification listeners for background alarm handling
   */
  useEffect(() => {
  // Handle notification responses (when user taps notification)
  const notificationListener = Notifications.addNotificationReceivedListener(
    async (notification) => {
      console.log("Notification received:", notification);

      // If this is an alarm notification, trigger the alarm
      if (notification.request.content.data?.isAlarm) {
        console.log("Alarm notification received - triggering alarm");

        // Ensure background audio is configured
        await audioManager.setupBackgroundAlarmAudio();

        // Get the alarm sound from notification data or use selected sound as fallback
        const alarmSoundData =
          notification.request.content.data?.alarmSound || selectedSound;

        // Play the alarm sound even if app is in background
        if (alarmSoundData) {
          await playAlarmInBackground(alarmSoundData);
        }
      }
    }
  );

  const responseListener =
    Notifications.addNotificationResponseReceivedListener((response) => {
      console.log("Notification response received:", response);
    });

  return () => {
    Notifications.removeNotificationSubscription(notificationListener);
    Notifications.removeNotificationSubscription(responseListener);
  };
}, [selectedSound, t]);

  /**
   * Play alarm sound in background when notification is received
   */
  const playAlarmInBackground = async (soundObject) => {
  try {
    console.log("Playing alarm in background:", soundObject.name);

    // Stop any existing alarm sound
    if (globalAlarmSound) {
      try {
        await globalAlarmSound.stopAsync();
        await globalAlarmSound.unloadAsync();
      } catch (e) {
        console.log("Error stopping previous alarm:", e);
      }
      globalAlarmSound = null;
    }

    // Configure audio for background playback using our audio manager
    await audioManager.setupBackgroundAlarmAudio();

    // Create and play the alarm sound
    const { sound: newSound } = await Audio.Sound.createAsync(
      soundObject.path,
      {
        shouldPlay: true,
        isLooping: !soundObject.isCustom, // Loop built-in sounds, not custom recordings
        volume: 1.0,
      }
    );

    globalAlarmSound = newSound;
    console.log("Background alarm sound started");

    // Auto-stop after 1 minute
    setTimeout(async () => {
      try {
        if (globalAlarmSound) {
          await globalAlarmSound.stopAsync();
          await globalAlarmSound.unloadAsync();
          globalAlarmSound = null;
          console.log("Background alarm auto-stopped after 1 minute");
        }
      } catch (e) {
        console.error("Error auto-stopping background alarm:", e);
      }
    }, 60000);
  } catch (error) {
    console.error("Error playing alarm in background:", error);
  }
};

  /**
   * Request notification permissions
   */
  const requestNotificationPermissions = async () => {
  try {
    const { status: existingStatus } =
      await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== "granted") {
      Alert.alert(
        t("permissionRequired"),
        "Notification permissions are required for alarms to work when the phone is locked."
      );
      return false;
    }

    console.log("Notification permissions granted");
    return true;
  } catch (error) {
    console.error("Error requesting notification permissions:", error);
    return false;
  }
};

  /**
   * Set up dedicated alarm notification channel for Android
   */
  const setupAlarmNotificationChannel = async () => {
  try {
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("alarm-channel", {
        name: "Alarm Notifications",
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: "#FF231F7C",
        sound: "default",
        enableLights: true,
        enableVibrate: true,
        showBadge: true,
        lockscreenVisibility:
          Notifications.AndroidNotificationVisibility.PUBLIC,
        bypassDnd: true, // Bypass Do Not Disturb
      });
      console.log("Alarm notification channel created");
    }
  } catch (error) {
    console.error("Error setting up alarm notification channel:", error);
  }
};

  /**
   * App initialization effect
   * Sets up audio, checks onboarding status, and loads custom sounds
   */
  useEffect(() => {
  const initializeApp = async () => {
    try {
      // Keep the native splash screen visible while loading
      await SplashScreen.preventAutoHideAsync();

      // Setup audio using our hook
      await audioManager.setupAudio();
      await audioManager.requestAudioPermissions();

      // Request notification permissions for background alarms
      await requestNotificationPermissions();

      // Set up alarm notification channel for Android
      await setupAlarmNotificationChannel();

      // Features splash will be shown first after main splash
      console.log(
        "App initialization complete - will show features splash after main splash"
      );

      // Load existing preferences if available for reference
      const preferences = await getOnboardingPreferences();
      if (preferences) {
        setOnboardingPreferences(preferences);
        console.log("Loaded existing onboarding preferences:", preferences);
      }

      // Load custom sounds using our hook
      let customSounds = [];
      try {
        customSounds = await audioManager.loadCustomSoundsFromStorage();
      } catch (e) {
        console.log("Error loading custom sounds:", e);
      }

      const defaultSounds = getDefaultAlarmSounds(t);
      setAvailableSounds([...defaultSounds, ...customSounds]);

      // App is ready - hide native splash screen and show custom one
      setIsAppReady(true);
      await SplashScreen.hideAsync();
    } catch (error) {
      console.error("Error during app initialization:", error);
      setIsAppReady(true);
      setShowSplashScreen(false);
      await SplashScreen.hideAsync();
    }
  };

  initializeApp();
}, []);

  /**
   * Update default sounds when language changes
   */
  useEffect(() => {
  const updateDefaultSounds = async () => {
    const customSounds = await audioManager.loadCustomSoundsFromStorage();
    const defaultSounds = getDefaultAlarmSounds(t);
    setAvailableSounds([...defaultSounds, ...customSounds]);
  };

  updateDefaultSounds();
}, [i18n.language, t]);

  /**
   * App rendering logic
   */
  
  // Show splash screen first
  if (!isAppReady || showSplashScreen) {
    return <SplashScreenComponent onAnimationFinish={handleSplashFinish} />;
  }

  // Show features splash screen
  if (showFeaturesSplash) {
    return <FeaturesSplashScreen onNext={handleFeaturesSplashNext} />;
  }

  // Show onboarding if not completed
  if (showOnboarding) {
    return <OnboardingFlow onComplete={handleOnboardingComplete} />;
  }

  return (
    <SafeAreaView style={styles.container}>
    <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
    <ScrollView
      style={styles.scrollContainer}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={true}
      bounces={true}
    >
      <View style={styles.mainContent}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.titleContainer}>
            <TouchableOpacity
              onLongPress={async () => {
                await resetOnboarding();
                setShowOnboarding(true);
                setOnboardingPreferences(null);
                console.log("Onboarding reset - showing onboarding flow");
              }}
            >
              <Text style={styles.title}>{t("appTitle")}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.languageButton}
              onPress={() => setShowLanguageSelector(true)}
            >
              <Text style={styles.languageButtonText}>🌐</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Current Time Display */}
        <TouchableOpacity onLongPress={handleTestAlarm}>
          <TimeDisplay currentTime={alarmLogic.currentTime} />
        </TouchableOpacity>

        {/* Alarm Status */}
        <AlarmStatus
          isAlarmSet={alarmLogic.isAlarmSet}
          isAlarmPlaying={alarmLogic.isAlarmPlaying}
          alarmTime={alarmLogic.alarmTime}
          currentAlarmSound={alarmLogic.currentAlarmSound}
          selectedSound={selectedSound}
          onStopAlarm={alarmLogic.stopAlarm}
        />

        {/* Controls */}
        {!alarmLogic.isAlarmPlaying && (
          <View style={styles.controlsContainer}>
            {/* Sound Selection */}
            <SoundSelector
              visible={showSoundSelector}
              selectedSound={selectedSound}
              availableSounds={availableSounds}
              selectedSoundId={selectedSoundId}
              onClose={() => setShowSoundSelector(false)}
              onSelectSound={setSelectedSoundId}
              onDeleteCustomSound={handleDeleteCustomSound}
              onOpenModal={() => setShowSoundSelector(true)}
              onPreviewSound={handlePreviewSound}
              previewingSoundId={previewingSoundId}
            />

            {/* Recording Controls */}
            <RecordingModal
              showRecordingModal={showRecordingModal}
              showNamingModal={showNamingModal}
              isRecording={audioManager.isRecording}
              recordingName={recordingName}
              onOpenRecordingModal={() => setShowRecordingModal(true)}
              onCloseRecordingModal={() => setShowRecordingModal(false)}
              onStartRecording={audioManager.startRecording}
              onStopRecording={handleRecordingComplete}
              onCancelRecording={async () => {
                await audioManager.cancelRecording();
                setShowRecordingModal(false);
              }}
              onRecordingNameChange={setRecordingName}
              onSaveRecording={handleSaveRecording}
              onCancelNaming={() => {
                setShowNamingModal(false);
                setRecordingName("");
              }}
              onOpenCustomVoiceModal={() => setShowCustomVoiceModal(true)}
            />

            {/* Custom Voice Modal */}
            <CustomVoiceModal
              visible={showCustomVoiceModal}
              onClose={() => setShowCustomVoiceModal(false)}
              onGenerateVoice={handleGenerateCustomVoice}
              isGenerating={isGeneratingVoice}
            />

            {/* Time Setting */}
            <TimePickerModal
              visible={showTimePicker}
              alarmTime={alarmLogic.alarmTime}
              isAlarmSet={alarmLogic.isAlarmSet}
              isAlarmPlaying={alarmLogic.isAlarmPlaying}
              onOpenPicker={() => setShowTimePicker(true)}
              onTimeChange={handleTimePickerChange}
              onSetAlarm={handleSetAlarm}
              onCancelAlarm={alarmLogic.cancelAlarm}
              onClosePicker={() => setShowTimePicker(false)}
            />


          </View>
        )}
      </View>
    </ScrollView>

    {/* Language Selector Modal */}
    <LanguageSelector
      visible={showLanguageSelector}
      onClose={() => setShowLanguageSelector(false)}
    />
  </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#ffffff",
  },
  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  mainContent: {
    padding: 15,
    minHeight: "100%",
    justifyContent: "space-between",
  },
  header: {
    alignItems: "center",
    marginTop: 10,
    marginBottom: 15,
  },
  titleContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
  },
  title: {
    fontSize: 32,
    fontWeight: "900",
    color: "#000000",
    textAlign: "center",
    letterSpacing: -1,
  },
  languageButton: {
    position: "absolute",
    right: 0,
    padding: 8,
    borderRadius: 20,
    backgroundColor: "#f0f0f0",
  },
  languageButtonText: {
    fontSize: 20,
  },
  controlsContainer: {
    width: "100%",
  },
});
