import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/RootNavigator';
import { COLORS } from '../constants/theme';
import BackButton from '../components/BackButton';

type Props = NativeStackScreenProps<RootStackParamList, 'CreateTrip'>;

export default function CreateTripScreen({ navigation }: Props) {
  const [type, setType] = useState<'no-guide' | 'with-guide'>('no-guide');

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <BackButton onPress={() => navigation.goBack()} label="Нова поїздка" />
      </View>

      <View style={styles.typeRow}>
        <TouchableOpacity style={[styles.type, type === 'no-guide' && styles.typeActive]} onPress={() => setType('no-guide')}>
          <Text style={type === 'no-guide' ? styles.typeTextActive : styles.typeText}>Без гіда (Попутники)</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.type, type === 'with-guide' && styles.typeActive]} onPress={() => setType('with-guide')}>
          <Text style={type === 'with-guide' ? styles.typeTextActive : styles.typeText}>З гідом (у ролі Гіда)</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.label}>Назва спільної поїздки</Text>
      <TextInput style={styles.input} placeholder="Вихідні на Синевир та Шипіт (спільне авто)" />

      <View style={styles.geoPublic}>
        <Text style={styles.geoTitle}>1. ПУБЛІЧНА ГЕОМІТКА (500 М)</Text>
        <Text>м. Львів, район Стрийського автовокзалу</Text>
      </View>
      <View style={styles.geoPrivate}>
        <Text style={styles.geoTitle}>2. ЗАКРИТА ГЕОМІТКА (ПІСЛЯ БРОНІ)</Text>
        <Text>Парковка біля ТРЦ King Cross, сектор B, 07:30</Text>
        <Text style={styles.note}>GPS EXIF очищається автоматично.</Text>
      </View>

      <TouchableOpacity style={styles.publish} onPress={() => navigation.goBack()}>
        <Text style={styles.publishText}>Опублікувати поїздку →</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  close: { color: COLORS.text, fontSize: 16 },
  role: { backgroundColor: '#CCFBF1', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  roleText: { color: COLORS.primaryDark, fontSize: 12 },
  typeRow: { flexDirection: 'row', gap: 8, marginBottom: 20 },
  type: { flex: 1, padding: 12, borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, alignItems: 'center' },
  typeActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  typeText: { color: COLORS.text },
  typeTextActive: { color: '#fff', fontWeight: '600' },
  label: { fontWeight: '600', marginBottom: 6 },
  input: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, padding: 14, marginBottom: 16 },
  geoPublic: { backgroundColor: '#ECFDF5', padding: 14, borderRadius: 12, marginBottom: 10 },
  geoPrivate: { backgroundColor: '#FFFBEB', padding: 14, borderRadius: 12, marginBottom: 20 },
  geoTitle: { fontWeight: '700', fontSize: 12, marginBottom: 4 },
  note: { fontSize: 12, color: COLORS.textSecondary, marginTop: 4 },
  publish: { backgroundColor: COLORS.primary, padding: 16, borderRadius: 14, alignItems: 'center' },
  publishText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
