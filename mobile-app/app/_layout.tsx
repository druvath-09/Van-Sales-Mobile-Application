import { Stack } from 'expo-router';
import { MockDataProvider } from '../src/context/MockDataContext';

export default function Layout() {
  return (
    <MockDataProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="home" />
        <Stack.Screen name="customer/[id]" />
      </Stack>
    </MockDataProvider>
  );
}
