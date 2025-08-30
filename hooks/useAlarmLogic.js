import { useState, useEffect, useRef } from 'react';
import { Alert, Platform } from 'react-native';
import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system';
import * as Notifications from 'expo-notifications';
import { useTranslation } from 'react-i18next';
import { getOnboardingPreferences } from '../components/OnboardingFlow';
import { generateVoiceFromPreferences } from '../elevenlabs';

/**
 * Custom Hook: useAlarmLogic
 * 
 * Manages all alarm-related state and logic including:
 * - Current time tracking
 * - Alarm time management
 * - Alarm triggering and stopping
 * - Audio playback
 * - Notification scheduling
 * 
 * @returns {Object} Alarm state and control functions
 */
const useAlarmLogic = () => {
  const { t } = useTranslation();
  
  // Time and alarm state
  const [currentTime, setCurrentTime] = useState(new Date());
  const [alarmTime, setAlarmTime] = useState(new Date());
  const [isAlarmSet, setIsAlarmSet] = useState(false);
  const [isAlarmPlaying, setIsAlarmPlaying] = useState(false);
  const [currentAlarmSound, setCurrentAlarmSound] = useState(null);
  const [sound, setSound] = useState(null);
  const [storedAlarmSound, setStoredAlarmSound] = useState(null);
  
  // Refs for interval management
  const intervalRef = useRef(null);
  const timeUpdateRef = useRef(null);

  /**
   * Formats time to display format (12-hour with AM/PM)
   * @param {Date} date - Date object to format
   * @returns {string} Formatted time string
   */
  const formatTime = (date) => {
    return date.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  /**
   * Updates current time every second
   */
  useEffect(() => {
    timeUpdateRef.current = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => {
      if (timeUpdateRef.current) {
        clearInterval(timeUpdateRef.current);
      }
    };
  }, []);

  /**
   * Monitors for alarm trigger conditions
   * Checks every second if current time matches alarm time
   */
  useEffect(() => {
    if (isAlarmSet && !isAlarmPlaying) {
      intervalRef.current = setInterval(() => {
        const now = new Date();
        const alarm = new Date(alarmTime);

        // Check if current time matches alarm time (hour and minute)
        if (
          now.getHours() === alarm.getHours() &&
          now.getMinutes() === alarm.getMinutes()
        ) {
          triggerAlarm(storedAlarmSound);
        }
      }, 1000);
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isAlarmSet, alarmTime, isAlarmPlaying, storedAlarmSound]);

  /**
   * Triggers the alarm with audio and character voice
   * @param {Object} selectedSound - The sound object to play
   */
  const triggerAlarm = async (selectedSound) => {
    try {
      console.log("Triggering alarm with sound:", selectedSound);
      
      // Ensure we have a valid sound object
      if (!selectedSound) {
        console.warn("triggerAlarm called with undefined sound, creating fallback");
        selectedSound = {
          id: "fallback",
          name: t("defaultAlarmSounds.trakiawi.name"),
          text: t("defaultAlarmSounds.trakiawi.text"),
          path: require("../assets/audio/trakiawi.m4a"),
          isCustom: false
        };
      }
      
      setCurrentAlarmSound(selectedSound);
      setIsAlarmPlaying(true);

      // Play audio if available
      if (selectedSound?.path) {
        try {
          console.log("Attempting to play audio:", selectedSound.name, selectedSound.path);
          console.log("Audio path type:", typeof selectedSound.path);
          console.log("Audio path value:", selectedSound.path);

          // Ensure audio mode is set properly before playing
          await Audio.setAudioModeAsync({
            allowsRecordingIOS: false,
            playsInSilentModeIOS: true,
            staysActiveInBackground: true,
            shouldDuckAndroid: false,
            playThroughEarpieceAndroid: false,
          });
          console.log("Audio mode set successfully for alarm playback");

          // Handle different path types (require vs uri)
          let audioSource = selectedSound.path;
          if (
            typeof selectedSound.path === "object" &&
            selectedSound.path.uri
          ) {
            // For custom files, check if file exists
            try {
              const fileInfo = await FileSystem.getInfoAsync(selectedSound.path.uri);
              console.log("File info:", fileInfo);
              if (!fileInfo.exists) {
                throw new Error(`Audio file not found at: ${selectedSound.path.uri}`);
              }
              console.log("Custom audio file verified, size:", fileInfo.size, "bytes");
              audioSource = selectedSound.path; // Keep the { uri: path } format
            } catch (fileError) {
              console.error("File check error:", fileError);
              throw new Error(`Audio file not accessible: ${fileError.message}`);
            }
          }

          console.log("Creating audio with source:", audioSource);
          console.log("Audio source type:", typeof audioSource);
          console.log("Is custom recording:", selectedSound.isCustom);
          
          const { sound: newSound } = await Audio.Sound.createAsync(
            audioSource,
            {
              shouldPlay: false,
              isLooping: selectedSound.isCustom ? false : true, // Don't loop custom recordings
              volume: 1.0,
            }
          );
          console.log("Audio sound object created successfully for:", selectedSound.isCustom ? "custom recording" : "built-in sound");

          // Get initial status before playing
          const initialStatus = await newSound.getStatusAsync();
          console.log("Initial audio status:", initialStatus);

          await newSound.playAsync();
          console.log("Audio play command sent successfully");
          setSound(newSound);
          
          // Wait a moment and check if sound is actually playing
          setTimeout(async () => {
            try {
              const playingStatus = await newSound.getStatusAsync();
              console.log("Audio playback status after play:", playingStatus);
              if (!playingStatus.isPlaying) {
                console.error("Audio is not playing despite play command");
              } else {
                console.log("Successfully playing wake-up audio:", selectedSound.name);
              }
            } catch (statusError) {
              console.error("Error checking audio status:", statusError);
            }
          }, 1000);
        } catch (audioError) {
          console.error("Error playing audio:", audioError);
          console.error("Failed sound details:", {
            name: selectedSound.name,
            isCustom: selectedSound.isCustom,
            path: selectedSound.path,
            pathType: typeof selectedSound.path
          });
          
          // Show more specific error message for custom recordings
          if (selectedSound.isCustom) {
            Alert.alert(
              t("error"), 
              `Failed to play custom recording "${selectedSound.name}". The audio file may be corrupted or missing. Please try re-recording.`
            );
          } else {
            Alert.alert(t("wakeUp"), selectedSound.text || t("alarmRinging"));
          }
        }
      } else {
        Alert.alert(t("wakeUp"), selectedSound.text || t("alarmRinging"));
      }

      // Play character voice based on user preferences
      try {
        const preferences = await getOnboardingPreferences();
        if (
          preferences &&
          preferences.voiceType &&
          preferences.voiceType !== "own"
        ) {
          // Add a slight delay to let the alarm sound start first
          setTimeout(() => {
            generateVoiceFromPreferences(preferences);
          }, 2000);
        }
      } catch (voiceError) {
        console.error("Error playing character voice:", voiceError);
      }

      // Auto-stop alarm after 1 minute if not manually stopped
      setTimeout(() => {
        stopAlarm();
      }, 60000);
    } catch (error) {
      console.error("Error triggering alarm:", error);
      Alert.alert(t("alarmTriggered"), t("alarmRinging"));
    }
  };

  /**
   * Stops the currently playing alarm
   */
  const stopAlarm = async () => {
    try {
      if (sound) {
        await sound.stopAsync();
        await sound.unloadAsync();
        setSound(null);
      }
      setIsAlarmPlaying(false);
      setCurrentAlarmSound(null);
      setIsAlarmSet(false);

      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    } catch (error) {
      console.error("Error stopping alarm:", error);
      setIsAlarmPlaying(false);
      setCurrentAlarmSound(null);
      setSound(null);
    }
  };

  /**
   * Sets a new alarm with notification scheduling
   * @param {Object} selectedSound - The sound object for the alarm
   */
  const setAlarm = async (selectedSound) => {
    console.log("setAlarm called - alarmTime:", alarmTime);
    console.log("setAlarm called - selectedSound:", selectedSound);
    setIsAlarmSet(true);
    setStoredAlarmSound(selectedSound);

    try {
      // Cancel any existing notifications
      await Notifications.cancelAllScheduledNotificationsAsync();

      let triggerDate = new Date(alarmTime);
      const now = new Date();

      // If alarm time is for today but has passed, set for tomorrow
      if (triggerDate <= now) {
        triggerDate.setDate(triggerDate.getDate() + 1);
      }

      // Create a critical alarm notification that bypasses Do Not Disturb
      const notificationConfig = {
        content: {
          title: t("wakeUp"),
          body: selectedSound?.text || t("alarmRinging"),
          sound: true,
          priority: Notifications.AndroidNotificationPriority.MAX,
          data: {
            alarmSound: selectedSound,
            isAlarm: true,
          },
        },
        trigger: { 
          type: "date", 
          date: triggerDate,
          channelId: 'alarm-channel' // Use dedicated alarm channel
        },
      };

      // For iOS, add critical alert capability
      if (Platform.OS === 'ios') {
        notificationConfig.content.critical = true;
        notificationConfig.content.sound = 'default'; // Use string instead of object
        notificationConfig.content.interruptionLevel = 'critical'; // iOS 15+ critical interruption level
      }

      // Schedule the main alarm notification
      await Notifications.scheduleNotificationAsync(notificationConfig);

      // Schedule backup notifications every 15 seconds for 2 minutes
      for (let i = 1; i <= 8; i++) {
        const repeatTime = new Date(triggerDate.getTime() + (i * 15000)); // Every 15 seconds
        const backupConfig = {
          ...notificationConfig,
          content: {
            ...notificationConfig.content,
            title: t("wakeUp") + " ⏰",
            body: t("snoozeMessage", { count: i }) + " " + (selectedSound?.text || t("alarmRinging")),
            data: {
              ...notificationConfig.content.data,
              repeat: i,
            },
          },
          trigger: { 
            type: "date", 
            date: repeatTime,
            channelId: 'alarm-channel'
          },
        };
        
        await Notifications.scheduleNotificationAsync(backupConfig);
      }

      console.log("Notification scheduled for:", triggerDate);
    } catch (notificationError) {
      console.error("Failed to schedule notification:", notificationError);
    }

    Alert.alert(
      t("alarmSet"),
      t("alarmSetMessage", {
        time: formatTime(alarmTime),
        sound: selectedSound?.name || t("selectSound"),
      })
    );
  };

  /**
   * Cancels the current alarm
   */
  const cancelAlarm = async () => {
    setIsAlarmSet(false);
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }

    // Cancel scheduled notifications
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
      console.log("Scheduled notifications cancelled");
    } catch (error) {
      console.error("Error cancelling notifications:", error);
    }

    Alert.alert(t("alarmCancelled"), t("alarmCancelledMessage"));
  };

  /**
   * Handles time picker changes
   * @param {Event} event - The time picker event
   * @param {Date} selectedTime - The selected time
   */
  const onTimeChange = (event, selectedTime) => {
    console.log("onTimeChange called with:", event, selectedTime);
    
    if (selectedTime) {
      console.log("Setting alarm time to:", selectedTime);
      setAlarmTime(selectedTime);
    }
  };

  return {
    // State
    currentTime,
    alarmTime,
    isAlarmSet,
    isAlarmPlaying,
    currentAlarmSound,
    sound,
    
    // Actions
    setAlarmTime,
    triggerAlarm,
    stopAlarm,
    setAlarm,
    cancelAlarm,
    onTimeChange,
    formatTime,
  };
};

export default useAlarmLogic;
