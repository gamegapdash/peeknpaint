import { Tabs } from 'expo-router';

import { SpotTabBar } from '@/components/spot-tab-bar';

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <SpotTabBar {...props} />}
      screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="camera" />
      <Tabs.Screen name="album" />
      <Tabs.Screen name="practice" />
    </Tabs>
  );
}
