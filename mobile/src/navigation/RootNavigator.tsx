import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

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

export type RootStackParamList = {
  Start: undefined;
  ConsentGps: undefined;
  CatalogList: undefined;
  CatalogMap: undefined;
  ManualCity: undefined;
  TourDetailsBefore: { tourId?: string };
  Auth: undefined;
  ProfileSetup: undefined;
  TourDetailsAfter: { tourId?: string };
  AddPeople: undefined;
  CreateTrip: undefined;
  ProfilePrivacy: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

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
        <Stack.Screen name="ConsentGps" component={ConsentGpsScreen} options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="CatalogList" component={CatalogListScreen} />
        <Stack.Screen name="CatalogMap" component={CatalogMapScreen} />
        <Stack.Screen name="ManualCity" component={ManualCityScreen} />
        <Stack.Screen name="TourDetailsBefore" component={TourDetailsBeforeScreen} />
        <Stack.Screen name="Auth" component={AuthScreen} />
        <Stack.Screen name="ProfileSetup" component={ProfileSetupScreen} />
        <Stack.Screen name="TourDetailsAfter" component={TourDetailsAfterScreen} />
        <Stack.Screen name="AddPeople" component={AddPeopleScreen} options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="CreateTrip" component={CreateTripScreen} options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="ProfilePrivacy" component={ProfilePrivacyScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
