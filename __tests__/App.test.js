import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import App from '../App';

// Mock all the imports
jest.mock('../components/OnboardingFlow', () => {
  const React = require('react');
  return {
    __esModule: true,
    default: ({ onComplete }) => {
      return React.createElement('View', { testID: 'onboarding' }, [
        React.createElement('Text', { key: 'title' }, 'Onboarding'),
        React.createElement(
          'TouchableOpacity',
          {
            key: 'complete',
            testID: 'complete-onboarding',
            onPress: () => onComplete({ voiceType: 'navySeal', wakeUpStyle: 'loud' })
          },
          React.createElement('Text', {}, 'Complete')
        )
      ]);
    },
    isOnboardingComplete: jest.fn(() => Promise.resolve(false)),
    getOnboardingPreferences: jest.fn(() => Promise.resolve(null)),
    resetOnboarding: jest.fn(() => Promise.resolve()),
  };
});

jest.mock('../components/SplashScreen', () => {
  const React = require('react');
  return ({ onAnimationFinish }) => {
    React.useEffect(() => {
      setTimeout(onAnimationFinish, 100);
    }, [onAnimationFinish]);
    
    return React.createElement('View', { testID: 'splash-screen' }, 
      React.createElement('Text', {}, 'Splash Screen')
    );
  };
});

jest.mock('../components/FeaturesSplashScreen', () => {
  const React = require('react');
  return ({ onNext }) => {
    return React.createElement('View', { testID: 'features-splash' }, [
      React.createElement('Text', { key: 'title' }, 'Features'),
      React.createElement(
        'TouchableOpacity',
        {
          key: 'next',
          testID: 'features-next',
          onPress: onNext
        },
        React.createElement('Text', {}, 'Next')
      )
    ]);
  };
});

jest.mock('../components/TimeDisplay', () => {
  const React = require('react');
  return ({ currentTime }) => {
    return React.createElement('View', { testID: 'time-display' },
      React.createElement('Text', {}, currentTime.toLocaleTimeString())
    );
  };
});

jest.mock('../components/AlarmStatus', () => {
  const React = require('react');
  return ({ isAlarmSet, isAlarmPlaying, onStopAlarm }) => {
    return React.createElement('View', { testID: 'alarm-status' }, [
      React.createElement('Text', { key: 'status' }, 
        isAlarmPlaying ? 'Alarm Playing' : isAlarmSet ? 'Alarm Set' : 'No Alarm'
      ),
      isAlarmPlaying && React.createElement(
        'TouchableOpacity',
        {
          key: 'stop',
          testID: 'stop-alarm',
          onPress: onStopAlarm
        },
        React.createElement('Text', {}, 'Stop')
      )
    ]);
  };
});

jest.mock('../components/SoundSelector', () => {
  const React = require('react');
  return ({ onOpenModal }) => {
    return React.createElement(
      'TouchableOpacity',
      {
        testID: 'sound-selector',
        onPress: onOpenModal
      },
      React.createElement('Text', {}, 'Select Sound')
    );
  };
});

jest.mock('../components/TimePickerModal', () => {
  const React = require('react');
  return ({ onOpenPicker, onSetAlarm }) => {
    return React.createElement('View', { testID: 'time-picker-modal' }, [
      React.createElement(
        'TouchableOpacity',
        {
          key: 'open',
          testID: 'open-time-picker',
          onPress: onOpenPicker
        },
        React.createElement('Text', {}, 'Set Time')
      ),
      React.createElement(
        'TouchableOpacity',
        {
          key: 'set',
          testID: 'set-alarm',
          onPress: onSetAlarm
        },
        React.createElement('Text', {}, 'Set Alarm')
      )
    ]);
  };
});

jest.mock('../components/RecordingModal', () => {
  const React = require('react');
  return () => React.createElement('View', { testID: 'recording-modal' });
});

jest.mock('../components/CustomVoiceModal', () => {
  const React = require('react');
  return () => React.createElement('View', { testID: 'custom-voice-modal' });
});

jest.mock('../components/LanguageSelector', () => {
  const React = require('react');
  return () => React.createElement('View', { testID: 'language-selector' });
});

// Mock hooks
jest.mock('../hooks/useAlarmLogic', () => {
  return () => ({
    currentTime: new Date('2023-12-01T14:30:00'),
    alarmTime: new Date('2023-12-01T08:00:00'),
    isAlarmSet: false,
    isAlarmPlaying: false,
    currentAlarmSound: null,
    sound: null,
    setAlarmTime: jest.fn(),
    triggerAlarm: jest.fn(),
    stopAlarm: jest.fn(),
    setAlarm: jest.fn(),
    cancelAlarm: jest.fn(),
    onTimeChange: jest.fn(),
    formatTime: (date) => date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true }),
  });
});

