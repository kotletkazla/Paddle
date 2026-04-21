import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useUnreadCount } from '../../src/hooks/useNotifications';

function TabIcon({
  focused,
  active,
  inactive,
}: {
  focused: boolean;
  active: keyof typeof Ionicons.glyphMap;
  inactive: keyof typeof Ionicons.glyphMap;
}) {
  return <Ionicons name={focused ? active : inactive} size={24} color="#111111" />;
}

export default function TabsLayout() {
  const unread = useUnreadCount();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarStyle: {
          backgroundColor: '#f5f5f5',
          borderTopColor: '#d6d6d6',
          paddingBottom: 12,
          paddingTop: 10,
          height: 74,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Accueil',
          tabBarIcon: ({ focused }) => (
            <TabIcon focused={focused} active="home" inactive="home-outline" />
          ),
        }}
      />
      <Tabs.Screen
        name="discover"
        options={{
          title: 'Recherche',
          tabBarIcon: ({ focused }) => (
            <TabIcon focused={focused} active="search" inactive="search-outline" />
          ),
        }}
      />
      <Tabs.Screen
        name="challenges"
        options={{
          title: 'Carte',
          tabBarIcon: ({ focused }) => (
            <TabIcon focused={focused} active="map" inactive="map-outline" />
          ),
        }}
      />
      <Tabs.Screen
        name="notifications"
        options={{
          title: 'Activite',
          tabBarBadge: unread > 0 ? unread : undefined,
          tabBarBadgeStyle: { backgroundColor: '#ef4444', color: '#ffffff' },
          tabBarIcon: ({ focused }) => (
            <TabIcon focused={focused} active="paper-plane" inactive="paper-plane-outline" />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profil',
          tabBarIcon: ({ focused }) => (
            <TabIcon focused={focused} active="person" inactive="person-outline" />
          ),
        }}
      />
    </Tabs>
  );
}
