import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/RootNavigator';
import { COLORS } from '../constants/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'ManualCity'>;

const CITIES = [
  { name: 'Львів', tours: '9 турів з гідом • 5 поїздок без гіда' },
  { name: 'Київ', tours: '14 турів з гідом • 8 поїздок без гіда' },
  { name: 'Івано-Франківськ', tours: '6 гірських маршрутів • 4 автопопутники' },
];

export default function ManualCityScreen({ navigation }: Props) {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.back}>← Назад</Text>
        </TouchableOpacity>
        <View style={styles.badge}><Text style={styles.badgeText}>Без GPS</Text></View>
      </View>

      <Text style={styles.title}>Оберіть місто старту вручну</Text>
      <Text style={styles.sub}>Доступ до геолокації не потрібен — покажемо тури з гідом та попутників у вибраному місті.</Text>

      {CITIES.map(city => (
        <TouchableOpacity key={city.name} style={styles.city} onPress={() => navigation.replace('CatalogList')}>
          <View>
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
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  back: { color: COLORS.primary, fontSize: 16 },
  badge: { backgroundColor: '#FEF3C7', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  badgeText: { color: '#92400E', fontSize: 12, fontWeight: '600' },
  title: { fontSize: 24, fontWeight: '700', marginBottom: 8 },
  sub: { color: COLORS.textSecondary, marginBottom: 24, lineHeight: 20 },
  city: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderWidth: 1, borderColor: COLORS.border, borderRadius: 14, marginBottom: 12 },
  cityName: { fontSize: 17, fontWeight: '600' },
  cityTours: { color: COLORS.textSecondary, fontSize: 13, marginTop: 2 },
  arrow: { color: COLORS.primary, fontWeight: '600' },
});
