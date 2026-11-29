import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/RootNavigator';
import { COLORS } from '../constants/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'TourDetailsBefore'>;

export default function TourDetailsBeforeScreen({ navigation }: Props) {
  const [seats, setSeats] = useState(1);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.back}>← Деталі поїздки</Text>
        </TouchableOpacity>
        <View style={styles.badge}><Text style={styles.badgeText}>Очікує бронювання</Text></View>
      </View>

      <View style={styles.route}>
        <Text style={styles.routeText}>Львів — Перемишль — Краків — Закопане</Text>
      </View>

      <Text style={styles.title}>Львів → Перемишль → Краків → Закопане</Text>
      <Text style={styles.meta}>★ 4.9 (28) • 3 дні • 2 450 грн • Гід: Ірина Мельник</Text>

      <View style={styles.geoBox}>
        <Text style={styles.geoTitle}>ПУБЛІЧНА ГЕОМІТКА (РАЙОН ЗБОРУ 500 М)</Text>
        <Text>Залізничний район, м. Львів (поблизу Головного вокзалу)</Text>
        <Text style={styles.geoNote}>Точну адресу зустрічі буде відкрито після підтвердження участі.</Text>
      </View>

      <View style={styles.seats}>
        <Text>Кількість місць</Text>
        <View style={styles.counter}>
          <TouchableOpacity onPress={() => setSeats(Math.max(1, seats - 1))}><Text style={styles.counterBtn}>−</Text></TouchableOpacity>
          <Text style={styles.seatsNum}>{seats}</Text>
          <TouchableOpacity onPress={() => setSeats(seats + 1)}><Text style={styles.counterBtn}>+</Text></TouchableOpacity>
        </View>
      </View>

      <TouchableOpacity style={styles.bookBtn} onPress={() => navigation.navigate('Auth')}>
        <Text style={styles.bookText}>Забронювати / Поїхати разом →</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  back: { color: COLORS.primary },
  badge: { backgroundColor: '#FEF3C7', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  badgeText: { color: '#92400E', fontSize: 12 },
  route: { backgroundColor: '#CCFBF1', padding: 12, borderRadius: 12, marginBottom: 16 },
  routeText: { textAlign: 'center', fontWeight: '600' },
  title: { fontSize: 20, fontWeight: '700', marginBottom: 6 },
  meta: { color: COLORS.textSecondary, marginBottom: 16 },
  geoBox: { borderWidth: 1, borderColor: '#FDE68A', backgroundColor: '#FFFBEB', padding: 14, borderRadius: 12, marginBottom: 20 },
  geoTitle: { fontWeight: '700', fontSize: 12, color: '#92400E', marginBottom: 4 },
  geoNote: { marginTop: 8, fontSize: 13, color: COLORS.textSecondary },
  seats: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  counter: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  counterBtn: { fontSize: 22, fontWeight: '600', color: COLORS.primary },
  seatsNum: { fontSize: 18, fontWeight: '700' },
  bookBtn: { backgroundColor: COLORS.primary, padding: 16, borderRadius: 14, alignItems: 'center' },
  bookText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
