import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, ScrollView } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/RootNavigator';
import { COLORS, RADIUS_OPTIONS } from '../constants/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'CatalogList'>;

const MOCK_TOURS = [
  { id: '1', title: 'Львів → Перемишль → Краків → Закопане', distance: 1.5, withGuide: true, price: '2 450 грн', days: 3 },
  { id: '2', title: 'Вихідні на Синевир та Шипіт (попутники)', distance: 2.1, withGuide: false, price: '~420 грн/ос', days: 2 },
];

export default function CatalogListScreen({ navigation }: Props) {
  const [radius, setRadius] = useState(10);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.location}>📍 Львів, пл. Ринок</Text>
        <View style={styles.tabs}>
          <Text style={[styles.tab, styles.tabActive]}>Список</Text>
          <TouchableOpacity onPress={() => navigation.navigate('CatalogMap')}>
            <Text style={styles.tab}>Карта</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.filters}>
        {RADIUS_OPTIONS.map(r => (
          <TouchableOpacity key={r} style={[styles.chip, radius === r && styles.chipActive]} onPress={() => setRadius(r)}>
            <Text style={[styles.chipText, radius === r && styles.chipTextActive]}>{r} км</Text>
          </TouchableOpacity>
        ))}
        <TouchableOpacity style={styles.createChip} onPress={() => navigation.navigate('CreateTrip')}>
          <Text style={styles.createText}>+ Поїздка</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => navigation.navigate('ProfilePrivacy')}>
          <Text style={styles.profile}>Профіль</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.list}>
        {MOCK_TOURS.map(tour => (
          <TouchableOpacity key={tour.id} style={styles.card} onPress={() => navigation.navigate('TourDetailsBefore', { tourId: tour.id })}>
            <View style={styles.cardHeader}>
              <Text style={styles.badge}>{tour.withGuide ? 'З гідом' : 'Без гіда'}</Text>
              <Text style={styles.dist}>{tour.distance} км</Text>
            </View>
            <Text style={styles.cardTitle}>{tour.title}</Text>
            <Text style={styles.cardMeta}>★ 4.9 • {tour.days} дні • {tour.price}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: { padding: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  location: { fontWeight: '600', fontSize: 16 },
  tabs: { flexDirection: 'row', gap: 12 },
  tab: { color: COLORS.textSecondary, fontSize: 15 },
  tabActive: { color: COLORS.primary, fontWeight: '700' },
  filters: { flexDirection: 'row', paddingHorizontal: 16, gap: 8, alignItems: 'center', marginBottom: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: '#F1F5F9' },
  chipActive: { backgroundColor: COLORS.primary },
  chipText: { color: COLORS.text },
  chipTextActive: { color: '#fff', fontWeight: '600' },
  createChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, backgroundColor: COLORS.primary },
  createText: { color: '#fff', fontWeight: '600' },
  profile: { color: COLORS.primary, fontWeight: '600' },
  list: { flex: 1, padding: 16 },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: COLORS.border },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  badge: { backgroundColor: '#CCFBF1', color: COLORS.primaryDark, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, fontSize: 12, overflow: 'hidden' },
  dist: { color: COLORS.primary, fontWeight: '700' },
  cardTitle: { fontSize: 16, fontWeight: '600', marginBottom: 4 },
  cardMeta: { color: COLORS.textSecondary, fontSize: 13 },
});
