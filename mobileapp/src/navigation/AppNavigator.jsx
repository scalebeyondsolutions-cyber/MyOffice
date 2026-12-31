import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import LoginScreen from '../screens/LoginScreen';
import MenuScreen from '../screens/MenuScreen';
import MessageScreen from '../screens/MessageScreen';
import ProfileScreen from '../screens/ProfileScreen';
import MyAttendanceScreen from '../screens/MyAttendanceScreen';
import MyTaskScreen from '../screens/MyTaskScreen';
import MyWorkStatusScreen from '../screens/MyWorkStatusScreen';
import NotificationsScreen from '../screens/NotificationsScreen';
import CompanyCalendarScreen from '../screens/CompanyCalendarScreen';
import SimpleModuleScreen from '../screens/SimpleModuleScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function EmployeeTabs() {
  return (
    <Tab.Navigator
      initialRouteName="Menu"
      screenOptions={({ route }) => ({
        headerStyle: { backgroundColor: '#ffffff' },
        headerTitleStyle: { fontWeight: '700', color: '#0f172a' },
        tabBarActiveTintColor: '#4f46e5',
        tabBarInactiveTintColor: '#64748b',
        tabBarStyle: {
          height: 60,
          paddingBottom: 8,
          paddingTop: 6,
          borderTopColor: '#e5e9f2',
        },
        tabBarIcon: ({ color, size }) => {
          const iconName =
            route.name === 'Menu'
              ? 'grid-outline'
              : route.name === 'Message'
              ? 'chatbubbles-outline'
              : 'person-outline';
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Menu" component={MenuScreen} options={{ title: 'Menu' }} />
      <Tab.Screen name="Message" component={MessageScreen} options={{ title: 'Message' }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: 'Profile' }} />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#f4f6fa',
        }}
      >
        <ActivityIndicator size="large" color="#4f46e5" />
      </View>
    );
  }

  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: '#ffffff' },
        headerTitleStyle: { fontWeight: '700', color: '#0f172a' },
        headerTintColor: '#0f172a',
      }}
    >
      {user ? (
        <>
          <Stack.Screen
            name="EmployeeApp"
            component={EmployeeTabs}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="MyTask"
            component={MyTaskScreen}
            options={{ title: 'My Task' }}
          />
          <Stack.Screen
            name="MyAttendance"
            component={MyAttendanceScreen}
            options={{ title: 'My Attendance' }}
          />
          <Stack.Screen
            name="MyWorkStatus"
            component={MyWorkStatusScreen}
            options={{ title: 'My Work Status' }}
          />
          <Stack.Screen
            name="Permission"
            component={SimpleModuleScreen}
            initialParams={{ title: 'Permission', icon: 'time-outline' }}
            options={{ title: 'Permission' }}
          />
          <Stack.Screen
            name="LeaveRequest"
            component={SimpleModuleScreen}
            initialParams={{ title: 'Leave Request', icon: 'document-text-outline' }}
            options={{ title: 'Leave Request' }}
          />
          <Stack.Screen
            name="Notifications"
            component={NotificationsScreen}
            options={{ title: 'Notifications' }}
          />
          <Stack.Screen
            name="CompanyCalendar"
            component={CompanyCalendarScreen}
            options={{ title: 'Company Calendar' }}
          />
          <Stack.Screen
            name="SalarySlip"
            component={SimpleModuleScreen}
            initialParams={{ title: 'Salary Slip', icon: 'wallet-outline' }}
            options={{ title: 'Salary Slip' }}
          />
        </>
      ) : (
        <Stack.Screen
          name="Login"
          component={LoginScreen}
          options={{ headerShown: false }}
        />
      )}
    </Stack.Navigator>
  );
}