jest.mock('../hooks/useAudioManager', () => {
  return () => ({
    isRecording: false,
    recording: null,
    tempRecordingUri: null,
    setupAudio: jest.fn(),
    setupBackgroundAlarmAudio: jest.fn(),
    requestAudioPermissions: jest.fn(() => Promise.resolve(true)),
    startRecording: jest.fn(),
    stopRecording: jest.fn(),
    cancelRecording: jest.fn(),
    saveRecordingWithName: jest.fn(),
    saveTTSAsCustomVoice: jest.fn(),
    loadCustomSoundsFromStorage: jest.fn(() => Promise.resolve([])),
    deleteCustomSound: jest.fn(),
    saveCustomSoundsToStorage: jest.fn(),
    previewCustomSound: jest.fn(),
  });
});

jest.mock('../elevenlabs', () => ({
  generateCharacterVoice: jest.fn(),
  generateVoiceFromPreferences: jest.fn(),
  generateAndSaveVoice: jest.fn(),
}));

describe('App Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.clearAllTimers();
    jest.useFakeTimers();
    Alert.alert = jest.fn();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('should show splash screen initially', () => {
    const { getByTestId } = render(<App />);
    
    expect(getByTestId('splash-screen')).toBeTruthy();
  });

  it('should progress through splash screens to onboarding', async () => {
    const { getByTestId, queryByTestId } = render(<App />);
    
    // Initially shows splash screen
    expect(getByTestId('splash-screen')).toBeTruthy();
    
    // Wait for splash screen to finish
    await waitFor(() => {
      expect(queryByTestId('splash-screen')).toBeNull();
    });
    
    // Should show features splash
    await waitFor(() => {
      expect(getByTestId('features-splash')).toBeTruthy();
    });
    
    // Click next on features splash
    fireEvent.press(getByTestId('features-next'));
    
    // Should show onboarding
    await waitFor(() => {
      expect(getByTestId('onboarding')).toBeTruthy();
    });
  });

  it('should complete onboarding flow', async () => {
    const { getByTestId, queryByTestId } = render(<App />);
    
    // Wait for onboarding to appear
    await waitFor(() => {
      expect(getByTestId('onboarding')).toBeTruthy();
    });
    
    // Complete onboarding
    fireEvent.press(getByTestId('complete-onboarding'));
    
    // Should show main app
    await waitFor(() => {
      expect(queryByTestId('onboarding')).toBeNull();
      expect(getByTestId('time-display')).toBeTruthy();
    });
  });

  it('should show main app components after onboarding', async () => {
    const { getByTestId } = render(<App />);
    
    // Complete the flow to main app
    await waitFor(() => {
      if (getByTestId('features-next')) {
        fireEvent.press(getByTestId('features-next'));
      }
    });
    
    await waitFor(() => {
      if (getByTestId('complete-onboarding')) {
        fireEvent.press(getByTestId('complete-onboarding'));
      }
    });
    
    // Check main app components
    await waitFor(() => {
      expect(getByTestId('time-display')).toBeTruthy();
      expect(getByTestId('alarm-status')).toBeTruthy();
      expect(getByTestId('sound-selector')).toBeTruthy();
      expect(getByTestId('time-picker-modal')).toBeTruthy();
    });
  });

  it('should handle time picker interactions', async () => {
    const { getByTestId } = render(<App />);
    
    // Complete flow to main app
    await waitFor(() => {
      if (getByTestId('complete-onboarding')) {
        fireEvent.press(getByTestId('complete-onboarding'));
      }
    });
    
    await waitFor(() => {
      expect(getByTestId('time-picker-modal')).toBeTruthy();
    });
    
    // Test time picker interactions
    fireEvent.press(getByTestId('open-time-picker'));
    fireEvent.press(getByTestId('set-alarm'));
    
    // Should not crash
    expect(getByTestId('time-picker-modal')).toBeTruthy();
  });

  it('should handle sound selector interaction', async () => {
    const { getByTestId } = render(<App />);
    
    // Complete flow to main app
    await waitFor(() => {
      if (getByTestId('complete-onboarding')) {
        fireEvent.press(getByTestId('complete-onboarding'));
      }
    });
    
    await waitFor(() => {
      expect(getByTestId('sound-selector')).toBeTruthy();
    });
    
    // Test sound selector interaction
    fireEvent.press(getByTestId('sound-selector'));
    
    // Should not crash
    expect(getByTestId('sound-selector')).toBeTruthy();
  });

  it('should render without crashing', () => {
    expect(() => {
      render(<App />);
    }).not.toThrow();
  });

  it('should handle app state changes', async () => {
    const { getByTestId } = render(<App />);
    
    // Complete flow to main app
    await waitFor(() => {
      if (getByTestId('complete-onboarding')) {
        fireEvent.press(getByTestId('complete-onboarding'));
      }
    });
    
    // App should be stable
    await waitFor(() => {
      expect(getByTestId('time-display')).toBeTruthy();
    });
  });

  it('should initialize with default sounds', async () => {
    const { getByTestId } = render(<App />);
    
    // Complete flow to main app
    await waitFor(() => {
      if (getByTestId('complete-onboarding')) {
        fireEvent.press(getByTestId('complete-onboarding'));
      }
    });
    
    // App should initialize without errors
    await waitFor(() => {
      expect(getByTestId('time-display')).toBeTruthy();
    });
  });
});
