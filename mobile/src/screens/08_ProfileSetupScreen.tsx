import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, TextInput } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/RootNavigator';
import { COLORS } from '../constants/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'ProfileSetup'>;

export default function ProfileSetupScreen({ navigation }: Props) {
  const [role, setRole] = useState<'tourist' | 'guide'>('tourist');

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.back}>← Назад</Text>
        </TouchableOpacity>
        <Text style={styles.step}>Крок 2 з 2</Text>
      </View>

      <View style={styles.avatar}><Text style={styles.avatarText}>OK</Text></View>
      <TouchableOpacity><Text style={styles.addPhoto}>+ Додати фото профілю</Text></TouchableOpacity>

      <Text style={styles.label}>Ім’я та прізвище</Text>
      <TextInput style={styles.input} defaultValue="Олександр Кравченко" />

      <Text style={styles.label}>Унікальний @нікнейм</Text>
      <TextInput style={styles.input} defaultValue="@oleksandr_liv" />
      <Text style={styles.available}>✓ Вільний</Text>

      <Text style={styles.label}>Основна роль</Text>
      <View style={styles.roles}>
        <TouchableOpacity style={[styles.role, role === 'tourist' && styles.roleActive]} onPress={() => setRole('tourist')}>
          <Text>Турист</Text>
          <Text style={styles.roleSub}>Пошук і попутники</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.role, role === 'guide' && styles.roleActive]} onPress={() => setRole('guide')}>
          <Text>Гід</Text>
          <Text style={styles.roleSub}>Авторські тури</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.finish} onPress={() => navigation.replace('TourDetailsAfter')}>
        <Text style={styles.finishText}>Завершити реєстрацію →</Text>
      </TouchableOpacity>
      <Text style={styles.note}>Після завершення ви повернетесь до бронювання туру</Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  back: { color: COLORS.primary },
  step: { color: COLORS.textSecondary },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#CCFBF1', alignSelf: 'center', alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  avatarText: { fontSize: 24, fontWeight: '700', color: COLORS.primary },
  addPhoto: { textAlign: 'center', color: COLORS.primary, marginBottom: 20 },
  label: { fontWeight: '600', marginTop: 12, marginBottom: 6 },
  input: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, padding: 14, fontSize: 16 },
  available: { color: COLORS.success, marginTop: 4, fontSize: 13 },
  roles: { flexDirection: 'row', gap: 12, marginTop: 8 },
  role: { flex: 1, borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, padding: 14, alignItems: 'center' },
  roleActive: { borderColor: COLORS.primary, backgroundColor: '#F0FDFA' },
  roleSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  finish: { backgroundColor: COLORS.primary, padding: 16, borderRadius: 14, alignItems: 'center', marginTop: 28 },
  finishText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  note: { textAlign: 'center', color: COLORS.textSecondary, marginTop: 10, fontSize: 12 },
});
