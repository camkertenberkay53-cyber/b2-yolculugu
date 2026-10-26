import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/inter';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider as NavThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { FeedbackButton } from '@/components/FeedbackButton';
import { ToastHost } from '@/components/ToastHost';
import { getSettings, runUpgrades } from '@/db/repo';
import { invalidate, useQuery } from '@/db/store';
import { installE2eHooks } from '@/services/e2eHooks';
import { configureNotifications, rescheduleNotifications } from '@/services/notifications';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';

SplashScreen.preventAutoHideAsync();
configureNotifications();

const MODAL = { presentation: 'fullScreenModal' as const, headerShown: false, gestureEnabled: false };

function AppStack() {
  const { c, dark } = useTheme();
  const base = dark ? DarkTheme : DefaultTheme;
  return (
    <NavThemeProvider value={{ ...base, colors: { ...base.colors, background: c.bg, card: c.bg, text: c.text, border: c.border, primary: c.primary } }}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: c.bg },
          headerShadowVisible: false,
          headerTintColor: c.text,
          headerTitleStyle: { fontFamily: fonts.semibold, fontSize: 17 },
          headerBackButtonDisplayMode: 'minimal',
          contentStyle: { backgroundColor: c.bg },
        }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding" options={{ headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="session" options={MODAL} />
        <Stack.Screen name="exam/[id]" options={MODAL} />
        <Stack.Screen name="lesson/[id]" options={MODAL} />
      </Stack>
      <FeedbackButton />
      <ToastHost />
    </NavThemeProvider>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Inter_800ExtraBold });
  const { data: settings } = useQuery(getSettings);
  const ready = fontsLoaded && !!settings;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  useEffect(() => {
    installE2eHooks();
    void runUpgrades();
    void rescheduleNotifications();
    // A new calendar day may have started while the app was in the background.
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') {
        invalidate();
        void rescheduleNotifications();
      }
    });
    return () => sub.remove();
  }, []);

  if (!ready) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider pref={settings.theme}>
        <AppStack />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
