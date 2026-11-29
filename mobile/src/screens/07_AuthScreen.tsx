import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, TextInput } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/RootNavigator';
import { COLORS } from '../constants/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Auth'>;

export default function AuthScreen({ navigation }: Props) {
  const [tab, setTab] = useState<'register' | 'login'>('register');

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.back}>← Назад</Text>
        </TouchableOpacity>
        <Text style={styles.step}>Крок 1 з 2</Text>
      </View>

      <Text style={styles.title}>Увійдіть, щоб продовжити</Text>
      <Text style={styles.sub}>Акаунт потрібен для бронювання поїздок, доступу до точної точки збору та додавання попутників.</Text>

      <View style={styles.tabs}>
        <TouchableOpacity style={[styles.tab, tab === 'register' && styles.tabActive]} onPress={() => setTab('register')}>
          <Text style={tab === 'register' ? styles.tabTextActive : styles.tabText}>Реєстрація</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, tab === 'login' && styles.tabActive]} onPress={() => setTab('login')}>
          <Text style={tab === 'login' ? styles.tabTextActive : styles.tabText}>Увійти</Text>
        </TouchableOpacity>
      </View>

      <TextInput style={styles.input} placeholder="Електронна пошта (Email)" keyboardType="email-address" />
      <TextInput style={styles.input} placeholder="Пароль" secureTextEntry />

      <TouchableOpacity style={styles.primary} onPress={() => navigation.navigate('ProfileSetup')}>
        <Text style={styles.primaryText}>{tab === 'register' ? 'Створити акаунт →' : 'Увійти →'}</Text>
      </TouchableOpacity>

      <Text style={styles.or}>або швидко через</Text>
      <TouchableOpacity style={styles.social}><Text>G  Продовжити з Google</Text></TouchableOpacity>
      <TouchableOpacity style={styles.social}><Text>Продовжити з Apple</Text></TouchableOpacity>

      <Text style={styles.privacy}>Ми не передаємо ваш email стороннім — контакти відкриваються лише підтвердженій групі.</Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 24 },
  back: { color: COLORS.primary },
  step: { color: COLORS.textSecondary },
  title: { fontSize: 24, fontWeight: '700', marginBottom: 8 },
  sub: { color: COLORS.textSecondary, marginBottom: 20 },
  tabs: { flexDirection: 'row', marginBottom: 20, backgroundColor: '#F1F5F9', borderRadius: 12, padding: 4 },
  tab: { flex: 1, padding: 12, alignItems: 'center', borderRadius: 10 },
  tabActive: { backgroundColor: COLORS.primary },
  tabText: { color: COLORS.textSecondary },
  tabTextActive: { color: '#fff', fontWeight: '600' },
  input: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, padding: 14, marginBottom: 12, fontSize: 16 },
  primary: { backgroundColor: COLORS.primary, padding: 16, borderRadius: 14, alignItems: 'center', marginTop: 8 },
  primaryText: { color: '#fff', fontWeight: '700' },
  or: { textAlign: 'center', marginVertical: 16, color: COLORS.textSecondary },
  social: { borderWidth: 1, borderColor: COLORS.border, padding: 14, borderRadius: 12, alignItems: 'center', marginBottom: 10 },
  privacy: { marginTop: 16, fontSize: 12, color: COLORS.textSecondary, textAlign: 'center' },
});
