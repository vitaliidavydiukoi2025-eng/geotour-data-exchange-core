import React, { useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/RootNavigator';
import { COLORS } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { useLocationState } from '../context/LocationContext';
import { grantGeoConsent } from '../services/api';
import BackButton from '../components/BackButton';

type Props = NativeStackScreenProps<RootStackParamList, 'ConsentGps'>;

export default function ConsentGpsScreen({ navigation }: Props) {
  const { token } = useAuth();
  const { setGpsLocation } = useLocationState();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGrantConsent = async () => {
    setError(null);
    setLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setError(
          'Доступ до геолокації не надано. Ви можете обрати місто старту вручну без GPS.',
        );
        return;
      }

      let coords: { latitude: number; longitude: number } | null = null;
      try {
        const position = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        coords = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        };
      } catch {
        const last = await Location.getLastKnownPositionAsync();
        if (last) {
          coords = {
            latitude: last.coords.latitude,
            longitude: last.coords.longitude,
          };
        }
      }

      if (!coords) {
        setError(
          'Не вдалося визначити GPS-координати пристрою. Перевірте, чи увімкнено геолокацію на телефоні, або оберіть місто вручну.',
        );
        return;
      }

      const res = await grantGeoConsent(token);
      setGpsLocation({
        latitude: coords.latitude,
        longitude: coords.longitude,
        consentToken: res.consent_token,
        label: 'Моє місцеперебування',
      });
      navigation.replace('MainTabs', { screen: 'CatalogTab' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не вдалося оформити згоду на геолокацію');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <BackButton onPress={() => navigation.goBack()} />
        <Text style={styles.step}>Геолокація</Text>
      </View>

      <View style={styles.content}>
        <Text style={styles.title}>Знайти маршрути поруч?</Text>
        <Text style={styles.desc}>
          Координати обробляються лише в оперативній пам’яті для пошуку поїздок у радіусі 5–25 км
          за формулою Haversine і не зберігаються в базі даних.
        </Text>
        <View style={styles.note}>
          <Text style={styles.noteText}>
            Ви можете відкликати доступ у профілі в будь-який момент або обрати місто вручну.
          </Text>
        </View>

        <TouchableOpacity
          style={styles.policyLinkBtn}
          onPress={() => navigation.navigate('PrivacyPolicy')}
        >
          <Text style={styles.policyLinkText}>Читати Політику конфіденційності →</Text>
        </TouchableOpacity>

        {error && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}
      </View>

      <View style={styles.buttons}>
        <TouchableOpacity
          style={styles.primary}
          onPress={handleGrantConsent}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.primaryText}>Надати доступ до геопозиції</Text>
          )}
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.secondary}
          onPress={() => navigation.navigate('ManualCity')}
          disabled={loading}
        >
          <Text style={styles.secondaryText}>Обрати місто старту вручну</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 16,
    alignItems: 'center',
  },
  step: { fontSize: 14, color: COLORS.textSecondary, fontWeight: '500' },
  content: { flex: 1, padding: 24, justifyContent: 'center' },
  title: { fontSize: 24, fontWeight: '700', color: COLORS.text, marginBottom: 16 },
  desc: { fontSize: 15, color: COLORS.textSecondary, lineHeight: 22, marginBottom: 20 },
  note: { backgroundColor: '#ECFDF5', padding: 14, borderRadius: 12 },
  noteText: { color: COLORS.primaryDark, fontSize: 14, lineHeight: 20 },
  policyLinkBtn: { marginTop: 14 },
  policyLinkText: { color: COLORS.primary, fontWeight: '600', fontSize: 14 },
  errorBox: {
    marginTop: 14,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 12,
    padding: 12,
  },
  errorText: { color: '#B91C1C', fontSize: 13 },
  buttons: { padding: 24, gap: 12 },
  primary: { backgroundColor: COLORS.primary, padding: 16, borderRadius: 14, alignItems: 'center' },
  primaryText: { color: '#fff', fontWeight: '600', fontSize: 16 },
  secondary: {
    padding: 16,
    borderRadius: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: '#fff',
  },
  secondaryText: { color: COLORS.text, fontSize: 16 },
});
