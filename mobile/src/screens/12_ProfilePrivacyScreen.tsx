import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/RootNavigator';
import { COLORS } from '../constants/theme';
import { useAuth } from '../context/AuthContext';

type Nav = NativeStackNavigationProp<RootStackParamList>;

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'GT';
  return parts
    .slice(0, 2)
    .map(p => p[0]?.toUpperCase() ?? '')
    .join('');
}

export default function ProfilePrivacyScreen() {
  const navigation = useNavigation<Nav>();
  const { user, updateProfile, setGeoConsent, deleteAllData, deleteAccount, logout } = useAuth();
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const handleToggleRole = async () => {
    if (!user) return;
    const nextRole = user.role === 'guide' ? 'tourist' : 'guide';
    setBusyAction('role');
    try {
      await updateProfile({ role: nextRole });
    } catch (err) {
      Alert.alert('Помилка', err instanceof Error ? err.message : 'Не вдалося змінити роль');
    } finally {
      setBusyAction(null);
    }
  };

  const handleToggleGeoConsent = async () => {
    if (!user) return;
    const nextState = !user.geolocation_consent;
    setBusyAction('geo');
    try {
      await setGeoConsent(nextState);
    } catch (err) {
      Alert.alert('Помилка', err instanceof Error ? err.message : 'Не вдалося оновити згоду');
    } finally {
      setBusyAction(null);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigation.reset({ index: 0, routes: [{ name: 'Start' }] });
  };

  const confirmDeleteAllData = () => {
    Alert.alert(
      'Видалити всі ваші дані?',
      'Буде видалено всі ваші згоди, історію активності, бронювання та створені маршрути. Сам акаунт залишиться активним.',
      [
        { text: 'Скасувати', style: 'cancel' },
        {
          text: 'Видалити всі дані',
          style: 'destructive',
          onPress: async () => {
            setBusyAction('delete-data');
            try {
              const res = await deleteAllData();
              Alert.alert('Готово', res.message);
            } catch (err) {
              Alert.alert(
                'Помилка',
                err instanceof Error ? err.message : 'Не вдалося видалити дані',
              );
            } finally {
              setBusyAction(null);
            }
          },
        },
      ],
    );
  };

  const confirmDeleteAccount = () => {
    Alert.alert(
      'Видалити акаунт назавжди?',
      'Цю дію неможливо скасувати. Ваш акаунт та абсолютно всі пов’язані дані буде безповоротно видалено з системи.',
      [
        { text: 'Скасувати', style: 'cancel' },
        {
          text: 'Видалити акаунт',
          style: 'destructive',
          onPress: async () => {
            setBusyAction('delete-account');
            try {
              const res = await deleteAccount();
              Alert.alert('Акаунт видалено', res.message, [
                {
                  text: 'OK',
                  onPress: () => navigation.reset({ index: 0, routes: [{ name: 'Start' }] }),
                },
              ]);
            } catch (err) {
              Alert.alert(
                'Помилка',
                err instanceof Error ? err.message : 'Не вдалося видалити акаунт',
              );
            } finally {
              setBusyAction(null);
            }
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Акаунт • Приватність</Text>
        </View>

        {!user ? (
          <View style={styles.guestCard}>
            <Text style={styles.guestTitle}>Ви ще не увійшли в акаунт</Text>
            <Text style={styles.guestSub}>
              Увійдіть або зареєструйтеся, щоб керувати профілем, згодами на геолокацію та
              видаленням персональних даних.
            </Text>
            <TouchableOpacity
              style={styles.loginBtn}
              onPress={() => navigation.navigate('Auth')}
            >
              <Text style={styles.loginBtnText}>Увійти або зареєструватися →</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <View style={styles.profile}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{getInitials(user.full_name)}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{user.full_name}</Text>
                <Text style={styles.nick}>{user.nickname ?? user.email}</Text>
                {user.nickname && <Text style={styles.email}>{user.email}</Text>}
              </View>
            </View>

            <View style={styles.row}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={styles.rowTitle}>Поточна роль</Text>
                <Text style={styles.rowSub}>
                  {user.role === 'guide'
                    ? 'Гід (можна перемкнути на Туриста)'
                    : 'Турист (можна стати Гідом)'}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.switch}
                onPress={handleToggleRole}
                disabled={busyAction !== null}
              >
                {busyAction === 'role' ? (
                  <ActivityIndicator size="small" color={COLORS.primary} />
                ) : (
                  <Text style={styles.switchText}>Перемкнути</Text>
                )}
              </TouchableOpacity>
            </View>

            <View style={styles.row}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={styles.rowTitle}>Доступ до геолокації</Text>
                <Text style={styles.rowSub}>
                  {user.geolocation_consent
                    ? 'Увімкнено • В оперативній пам’яті'
                    : 'Вимкнено • Пошук лише за містом'}
                </Text>
              </View>
              <TouchableOpacity
                style={[
                  styles.geoBtn,
                  user.geolocation_consent ? styles.geoEnabled : styles.geoDisabled,
                ]}
                onPress={handleToggleGeoConsent}
                disabled={busyAction !== null}
              >
                {busyAction === 'geo' ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={styles.geoBtnText}>
                    {user.geolocation_consent ? 'Вимкнути' : 'Увімкнути'}
                  </Text>
                )}
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
              <Text style={styles.logoutText}>Вийти з акаунту</Text>
            </TouchableOpacity>
          </>
        )}

        <View style={styles.policy}>
          <Text style={styles.policyTitle}>Політика захисту координат GeoTour:</Text>
          <Text style={styles.policyItem}>• Сирі GPS-координати не зберігаються в БД.</Text>
          <Text style={styles.policyItem}>• EXIF-геомітки очищуються автоматично.</Text>
          <Text style={styles.policyItem}>• Точка збору відкривається після підтвердження.</Text>
          <TouchableOpacity
            style={{ marginTop: 10 }}
            onPress={() => navigation.navigate('PrivacyPolicy')}
          >
            <Text style={{ color: COLORS.primary, fontWeight: '700', fontSize: 13 }}>
              Відкрити повну Політику конфіденційності (v1.0) →
            </Text>
          </TouchableOpacity>
        </View>

        {user && (
          <View style={styles.danger}>
            <Text style={styles.dangerTitle}>Керування даними та акаунтом (GDPR)</Text>
            <Text style={styles.dangerSub}>
              Ви можете очистити всі зібрані дані або назавжди видалити свій акаунт разом з усією
              історією.
            </Text>

            <TouchableOpacity
              style={styles.deleteDataBtn}
              onPress={confirmDeleteAllData}
              disabled={busyAction !== null}
            >
              {busyAction === 'delete-data' ? (
                <ActivityIndicator size="small" color="#DC2626" />
              ) : (
                <Text style={styles.deleteDataText}>Видалити всі мої дані</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.deleteAccountBtn}
              onPress={confirmDeleteAccount}
              disabled={busyAction !== null}
            >
              {busyAction === 'delete-account' ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.deleteAccountText}>Видалити акаунт і всі дані назавжди</Text>
              )}
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  scrollContent: { padding: 16, paddingBottom: 40 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  headerTitle: { fontSize: 20, fontWeight: '700', color: COLORS.text },
  back: { color: COLORS.primary, fontSize: 16, fontWeight: '500' },
  badge: { backgroundColor: '#DBEAFE', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  badgeText: { color: '#1E40AF', fontSize: 12, fontWeight: '600' },
  guestCard: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 20,
    marginBottom: 8,
  },
  guestTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text, marginBottom: 6 },
  guestSub: { fontSize: 14, color: COLORS.textSecondary, lineHeight: 20, marginBottom: 16 },
  loginBtn: {
    backgroundColor: COLORS.primary,
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  loginBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  profile: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 20 },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#CCFBF1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontWeight: '700', fontSize: 18, color: COLORS.primary },
  name: { fontSize: 18, fontWeight: '700', color: COLORS.text },
  nick: { color: COLORS.primaryDark, fontWeight: '500', fontSize: 14 },
  email: { color: COLORS.textSecondary, fontSize: 12, marginTop: 2 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderColor: COLORS.border,
  },
  rowTitle: { fontWeight: '600', color: COLORS.text },
  rowSub: { color: COLORS.textSecondary, fontSize: 13, marginTop: 2 },
  switch: {
    borderWidth: 1,
    borderColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    minWidth: 100,
    alignItems: 'center',
  },
  switchText: { color: COLORS.primary, fontWeight: '600' },
  geoBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    minWidth: 100,
    alignItems: 'center',
  },
  geoEnabled: { backgroundColor: COLORS.primary },
  geoDisabled: { backgroundColor: '#64748B' },
  geoBtnText: { color: '#fff', fontWeight: '600' },
  logoutBtn: {
    marginTop: 16,
    padding: 13,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  logoutText: { color: COLORS.text, fontWeight: '600' },
  policy: { backgroundColor: '#F0FDFA', padding: 14, borderRadius: 12, marginTop: 20 },
  policyTitle: { fontWeight: '700', color: COLORS.text, marginBottom: 6 },
  policyItem: { color: COLORS.textSecondary, fontSize: 13, lineHeight: 20 },
  danger: {
    marginTop: 20,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    padding: 16,
    borderRadius: 14,
  },
  dangerTitle: { fontWeight: '700', fontSize: 15, marginBottom: 6, color: '#991B1B' },
  dangerSub: { fontSize: 13, color: '#7F1D1D', lineHeight: 18, marginBottom: 14 },
  deleteDataBtn: {
    borderWidth: 1,
    borderColor: '#FCA5A5',
    padding: 13,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: '#fff',
    marginBottom: 10,
  },
  deleteDataText: { color: '#DC2626', fontWeight: '700', fontSize: 14 },
  deleteAccountBtn: {
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: '#DC2626',
  },
  deleteAccountText: { color: '#fff', fontWeight: '700', fontSize: 14 },
});
