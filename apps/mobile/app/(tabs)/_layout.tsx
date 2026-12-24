import React, { useEffect } from "react";
import { Tabs, useRouter } from "expo-router";
import { ActivityIndicator, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FileHeart, FileText, Home, Menu, Pill } from "lucide-react-native";
import { useMobileApp } from "@/lib/mobile-context";

export default function TabsLayout() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, loading, colors } = useMobileApp();

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <View
        style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.bg }}
      >
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const bottomInset = Math.max(insets.bottom, 10);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.tabBarBg,
          borderTopColor: colors.cardBorder,
          height: 56 + bottomInset,
          paddingBottom: bottomInset,
          paddingTop: 6
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600" }
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Início",
          tabBarIcon: ({ color, size }) => <Home size={size - 2} color={color} />
        }}
      />
      <Tabs.Screen
        name="exams"
        options={{
          title: "Exames",
          tabBarIcon: ({ color, size }) => <FileText size={size - 2} color={color} />
        }}
      />
      <Tabs.Screen
        name="medications"
        options={{
          title: "Remédios",
          tabBarIcon: ({ color, size }) => <Pill size={size - 2} color={color} />
        }}
      />
      <Tabs.Screen
        name="dossier"
        options={{
          title: "Dossiê",
          tabBarIcon: ({ color, size }) => <FileHeart size={size - 2} color={color} />
        }}
      />
      <Tabs.Screen
        name="more"
        options={{
          title: "Mais",
          tabBarIcon: ({ color, size }) => <Menu size={size - 2} color={color} />
        }}
      />
    </Tabs>
  );
}
