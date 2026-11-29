import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/RootNavigator';
import { COLORS } from '../constants/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'TourDetailsAfter'>;

export default function TourDetailsAfterScreen({ navigation }: Props) {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.navigate('CatalogList')}>
          <Text style={styles.back}>← Підтверджена поїздка</Text>
        </TouchableOpacity>
        <View style={styles.badge}><Text style={styles.badgeText}>Підтверджено</Text></View>
      </View>

      <View style={styles.success}>
        <Text style={styles.successText}>✓ Участь підтверджено! Закриту геомітку відкрито.</Text>
      </View>

      <View style={styles.exactBox}>
        <Text style={styles.exactTitle}>ТОЧНА АДРЕСА ЗБОРУ</Text>
        <Text style={styles.exactAddr}>м. Львів, пл. Двірцева, 1 — центральний вхід під годинником (06:40)</Text>
        <Text style={styles.exif}>ФОТОПІДКАЗКА ТОЧКИ ЗУСТРІЧІ (GPS EXIF ОЧИЩЕНО)</Text>
      </View>

      <View style={styles.people}>
        <Text>Попутники у групі (2)</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => navigation.navigate('AddPeople')}>
          <Text style={styles.addText}>+ Додати людей</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.callBtn}>
        <Text style={styles.callText}>Зателефонувати (+380 67 412 89 04)</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => navigation.navigate('CatalogList')}>
        <Text style={styles.catalog}>До каталогу маршрутів</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  back: { color: COLORS.primary },
  badge: { backgroundColor: '#D1FAE5', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  badgeText: { color: '#065F46', fontSize: 12, fontWeight: '600' },
  success: { backgroundColor: '#ECFDF5', padding: 12, borderRadius: 12, marginBottom: 16 },
  successText: { color: COLORS.primaryDark },
  exactBox: { borderWidth: 2, borderColor: COLORS.primary, borderRadius: 14, padding: 16, marginBottom: 20 },
  exactTitle: { fontWeight: '700', fontSize: 12, color: COLORS.primary, marginBottom: 6 },
  exactAddr: { fontSize: 16, fontWeight: '600', marginBottom: 8 },
  exif: { backgroundColor: '#1E293B', color: '#fff', fontSize: 11, padding: 6, borderRadius: 6, overflow: 'hidden', alignSelf: 'flex-start' },
  people: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  addBtn: { backgroundColor: COLORS.secondary, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  addText: { color: '#fff', fontWeight: '600' },
  callBtn: { backgroundColor: COLORS.primary, padding: 16, borderRadius: 14, alignItems: 'center', marginBottom: 12 },
  callText: { color: '#fff', fontWeight: '600' },
  catalog: { textAlign: 'center', color: COLORS.primary, fontWeight: '600' },
});
