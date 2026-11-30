import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import MapView, { Circle, Marker, Region } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/RootNavigator';
import { COLORS, RADIUS_OPTIONS } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { grantGeoConsent, PublicTour, searchTours } from '../services/api';

type Props = NativeStackScreenProps<RootStackParamList, 'CatalogMap'>;

const LVIV_DEMO_POINT = { latitude: 49.8419, longitude: 24.0315 };

function getRegionForRadius(lat: number, lon: number, radiusKm: number): Region {
  const delta = Math.max(0.06, (radiusKm / 111) * 2.5);
  return {
    latitude: lat,
    longitude: lon,
    latitudeDelta: delta,
    longitudeDelta: delta,
  };
}

export default function CatalogMapScreen({ navigation, route }: Props) {
  const { token } = useAuth();

  const mode = route.params?.mode ?? 'gps';
  const selectedCity = route.params?.city ?? 'Львів';

  const [coords, setCoords] = useState<{ latitude: number; longitude: number }>({
    latitude: route.params?.latitude ?? LVIV_DEMO_POINT.latitude,
    longitude: route.params?.longitude ?? LVIV_DEMO_POINT.longitude,
  });
  const [locationLabel, setLocationLabel] = useState<string>(
    route.params?.locationLabel ?? (mode === 'gps' ? 'Львів, пл. Ринок' : selectedCity),
  );
  const [consentToken, setConsentToken] = useState<string | null>(
    route.params?.consentToken ?? null,
  );
  const [radius, setRadius] = useState<number>(route.params?.radius ?? 10);
  const [tours, setTours] = useState<PublicTour[]>([]);
  const [selectedTour, setSelectedTour] = useState<PublicTour | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const loadTours = useCallback(async () => {
    setLoading(true);
    try {
      let activeToken = consentToken;
      if (mode === 'gps' && !activeToken) {
        const granted = await grantGeoConsent(token);
        activeToken = granted.consent_token;
        setConsentToken(activeToken);
      }

      const res = await searchTours(
        {
          user_location: mode === 'gps' ? coords : null,
          radius_km: radius,
          consent: {
            is_granted: mode === 'gps',
            consent_token: mode === 'gps' ? activeToken : null,
            policy_version: 'v1.0',
          },
          fallback_city: mode === 'city' ? selectedCity : null,
        },
        token,
      );

      setTours(res.tours);
      setSelectedTour(prev => {
        if (prev && res.tours.some(t => t.id === prev.id)) return prev;
        return res.tours[0] ?? null;
      });
    } catch {
      setTours([]);
      setSelectedTour(null);
    } finally {
      setLoading(false);
    }
  }, [mode, coords, consentToken, radius, selectedCity, token]);

  useEffect(() => {
    loadTours();
  }, [loadTours]);

  const mapCenter =
    mode === 'gps'
      ? coords
      : tours[0]
        ? { latitude: tours[0].approx_lat, longitude: tours[0].approx_lon }
        : LVIV_DEMO_POINT;

  const region = getRegionForRadius(mapCenter.latitude, mapCenter.longitude, radius);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.locationBtn}
          onPress={() => navigation.navigate('ManualCity')}
          activeOpacity={0.7}
        >
          <Ionicons name="location-sharp" size={18} color={COLORS.primary} />
          <Text style={styles.location} numberOfLines={1}>
            {mode === 'gps' ? locationLabel : selectedCity}
          </Text>
        </TouchableOpacity>

        <View style={styles.headerRight}>
          <View style={styles.viewSwitch}>
            <TouchableOpacity style={styles.switchPill} onPress={() => navigation.goBack()}>
              <Text style={styles.switchText}>Список</Text>
            </TouchableOpacity>
            <View style={[styles.switchPill, styles.switchPillActive]}>
              <Text style={styles.switchTextActive}>Карта</Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.profileBtn}
            onPress={() => navigation.navigate('ProfilePrivacy')}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityLabel="Профіль"
          >
            <Ionicons name="person-circle-outline" size={30} color={COLORS.primary} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.mapWrap}>
        <MapView
          style={styles.map}
          region={region}
          showsUserLocation={mode === 'gps'}
          showsMyLocationButton={false}
        >
          {mode === 'gps' && (
            <Circle
              center={coords}
              radius={radius * 1000}
              strokeColor="rgba(13, 148, 136, 0.75)"
              fillColor="rgba(13, 148, 136, 0.12)"
              strokeWidth={2}
            />
          )}

          {tours.map(tour => (
            <Marker
              key={tour.id}
              coordinate={{ latitude: tour.approx_lat, longitude: tour.approx_lon }}
              title={tour.title}
              description={
                tour.distance_km !== null
                  ? `${tour.distance_km} км • ${Math.round(tour.price)} ${tour.currency}`
                  : `${Math.round(tour.price)} ${tour.currency}`
              }
              pinColor={selectedTour?.id === tour.id ? COLORS.primaryDark : COLORS.primary}
              onPress={() => setSelectedTour(tour)}
            />
          ))}
        </MapView>

        {mode === 'gps' && (
          <View style={styles.radiusBar}>
            {RADIUS_OPTIONS.map(r => (
              <TouchableOpacity
                key={r}
                style={[styles.radiusChip, radius === r && styles.radiusChipActive]}
                onPress={() => setRadius(r)}
              >
                <Text style={[styles.radiusText, radius === r && styles.radiusTextActive]}>
                  {r} км
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {loading && (
          <View style={styles.loadingPill}>
            <ActivityIndicator size="small" color={COLORS.primary} />
            <Text style={styles.loadingPillText}>Оновлення карти...</Text>
          </View>
        )}
      </View>

      {selectedTour ? (
        <View style={styles.bottomCard}>
          <View style={styles.bottomRow}>
            {selectedTour.image_url && (
              <Image source={{ uri: selectedTour.image_url }} style={styles.thumb} />
            )}
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle} numberOfLines={2}>
                {selectedTour.title}
              </Text>
              <Text style={styles.cardSub} numberOfLines={1}>
                {selectedTour.approx_area_name}
              </Text>
              <Text style={styles.cardMeta}>
                {selectedTour.distance_km !== null ? `${selectedTour.distance_km} км • ` : ''}
                ★ {selectedTour.rating.toFixed(1)} • {Math.round(selectedTour.price)}{' '}
                {selectedTour.currency}
              </Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.btn}
            onPress={() =>
              navigation.navigate('TourDetailsBefore', {
                tourId: selectedTour.id,
                distanceKm: selectedTour.distance_km,
              })
            }
          >
            <Text style={styles.btnText}>Відкрити маршрут →</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.bottomCard}>
          <Text style={styles.cardTitle}>У радіусі {radius} км турів не знайдено</Text>
          <Text style={styles.cardSub}>
            Збільшіть радіус або перейдіть до демо-точки у центрі Львова.
          </Text>
          <TouchableOpacity
            style={styles.btn}
            onPress={() => {
              setCoords(LVIV_DEMO_POINT);
              setLocationLabel('Львів, пл. Ринок');
              setRadius(25);
            }}
          >
            <Text style={styles.btnText}>Показати маршрути у Львові</Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 8,
  },
  locationBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minWidth: 0,
  },
  location: { fontWeight: '700', fontSize: 15, color: COLORS.text, flexShrink: 1 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  viewSwitch: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    padding: 2,
  },
  switchPill: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  switchPillActive: { backgroundColor: '#fff' },
  switchText: { color: COLORS.textSecondary, fontSize: 13, fontWeight: '500' },
  switchTextActive: { color: COLORS.primary, fontSize: 13, fontWeight: '700' },
  profileBtn: { alignItems: 'center', justifyContent: 'center' },
  mapWrap: { flex: 1, position: 'relative' },
  map: { flex: 1 },
  radiusBar: {
    position: 'absolute',
    top: 12,
    left: 14,
    flexDirection: 'row',
    gap: 8,
  },
  radiusChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: COLORS.border,
    elevation: 2,
  },
  radiusChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  radiusText: { color: COLORS.text, fontWeight: '600', fontSize: 13 },
  radiusTextActive: { color: '#fff', fontWeight: '700' },
  loadingPill: {
    position: 'absolute',
    top: 12,
    right: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#fff',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    elevation: 2,
  },
  loadingPillText: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '600' },
  bottomCard: {
    backgroundColor: '#fff',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  bottomRow: { flexDirection: 'row', gap: 12, marginBottom: 12, alignItems: 'center' },
  thumb: { width: 68, height: 68, borderRadius: 12, backgroundColor: '#E2E8F0' },
  cardTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text, marginBottom: 2 },
  cardSub: { color: COLORS.textSecondary, fontSize: 13, marginBottom: 4 },
  cardMeta: { color: COLORS.primaryDark, fontWeight: '600', fontSize: 13 },
  btn: { backgroundColor: COLORS.primary, padding: 14, borderRadius: 12, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
