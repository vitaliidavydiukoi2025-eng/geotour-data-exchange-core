import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { grantGeoConsent } from '../services/api';

export const LVIV_DEMO_POINT = { latitude: 49.8419, longitude: 24.0315 };
const CONSENT_TOKEN_KEY = 'geotour_geo_consent_token';

interface LocationContextValue {
  mode: 'gps' | 'city';
  coords: { latitude: number; longitude: number };
  locationLabel: string;
  selectedCity: string;
  radius: number;
  consentToken: string | null;
  setGpsLocation: (params: {
    latitude: number;
    longitude: number;
    consentToken: string;
    label?: string;
  }) => Promise<void>;
  setCityMode: (city: string) => void;
  setRadius: (radius: number) => void;
  setConsentToken: (token: string | null) => Promise<void>;
  clearConsentToken: () => Promise<void>;
  refreshGpsIfGranted: (authToken?: string | null) => Promise<boolean>;
  useLvivDemoPoint: () => void;
}

const LocationContext = createContext<LocationContextValue | undefined>(undefined);

export function LocationProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<'gps' | 'city'>('gps');
  const [coords, setCoords] = useState(LVIV_DEMO_POINT);
  const [locationLabel, setLocationLabel] = useState('Львів, пл. Ринок');
  const [selectedCity, setSelectedCity] = useState('Львів');
  const [radius, setRadius] = useState(10);
  const [consentToken, setConsentTokenState] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const saved = await AsyncStorage.getItem(CONSENT_TOKEN_KEY);
        if (active && saved) {
          setConsentTokenState(saved);
        }
      } catch {
        // ignore storage errors
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const setConsentToken = useCallback(async (nextToken: string | null) => {
    setConsentTokenState(nextToken);
    if (nextToken) {
      await AsyncStorage.setItem(CONSENT_TOKEN_KEY, nextToken);
    } else {
      await AsyncStorage.removeItem(CONSENT_TOKEN_KEY);
    }
  }, []);

  const clearConsentToken = useCallback(async () => {
    setConsentTokenState(null);
    await AsyncStorage.removeItem(CONSENT_TOKEN_KEY);
  }, []);

  const setGpsLocation: LocationContextValue['setGpsLocation'] = useCallback(
    async ({ latitude, longitude, consentToken: nextToken, label }) => {
      setMode('gps');
      setCoords({ latitude, longitude });
      await setConsentToken(nextToken);
      setLocationLabel(label ?? 'Моє місцеперебування');
    },
    [setConsentToken],
  );

  const setCityMode = useCallback((city: string) => {
    setMode('city');
    setSelectedCity(city);
    setLocationLabel(city);
  }, []);

  const useLvivDemoPoint = useCallback(() => {
    setMode('gps');
    setCoords(LVIV_DEMO_POINT);
    setLocationLabel('Львів, пл. Ринок');
  }, []);

  /**
   * Checks if OS location permission is ALREADY granted (without prompting).
   * If granted, silently fetches coordinates, ensures a consent_token exists, and returns true.
   * If not granted yet, returns false so the caller can show ConsentGpsScreen.
   */
  const refreshGpsIfGranted = useCallback(
    async (authToken?: string | null): Promise<boolean> => {
      try {
        const perm = await Location.getForegroundPermissionsAsync();
        if (perm.status !== 'granted') {
          return false;
        }

        let pos: { latitude: number; longitude: number } | null = null;
        try {
          const current = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });
          pos = { latitude: current.coords.latitude, longitude: current.coords.longitude };
        } catch {
          const last = await Location.getLastKnownPositionAsync();
          if (last) {
            pos = { latitude: last.coords.latitude, longitude: last.coords.longitude };
          }
        }

        let activeToken = consentToken ?? (await AsyncStorage.getItem(CONSENT_TOKEN_KEY));
        if (!activeToken) {
          const granted = await grantGeoConsent(authToken);
          activeToken = granted.consent_token;
        }

        await setGpsLocation({
          latitude: pos?.latitude ?? LVIV_DEMO_POINT.latitude,
          longitude: pos?.longitude ?? LVIV_DEMO_POINT.longitude,
          consentToken: activeToken,
          label: pos ? 'Моє місцеперебування' : 'Львів, пл. Ринок',
        });
        return true;
      } catch {
        return false;
      }
    },
    [consentToken, setGpsLocation],
  );

  return (
    <LocationContext.Provider
      value={{
        mode,
        coords,
        locationLabel,
        selectedCity,
        radius,
        consentToken,
        setGpsLocation,
        setCityMode,
        setRadius,
        setConsentToken,
        clearConsentToken,
        refreshGpsIfGranted,
        useLvivDemoPoint,
      }}
    >
      {children}
    </LocationContext.Provider>
  );
}

export function useLocationState(): LocationContextValue {
  const ctx = useContext(LocationContext);
  if (!ctx) {
    throw new Error('useLocationState must be used inside LocationProvider');
  }
  return ctx;
}
