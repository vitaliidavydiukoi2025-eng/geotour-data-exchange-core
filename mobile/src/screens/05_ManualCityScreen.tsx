import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/RootNavigator';
import { COLORS } from '../constants/theme';
import { useLocationState } from '../context/LocationContext';
import BackButton from '../components/BackButton';

type Props = NativeStackScreenProps<RootStackParamList, 'ManualCity'>;

const CITIES = [
  { name: 'Львів', tours: '5 маршрутів (Старе місто, Високий Замок, Новий Світ, Гаї, Винники)' },
  { name: 'Жовква', tours: 'Середньовічні мури, Жовківський замок та Вічева площа' },
  { name: 'Урич', tours: 'Наскельна фортеця «Тустань» та водоспад Кам’янка' },
];

export default function ManualCityScreen({ navigation }: Props) {
  const { setCityMode } = useLocationState();

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <BackButton onPress={() => navigation.goBack()} />
      </View>

      <Text style={styles.title}>Оберіть місто старту вручну</Text>
      <Text style={styles.sub}>
        Доступ до геолокації не потрібен — покажемо доступні екскурсії та маршрути у вибраному
        місті.
      </Text>

      {CITIES.map(city => (
        <TouchableOpacity
          key={city.name}
          style={styles.city}
          onPress={() => {
            setCityMode(city.name);
            navigation.replace('MainTabs', { screen: 'CatalogTab' });
          }}
        >
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={styles.cityName}>{city.name}</Text>
            <Text style={styles.cityTours}>{city.tours}</Text>
          </View>
          <Text style={styles.arrow}>Обрати →</Text>
        </TouchableOpacity>
      ))}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 16 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  back: { color: COLORS.primary, fontSize: 16 },
  badge: { backgroundColor: '#FEF3C7', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  badgeText: { color: '#92400E', fontSize: 12, fontWeight: '600' },
  title: { fontSize: 24, fontWeight: '700', color: COLORS.text, marginBottom: 8 },
  sub: { color: COLORS.textSecondary, marginBottom: 24, lineHeight: 20 },
  city: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    marginBottom: 12,
  },
  cityName: { fontSize: 17, fontWeight: '600', color: COLORS.text },
  cityTours: { color: COLORS.textSecondary, fontSize: 13, marginTop: 3 },
  arrow: { color: COLORS.primary, fontWeight: '600' },
});
