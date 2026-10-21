import { Redirect, Tabs } from 'expo-router';

import { Icon, type IconName } from '@/components/ui';
import { getSettings } from '@/db/repo';
import { useQuery } from '@/db/store';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';

const TABS: { name: string; title: string; icon: IconName; iconActive: IconName }[] = [
  { name: 'index', title: 'Bugün', icon: 'sunny-outline', iconActive: 'sunny' },
  { name: 'map', title: 'Harita', icon: 'map-outline', iconActive: 'map' },
  { name: 'study', title: 'Çalış', icon: 'library-outline', iconActive: 'library' },
  { name: 'notes', title: 'Notlarım', icon: 'document-text-outline', iconActive: 'document-text' },
  { name: 'progress', title: 'İlerleme', icon: 'stats-chart-outline', iconActive: 'stats-chart' },
];

export default function TabLayout() {
  const { c } = useTheme();
  const { data: settings } = useQuery(getSettings);
  if (settings && !settings.onboarded) return <Redirect href="/onboarding" />;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.primary,
        tabBarInactiveTintColor: c.textFaint,
        tabBarStyle: { backgroundColor: c.bg, borderTopColor: c.border },
        tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 11 },
      }}>
      {TABS.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.title,
            tabBarIcon: ({ color, focused }) => <Icon name={focused ? t.iconActive : t.icon} size={24} color={color as string} />,
          }}
        />
      ))}
    </Tabs>
  );
}
