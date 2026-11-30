import React from 'react';
import { NavigationContainer, NavigatorScreenParams } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

import StartScreen from '../screens/01_StartScreen';
import ConsentGpsScreen from '../screens/02_ConsentGpsScreen';
import CatalogListScreen from '../screens/03_CatalogListScreen';
import CatalogMapScreen from '../screens/04_CatalogMapScreen';
import ManualCityScreen from '../screens/05_ManualCityScreen';
import TourDetailsBeforeScreen from '../screens/06_TourDetailsBeforeScreen';
import AuthScreen from '../screens/07_AuthScreen';
import ProfileSetupScreen from '../screens/08_ProfileSetupScreen';
import TourDetailsAfterScreen from '../screens/09_TourDetailsAfterScreen';
import AddPeopleScreen from '../screens/10_AddPeopleScreen';
import CreateTripScreen from '../screens/11_CreateTripScreen';
import ProfilePrivacyScreen from '../screens/12_ProfilePrivacyScreen';
import PrivacyPolicyScreen from '../screens/13_PrivacyPolicyScreen';
import MyTripsScreen from '../screens/14_MyTripsScreen';
import { COLORS } from '../constants/theme';

export type MainTabParamList = {
  CatalogTab: undefined;
  MapTab: undefined;
  MyTripsTab: undefined;
  AccountTab: undefined;
};

export type RootStackParamList = {
  Start: undefined;
  ConsentGps: undefined;
  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
  ManualCity: undefined;
  TourDetailsBefore: { tourId?: string; distanceKm?: number | null } | undefined;
  Auth: undefined;
  ProfileSetup: undefined;
  TourDetailsAfter: { bookingId?: string; tourId?: string } | undefined;
  AddPeople: undefined;
  CreateTrip: undefined;
  PrivacyPolicy: undefined;
};

const Tab = createBottomTabNavigator<MainTabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

function MainTabsNavigator() {
  return (
    <Tab.Navigator
      initialRouteName="CatalogTab"
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: '#94A3B8',
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: COLORS.border,
          borderTopWidth: 1,
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap = 'compass-outline';
          if (route.name === 'CatalogTab') {
            iconName = focused ? 'compass' : 'compass-outline';
          } else if (route.name === 'MapTab') {
            iconName = focused ? 'map' : 'map-outline';
          } else if (route.name === 'MyTripsTab') {
            iconName = focused ? 'ticket' : 'ticket-outline';
          } else if (route.name === 'AccountTab') {
            iconName = focused ? 'person' : 'person-outline';
          }
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="CatalogTab"
        component={CatalogListScreen}
        options={{ title: 'Каталог' }}
      />
      <Tab.Screen
        name="MapTab"
        component={CatalogMapScreen}
        options={{ title: 'Мапа' }}
      />
      <Tab.Screen
        name="MyTripsTab"
        component={MyTripsScreen}
        options={{ title: 'Мої тури' }}
      />
      <Tab.Screen
        name="AccountTab"
        component={ProfilePrivacyScreen}
        options={{ title: 'Акаунт' }}
      />
    </Tab.Navigator>
  );
}

export default function RootNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Start"
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="Start" component={StartScreen} />
        <Stack.Screen
          name="ConsentGps"
          component={ConsentGpsScreen}
          options={{ animation: 'slide_from_bottom' }}
        />
        <Stack.Screen name="MainTabs" component={MainTabsNavigator} />
        <Stack.Screen name="ManualCity" component={ManualCityScreen} />
        <Stack.Screen name="TourDetailsBefore" component={TourDetailsBeforeScreen} />
        <Stack.Screen name="Auth" component={AuthScreen} />
        <Stack.Screen name="ProfileSetup" component={ProfileSetupScreen} />
        <Stack.Screen name="TourDetailsAfter" component={TourDetailsAfterScreen} />
        <Stack.Screen
          name="AddPeople"
          component={AddPeopleScreen}
          options={{ animation: 'slide_from_bottom' }}
        />
        <Stack.Screen
          name="CreateTrip"
          component={CreateTripScreen}
          options={{ animation: 'slide_from_bottom' }}
        />
        <Stack.Screen
          name="PrivacyPolicy"
          component={PrivacyPolicyScreen}
          options={{ animation: 'slide_from_bottom' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
