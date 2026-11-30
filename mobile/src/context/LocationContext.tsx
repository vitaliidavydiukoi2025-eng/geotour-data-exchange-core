import React, { createContext, useContext, useState } from 'react';

export const LVIV_DEMO_POINT = { latitude: 49.8419, longitude: 24.0315 };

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
  }) => void;
  setCityMode: (city: string) => void;
  setRadius: (radius: number) => void;
  setConsentToken: (token: string | null) => void;
  useLvivDemoPoint: () => void;
}

const LocationContext = createContext<LocationContextValue | undefined>(undefined);

export function LocationProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<'gps' | 'city'>('gps');
  const [coords, setCoords] = useState(LVIV_DEMO_POINT);
  const [locationLabel, setLocationLabel] = useState('Львів, пл. Ринок');
  const [selectedCity, setSelectedCity] = useState('Львів');
  const [radius, setRadius] = useState(10);
  const [consentToken, setConsentToken] = useState<string | null>(null);

  const setGpsLocation: LocationContextValue['setGpsLocation'] = ({
    latitude,
    longitude,
    consentToken: nextToken,
    label,
  }) => {
    setMode('gps');
    setCoords({ latitude, longitude });
    setConsentToken(nextToken);
    setLocationLabel(label ?? 'Моє місцеперебування');
  };

  const setCityMode = (city: string) => {
    setMode('city');
    setSelectedCity(city);
    setLocationLabel(city);
  };

  const useLvivDemoPoint = () => {
    setMode('gps');
    setCoords(LVIV_DEMO_POINT);
    setLocationLabel('Львів, пл. Ринок');
  };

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
