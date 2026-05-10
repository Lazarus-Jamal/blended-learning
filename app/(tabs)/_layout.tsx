import React from 'react';
import { Tabs } from 'expo-router';
import { COLORS } from '@/constants/Theme';
import { Home, BookOpen, MessageCircle, User, Settings } from 'lucide-react-native';
import { useAuth } from '../../context/AuthContext';

export default function TabLayout() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const isTeacher = user?.role === 'teacher';

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textLight,
        tabBarStyle: {
          backgroundColor: COLORS.surface,
          borderTopWidth: 1,
          borderTopColor: COLORS.border,
          elevation: 8,
          height: 60,
          paddingBottom: 8,
        },
        headerStyle: {
          backgroundColor: COLORS.surface,
          elevation: 2,
        },
        headerTitleStyle: {
          fontWeight: 'bold',
          color: COLORS.primary,
          fontSize: 18,
        },
      }}>

      {/* Accueil / Dashboard */}
      <Tabs.Screen
        name="index"
        options={{
          title: isAdmin ? 'Administration' : isTeacher ? 'Espace Formateur' : 'Mon Tableau de Bord',
          tabBarLabel: 'Accueil',
          tabBarIcon: ({ color, size }) => <Home size={size} color={color} />,
        }}
      />

      {/* Cours */}
      <Tabs.Screen
        name="courses"
        options={{
          title: isTeacher ? 'Mes Cours' : 'Catalogue des Cours',
          tabBarLabel: 'Cours',
          tabBarIcon: ({ color, size }) => <BookOpen size={size} color={color} />,
        }}
      />

      {/* Forum */}
      <Tabs.Screen
        name="forum"
        options={{
          title: 'Forum Communautaire',
          tabBarLabel: 'Forum',
          tabBarIcon: ({ color, size }) => <MessageCircle size={size} color={color} />,
        }}
      />

      {/* Profil */}
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Mon Profil',
          tabBarLabel: 'Profil',
          tabBarIcon: ({ color, size }) => <User size={size} color={color} />,
        }}
      />

      {/* Cacher l'onglet 'two' non utilisé */}
      <Tabs.Screen
        name="two"
        options={{ href: null }}
      />
    </Tabs>
  );
}
