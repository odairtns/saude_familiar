import React from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { MobileAppProvider, useMobileApp } from "@/lib/mobile-context";

function RootNavigator() {
  const { theme, colors } = useMobileApp();
  return (
    <>
      <StatusBar style={theme === "dark" ? "light" : "dark"} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg }
        }}
      >
        <Stack.Screen name="login" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="more/appointments"
          options={{ headerShown: true, title: "Consultas", headerStyle: { backgroundColor: colors.card }, headerTintColor: colors.text }}
        />
        <Stack.Screen
          name="more/vaccines"
          options={{ headerShown: true, title: "Carteira de Vacinação", headerStyle: { backgroundColor: colors.card }, headerTintColor: colors.text }}
        />
        <Stack.Screen
          name="more/specialists"
          options={{ headerShown: true, title: "Especialistas", headerStyle: { backgroundColor: colors.card }, headerTintColor: colors.text }}
        />
        <Stack.Screen
          name="more/surgeries"
          options={{ headerShown: true, title: "Cirurgias e Internações", headerStyle: { backgroundColor: colors.card }, headerTintColor: colors.text }}
        />
        <Stack.Screen
          name="more/profile"
          options={{ headerShown: true, title: "Ficha do Perfil", headerStyle: { backgroundColor: colors.card }, headerTintColor: colors.text }}
        />
        <Stack.Screen
          name="more/family-history"
          options={{ headerShown: true, title: "Histórico Familiar", headerStyle: { backgroundColor: colors.card }, headerTintColor: colors.text }}
        />
        <Stack.Screen
          name="more/labs"
          options={{ headerShown: true, title: "Laboratórios e Clínicas", headerStyle: { backgroundColor: colors.card }, headerTintColor: colors.text }}
        />
        <Stack.Screen
          name="more/family"
          options={{ headerShown: true, title: "Núcleo Familiar", headerStyle: { backgroundColor: colors.card }, headerTintColor: colors.text }}
        />
        <Stack.Screen
          name="more/privacy"
          options={{ headerShown: true, title: "Privacidade e LGPD", headerStyle: { backgroundColor: colors.card }, headerTintColor: colors.text }}
        />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <MobileAppProvider>
        <RootNavigator />
      </MobileAppProvider>
    </SafeAreaProvider>
  );
}
