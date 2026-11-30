import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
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
import { BookingRestrictedDetails, fetchBookingDetails } from '../services/api';
import BackButton from '../components/BackButton';

type Props = NativeStackScreenProps<RootStackParamList, 'TourDetailsAfter'>;

export default function TourDetailsAfterScreen({ navigation, route }: Props) {
  const { token } = useAuth();
  const bookingId = route.params?.bookingId;

  const [details, setDetails] = useState<BookingRestrictedDetails | null>(null);
  const [loading, setLoading] = useState(Boolean(bookingId));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!bookingId || !token) {
      setLoading(false);
      return;
    }
    let active = true;
    (async () => {
      try {
        const data = await fetchBookingDetails(bookingId, token);
        if (active) setDetails(data);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Не вдалося завантажити деталі броні');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [bookingId, token]);

  const phone = details?.guide_phone ?? '+380501234567';

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <BackButton
          onPress={() => navigation.navigate('MainTabs', { screen: 'MyTripsTab' })}
          label="Підтверджена поїздка"
        />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.success}>
            <Text style={styles.successText}>
              ✓ Бронювання підтверджено! Закриту точку збору та контакт гіда відкрито.
            </Text>
          </View>

          {details && (
            <Text style={styles.tourTitle}>
              {details.tour_title} ({details.participants_count} ос.)
            </Text>
          )}

          <View style={styles.exactBox}>
            <Text style={styles.exactTitle}>ТОЧНА АДРЕСА ЗБОРУ (RESTRICTED)</Text>
            <Text style={styles.exactAddr}>
              {details?.exact_address ??
                'м. Львів, вул. Краківська, 5 (біля входу в кав’ярню)'}
            </Text>
            {details && (
              <Text style={styles.coords}>
                Координати: {details.exact_lat.toFixed(5)}, {details.exact_lon.toFixed(5)}
              </Text>
            )}
            {details?.instructions && (
              <Text style={styles.instructions}>{details.instructions}</Text>
            )}
          </View>

          <View style={styles.people}>
            <View>
              <Text style={styles.guideLabel}>Гід маршруту</Text>
              <Text style={styles.guideName}>{details?.guide_name ?? 'Іван Ковальчук'}</Text>
            </View>
            <TouchableOpacity
              style={styles.addBtn}
              onPress={() => navigation.navigate('AddPeople')}
            >
              <Text style={styles.addText}>+ Попутники</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={styles.callBtn}
            onPress={() => Linking.openURL(`tel:${phone}`)}
          >
            <Text style={styles.callText}>Зателефонувати гіду ({phone})</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => navigation.navigate('MainTabs', { screen: 'CatalogTab' })}
          >
            <Text style={styles.catalog}>До каталогу маршрутів</Text>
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
  badge: { backgroundColor: '#D1FAE5', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  badgeText: { color: '#065F46', fontSize: 12, fontWeight: '600' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  errorText: { color: '#B91C1C', textAlign: 'center' },
  scrollContent: { padding: 16, paddingBottom: 36 },
  success: { backgroundColor: '#ECFDF5', padding: 14, borderRadius: 12, marginBottom: 16 },
  successText: { color: COLORS.primaryDark, fontWeight: '600', lineHeight: 20 },
  tourTitle: { fontSize: 19, fontWeight: '700', color: COLORS.text, marginBottom: 14 },
  exactBox: {
    borderWidth: 2,
    borderColor: COLORS.primary,
    borderRadius: 14,
    padding: 16,
    marginBottom: 20,
    backgroundColor: '#F0FDFA',
  },
  exactTitle: { fontWeight: '700', fontSize: 12, color: COLORS.primaryDark, marginBottom: 6 },
  exactAddr: { fontSize: 16, fontWeight: '700', color: COLORS.text, marginBottom: 6 },
  coords: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 8 },
  instructions: { fontSize: 14, color: '#334155', lineHeight: 20, marginBottom: 10 },
  exif: {
    backgroundColor: '#1E293B',
    color: '#fff',
    fontSize: 11,
    padding: 6,
    borderRadius: 6,
    overflow: 'hidden',
    alignSelf: 'flex-start',
  },
  people: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: COLORS.border,
  },
  guideLabel: { fontSize: 12, color: COLORS.textSecondary },
  guideName: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  addBtn: {
    backgroundColor: COLORS.primaryDark,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  addText: { color: '#fff', fontWeight: '600' },
  callBtn: {
    backgroundColor: COLORS.primary,
    padding: 16,
    borderRadius: 14,
    alignItems: 'center',
    marginBottom: 14,
  },
  callText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  catalog: { textAlign: 'center', color: COLORS.primary, fontWeight: '600', fontSize: 15 },
});
