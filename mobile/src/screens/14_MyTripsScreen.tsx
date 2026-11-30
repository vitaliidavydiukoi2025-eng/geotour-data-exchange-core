import React, { useCallback, useState } from 'react';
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
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList } from '../navigation/RootNavigator';
import { COLORS } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { fetchMyTrips, MyBookingItem, PublicTour } from '../services/api';

type Nav = NativeStackNavigationProp<RootStackParamList>;

function formatDate(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString('uk-UA', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

export default function MyTripsScreen() {
  const navigation = useNavigation<Nav>();
  const { user, token } = useAuth();

  const [tab, setTab] = useState<'bookings' | 'created'>('bookings');
  const [bookings, setBookings] = useState<MyBookingItem[]>([]);
  const [createdTours, setCreatedTours] = useState<PublicTour[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (!token) {
        setBookings([]);
        setCreatedTours([]);
        return;
      }
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);
      try {
        const res = await fetchMyTrips(token);
        setBookings(res.bookings);
        setCreatedTours(res.created_tours);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Не вдалося завантажити історію');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token],
  );

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData]),
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Тури та замовлення</Text>
        <TouchableOpacity
          style={styles.createBtn}
          onPress={() => navigation.navigate('CreateTrip')}
        >
          <Ionicons name="add" size={18} color="#fff" />
          <Text style={styles.createBtnText}>Створити</Text>
        </TouchableOpacity>
      </View>

      {!user ? (
        <View style={styles.guestWrap}>
          <View style={styles.guestCard}>
            <Ionicons name="ticket-outline" size={40} color={COLORS.primary} />
            <Text style={styles.guestTitle}>Історія ваших подорожей</Text>
            <Text style={styles.guestSub}>
              Увійдіть або зареєструйтеся, щоб переглядати заброньовані тури, точні адреси збору та
              історію замовлень.
            </Text>
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={() => navigation.navigate('Auth')}
            >
              <Text style={styles.primaryBtnText}>Увійти в акаунт</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <>
          <View style={styles.tabsWrap}>
            <View style={styles.tabs}>
              <TouchableOpacity
                style={[styles.tab, tab === 'bookings' && styles.tabActive]}
                onPress={() => setTab('bookings')}
              >
                <Text style={tab === 'bookings' ? styles.tabTextActive : styles.tabText}>
                  Замовлення ({bookings.length})
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.tab, tab === 'created' && styles.tabActive]}
                onPress={() => setTab('created')}
              >
                <Text style={tab === 'created' ? styles.tabTextActive : styles.tabText}>
                  Мої тури ({createdTours.length})
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {loading ? (
            <View style={styles.center}>
              <ActivityIndicator size="large" color={COLORS.primary} />
            </View>
          ) : error ? (
            <View style={styles.center}>
              <Text style={styles.errorText}>{error}</Text>
              <TouchableOpacity style={styles.primaryBtn} onPress={() => loadData()}>
                <Text style={styles.primaryBtnText}>Повторити</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <ScrollView
              style={styles.list}
              contentContainerStyle={{ paddingBottom: 28 }}
              refreshControl={
                <RefreshControl refreshing={refreshing} onRefresh={() => loadData(true)} />
              }
            >
              {tab === 'bookings' ? (
                bookings.length === 0 ? (
                  <View style={styles.emptyCard}>
                    <Ionicons name="compass-outline" size={38} color={COLORS.primary} />
                    <Text style={styles.emptyTitle}>У вас ще немає замовлень</Text>
                    <Text style={styles.emptySub}>
                      Оберіть маршрут у каталозі та забронюйте місце — після підтвердження тут
                      відкриється точна адреса зустрічі.
                    </Text>
                  </View>
                ) : (
                  bookings.map(item => (
                    <TouchableOpacity
                      key={item.booking_id}
                      style={styles.card}
                      activeOpacity={0.85}
                      onPress={() =>
                        navigation.navigate('TourDetailsAfter', {
                          bookingId: item.booking_id,
                          tourId: item.tour_id,
                        })
                      }
                    >
                      <View style={styles.cardRow}>
                        {item.image_url && (
                          <Image source={{ uri: item.image_url }} style={styles.thumb} />
                        )}
                        <View style={{ flex: 1 }}>
                          <Text style={styles.cardDate}>
                            {formatDate(item.created_at)} • {item.participants_count} ос.
                          </Text>
                          <Text style={styles.cardTitle} numberOfLines={2}>
                            {item.tour_title}
                          </Text>
                          <Text style={styles.cardSub} numberOfLines={1}>
                            Гід: {item.guide_name}
                          </Text>
                          <View style={styles.cardBottom}>
                            <Text style={styles.price}>
                              {Math.round(item.price * item.participants_count)} {item.currency}
                            </Text>
                            <Text style={styles.openLink}>Точка збору →</Text>
                          </View>
                        </View>
                      </View>
                    </TouchableOpacity>
                  ))
                )
              ) : createdTours.length === 0 ? (
                <View style={styles.emptyCard}>
                  <Ionicons name="map-outline" size={38} color={COLORS.primary} />
                  <Text style={styles.emptyTitle}>Ви ще не створювали турів</Text>
                  <Text style={styles.emptySub}>
                    Перемкніть роль на «Гід» у вкладці «Акаунт», щоб публікувати власні авторські
                    маршрути.
                  </Text>
                </View>
              ) : (
                createdTours.map(tour => (
                  <TouchableOpacity
                    key={tour.id}
                    style={styles.card}
                    onPress={() =>
                      navigation.navigate('TourDetailsBefore', {
                        tourId: tour.id,
                        distanceKm: null,
                      })
                    }
                  >
                    <View style={styles.cardRow}>
                      {tour.image_url && (
                        <Image source={{ uri: tour.image_url }} style={styles.thumb} />
                      )}
                      <View style={{ flex: 1 }}>
                        <Text style={styles.cardTitle} numberOfLines={2}>
                          {tour.title}
                        </Text>
                        <Text style={styles.cardSub} numberOfLines={1}>
                          {tour.approx_area_name}
                        </Text>
                        <Text style={styles.price}>
                          {Math.round(tour.price)} {tour.currency} • {tour.duration_hours} год
                        </Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          )}
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: { fontSize: 20, fontWeight: '700', color: COLORS.text },
  createBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },
  createBtnText: { color: '#fff', fontWeight: '600', fontSize: 13 },
  guestWrap: { flex: 1, justifyContent: 'center', padding: 20 },
  guestCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  guestTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text, marginTop: 12, marginBottom: 6 },
  guestSub: {
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 18,
  },
  primaryBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  tabsWrap: { backgroundColor: '#fff', paddingHorizontal: 16, paddingBottom: 12, paddingTop: 10 },
  tabs: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    padding: 4,
  },
  tab: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 9 },
  tabActive: { backgroundColor: COLORS.primary },
  tabText: { color: COLORS.textSecondary, fontWeight: '600', fontSize: 13 },
  tabTextActive: { color: '#fff', fontWeight: '700', fontSize: 13 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  errorText: { color: '#B91C1C', marginBottom: 14, textAlign: 'center' },
  list: { flex: 1, padding: 16 },
  emptyCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text, marginTop: 10, marginBottom: 6 },
  emptySub: { color: COLORS.textSecondary, textAlign: 'center', lineHeight: 20 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardRow: { flexDirection: 'row', gap: 12 },
  thumb: { width: 82, height: 82, borderRadius: 12, backgroundColor: '#E2E8F0' },
  cardDate: { fontSize: 12, color: COLORS.textSecondary, marginBottom: 3 },
  cardTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text, marginBottom: 3 },
  cardSub: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 8 },
  cardBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  price: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  openLink: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
});
