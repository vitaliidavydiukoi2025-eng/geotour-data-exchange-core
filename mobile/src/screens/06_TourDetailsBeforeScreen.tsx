import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/RootNavigator';
import { COLORS } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { createBooking, fetchTourPublic, PublicTour } from '../services/api';
import BackButton from '../components/BackButton';

type Props = NativeStackScreenProps<RootStackParamList, 'TourDetailsBefore'>;

export default function TourDetailsBeforeScreen({ navigation, route }: Props) {
  const { user, token } = useAuth();
  const tourId = route.params?.tourId ?? 'tour_101';
  const distanceKm = route.params?.distanceKm ?? null;

  const [tour, setTour] = useState<PublicTour | null>(null);
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);
  const [seats, setSeats] = useState(1);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await fetchTourPublic(tourId);
        if (active) setTour(data);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Не вдалося завантажити деталі туру');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [tourId]);

  const handleBook = async () => {
    if (!user || !token) {
      navigation.navigate('Auth');
      return;
    }
    setBooking(true);
    try {
      const created = await createBooking(tourId, seats, token);
      navigation.replace('TourDetailsAfter', {
        bookingId: created.id,
        tourId: created.tour_id,
      });
    } catch (err) {
      Alert.alert(
        'Помилка бронювання',
        err instanceof Error ? err.message : 'Не вдалося забронювати тур',
      );
    } finally {
      setBooking(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <BackButton onPress={() => navigation.goBack()} label="Деталі маршруту" />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : error || !tour ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error ?? 'Тур не знайдено'}</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {tour.image_url && <Image source={{ uri: tour.image_url }} style={styles.heroImage} />}

          <Text style={styles.title}>{tour.title}</Text>
          <Text style={styles.meta}>
            ★ {tour.rating.toFixed(1)} ({tour.reviews_count}) • {tour.duration_hours} год •{' '}
            {Math.round(tour.price)} {tour.currency}
            {distanceKm !== null ? ` • ${distanceKm} км від вас` : ''}
          </Text>
          {tour.guide_name && <Text style={styles.guide}>Гід: {tour.guide_name}</Text>}

          <Text style={styles.description}>{tour.description}</Text>

          <View style={styles.geoBox}>
            <Text style={styles.geoTitle}>ПУБЛІЧНА ГЕОМІТКА (ОРІЄНТОВНИЙ РАЙОН)</Text>
            <Text style={styles.geoArea}>{tour.approx_area_name}</Text>
            <Text style={styles.geoNote}>{tour.privacy_notice}</Text>
          </View>

          <View style={styles.seats}>
            <Text style={styles.seatsLabel}>Кількість учасників</Text>
            <View style={styles.counter}>
              <TouchableOpacity
                style={styles.counterBtnBox}
                onPress={() => setSeats(Math.max(1, seats - 1))}
              >
                <Text style={styles.counterBtn}>−</Text>
              </TouchableOpacity>
              <Text style={styles.seatsNum}>{seats}</Text>
              <TouchableOpacity
                style={styles.counterBtnBox}
                onPress={() => setSeats(Math.min(tour.max_group_size, seats + 1))}
              >
                <Text style={styles.counterBtn}>+</Text>
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity
            style={styles.bookBtn}
            onPress={handleBook}
            disabled={booking}
          >
            {booking ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.bookText}>
                {user
                  ? `Підтвердити бронювання (${Math.round(tour.price * seats)} ${tour.currency}) →`
                  : 'Увійти та забронювати →'}
              </Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  back: { color: COLORS.primary, fontSize: 16, fontWeight: '500' },
  badge: { backgroundColor: '#FEF3C7', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  badgeText: { color: '#92400E', fontSize: 12, fontWeight: '600' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  errorText: { color: '#B91C1C', fontSize: 14 },
  scrollContent: { padding: 16, paddingBottom: 36 },
  heroImage: {
    width: '100%',
    height: 210,
    borderRadius: 16,
    marginBottom: 16,
    backgroundColor: '#E2E8F0',
  },
  title: { fontSize: 22, fontWeight: '700', color: COLORS.text, marginBottom: 6 },
  meta: { color: COLORS.textSecondary, fontSize: 14, marginBottom: 6 },
  guide: { color: COLORS.primaryDark, fontWeight: '600', fontSize: 14, marginBottom: 12 },
  description: { color: '#334155', fontSize: 15, lineHeight: 22, marginBottom: 18 },
  geoBox: {
    borderWidth: 1,
    borderColor: '#FDE68A',
    backgroundColor: '#FFFBEB',
    padding: 14,
    borderRadius: 14,
    marginBottom: 20,
  },
  geoTitle: { fontWeight: '700', fontSize: 12, color: '#92400E', marginBottom: 4 },
  geoArea: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  geoNote: { marginTop: 8, fontSize: 13, color: COLORS.textSecondary, lineHeight: 19 },
  seats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  seatsLabel: { fontSize: 16, fontWeight: '600', color: COLORS.text },
  counter: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  counterBtnBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterBtn: { fontSize: 22, fontWeight: '600', color: COLORS.primary },
  seatsNum: { fontSize: 18, fontWeight: '700', color: COLORS.text },
  bookBtn: { backgroundColor: COLORS.primary, padding: 16, borderRadius: 14, alignItems: 'center' },
  bookText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
