import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/RootNavigator';
import { COLORS, RADIUS_OPTIONS } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { grantGeoConsent, PublicTour, searchTours } from '../services/api';

type Props = NativeStackScreenProps<RootStackParamList, 'CatalogList'>;

// Reference demo point: Lviv Rynok Square (Section 7)
const LVIV_DEMO_POINT = { latitude: 49.8419, longitude: 24.0315 };

const CATEGORY_LABELS: Record<string, string> = {
  all: 'Усі',
  historical: 'Історія',
  hiking: 'Піші',
  architecture: 'Архітектура',
  culture: 'Культура',
  nature: 'Природа',
};

export default function CatalogListScreen({ navigation, route }: Props) {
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
  const [category, setCategory] = useState<string>('all');
  const [tours, setTours] = useState<PublicTour[]>([]);
  const [nearbyIn25km, setNearbyIn25km] = useState<number | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const loadTours = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      try {
        let activeConsentToken = consentToken;
        if (mode === 'gps' && !activeConsentToken) {
          const granted = await grantGeoConsent(token);
          activeConsentToken = granted.consent_token;
          setConsentToken(activeConsentToken);
        }

        const res = await searchTours(
          {
            user_location: mode === 'gps' ? coords : null,
            radius_km: radius,
            consent: {
              is_granted: mode === 'gps',
              consent_token: mode === 'gps' ? activeConsentToken : null,
              policy_version: 'v1.0',
            },
            fallback_city: mode === 'city' ? selectedCity : null,
            filters: {
              category: category === 'all' ? null : category,
            },
          },
          token,
        );

        setTours(res.tours);
        setNearbyIn25km(res.meta.nearby_in_25km);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Не вдалося завантажити тури');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [mode, coords, consentToken, radius, category, selectedCity, token],
  );

  useEffect(() => {
    loadTours();
  }, [loadTours]);

  const openMap = () => {
    navigation.navigate('CatalogMap', {
      mode,
      city: selectedCity,
      consentToken: consentToken ?? undefined,
      latitude: coords.latitude,
      longitude: coords.longitude,
      locationLabel,
      radius,
    });
  };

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
            <View style={[styles.switchPill, styles.switchPillActive]}>
              <Text style={styles.switchTextActive}>Список</Text>
            </View>
            <TouchableOpacity style={styles.switchPill} onPress={openMap}>
              <Text style={styles.switchText}>Карта</Text>
            </TouchableOpacity>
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

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filtersScroll}
        contentContainerStyle={styles.filters}
      >
        {mode === 'gps' &&
          RADIUS_OPTIONS.map(r => (
            <TouchableOpacity
              key={r}
              style={[styles.chip, radius === r && styles.chipActive]}
              onPress={() => setRadius(r)}
            >
              <Text style={[styles.chipText, radius === r && styles.chipTextActive]}>{r} км</Text>
            </TouchableOpacity>
          ))}

        {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
          <TouchableOpacity
            key={key}
            style={[styles.catChip, category === key && styles.catChipActive]}
            onPress={() => setCategory(key)}
          >
            <Text style={[styles.catText, category === key && styles.catTextActive]}>{label}</Text>
          </TouchableOpacity>
        ))}

        <TouchableOpacity
          style={styles.createChip}
          onPress={() => navigation.navigate('CreateTrip')}
        >
          <Text style={styles.createText}>+ Поїздка</Text>
        </TouchableOpacity>
      </ScrollView>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Шукаємо тури поруч...</Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => loadTours()}>
            <Text style={styles.retryText}>Спробувати знову</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          style={styles.list}
          contentContainerStyle={{ paddingBottom: 28 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => loadTours(true)} />
          }
        >
          <Text style={styles.countMeta}>
            Знайдено маршрутів: {tours.length}
            {mode === 'gps' ? ` • у радіусі ${radius} км` : ` • ${selectedCity}`}
          </Text>

          {tours.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>
                У радіусі {radius} км маршрутів не знайдено
              </Text>
              {mode === 'gps' && nearbyIn25km !== null && nearbyIn25km > 0 ? (
                <Text style={styles.emptySub}>
                  Знайдено {nearbyIn25km} турів у межах 25 км. Спробуйте збільшити радіус.
                </Text>
              ) : (
                <Text style={styles.emptySub}>
                  Наші тестові маршрути розташовані у Львові та області.
                </Text>
              )}

              <View style={styles.emptyActions}>
                {mode === 'gps' && radius < 25 && (
                  <TouchableOpacity style={styles.retryBtn} onPress={() => setRadius(25)}>
                    <Text style={styles.retryText}>Радіус 25 км</Text>
                  </TouchableOpacity>
                )}
                {mode === 'gps' && (
                  <TouchableOpacity
                    style={styles.demoBtn}
                    onPress={() => {
                      setCoords(LVIV_DEMO_POINT);
                      setLocationLabel('Львів, пл. Ринок');
                    }}
                  >
                    <Text style={styles.demoBtnText}>Показати тури у Львові</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          ) : (
            tours.map(tour => (
              <TouchableOpacity
                key={tour.id}
                style={styles.card}
                activeOpacity={0.85}
                onPress={() =>
                  navigation.navigate('TourDetailsBefore', {
                    tourId: tour.id,
                    distanceKm: tour.distance_km,
                  })
                }
              >
                {tour.image_url && (
                  <Image source={{ uri: tour.image_url }} style={styles.cardImage} />
                )}
                <View style={styles.cardBody}>
                  <View style={styles.cardHeader}>
                    <Text style={styles.categoryLabel}>
                      {CATEGORY_LABELS[tour.category] ?? tour.category}
                    </Text>
                    {tour.distance_km !== null ? (
                      <Text style={styles.dist}>{tour.distance_km} км від вас</Text>
                    ) : (
                      <Text style={styles.dist}>{tour.city}</Text>
                    )}
                  </View>
                  <Text style={styles.cardTitle}>{tour.title}</Text>
                  <Text style={styles.cardArea} numberOfLines={1}>
                    {tour.approx_area_name}
                  </Text>
                  <View style={styles.cardFooter}>
                    <Text style={styles.cardMeta}>
                      ★ {tour.rating.toFixed(1)} ({tour.reviews_count}) • {tour.duration_hours} год
                    </Text>
                    <Text style={styles.price}>
                      {Math.round(tour.price)} {tour.currency}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            ))
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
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
  filtersScroll: {
    flexGrow: 0,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  filters: {
    flexDirection: 'row',
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
    alignItems: 'center',
  },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: '#F1F5F9' },
  chipActive: { backgroundColor: COLORS.primary },
  chipText: { color: COLORS.text, fontSize: 13, fontWeight: '600' },
  chipTextActive: { color: '#fff', fontWeight: '700' },
  catChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: '#fff',
  },
  catChipActive: { borderColor: COLORS.primary, backgroundColor: '#F0FDFA' },
  catText: { color: COLORS.textSecondary, fontSize: 13 },
  catTextActive: { color: COLORS.primaryDark, fontWeight: '700' },
  createChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: COLORS.primaryDark,
  },
  createText: { color: '#fff', fontWeight: '600', fontSize: 13 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  loadingText: { marginTop: 12, color: COLORS.textSecondary },
  errorText: { color: '#B91C1C', textAlign: 'center', marginBottom: 14, fontSize: 14 },
  retryBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
  },
  retryText: { color: '#fff', fontWeight: '700' },
  demoBtn: {
    borderWidth: 1,
    borderColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#F0FDFA',
  },
  demoBtnText: { color: COLORS.primaryDark, fontWeight: '700' },
  list: { flex: 1, paddingHorizontal: 16, paddingTop: 12 },
  countMeta: { color: COLORS.textSecondary, fontSize: 13, marginBottom: 10, fontWeight: '500' },
  emptyCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyTitle: {
    fontWeight: '700',
    fontSize: 16,
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: 8,
  },
  emptySub: { color: COLORS.textSecondary, textAlign: 'center', marginBottom: 16, lineHeight: 20 },
  emptyActions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  cardImage: { width: '100%', height: 165, backgroundColor: '#E2E8F0' },
  cardBody: { padding: 14 },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  categoryLabel: {
    color: COLORS.primaryDark,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  dist: { color: COLORS.primary, fontWeight: '700', fontSize: 13 },
  cardTitle: { fontSize: 17, fontWeight: '700', color: COLORS.text, marginBottom: 4 },
  cardArea: { color: COLORS.textSecondary, fontSize: 13, marginBottom: 10 },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardMeta: { color: COLORS.textSecondary, fontSize: 13 },
  price: { fontSize: 16, fontWeight: '700', color: COLORS.text },
});
