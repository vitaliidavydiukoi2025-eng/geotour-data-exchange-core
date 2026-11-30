import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/RootNavigator';
import { COLORS } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { useLocationState } from '../context/LocationContext';
import { revokeGeoConsent } from '../services/api';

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
  const { user, token, updateProfile, setGeoConsent, deleteAccount, logout } = useAuth();
  const { consentToken, clearConsentToken, setCityMode, refreshGpsIfGranted } = useLocationState();
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const handleToggleRole = async () => {
    if (!user || busyAction) return;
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

  const handleToggleGeoConsent = async (nextValue: boolean) => {
    if (!user || busyAction) return;
    setBusyAction('geo');
    try {
      await setGeoConsent(nextValue);
      if (!nextValue) {
        await revokeGeoConsent(consentToken, token).catch(() => undefined);
        await clearConsentToken();
        setCityMode('Львів');
      } else {
        await refreshGpsIfGranted(token);
      }
    } catch (err) {
      Alert.alert('Помилка', err instanceof Error ? err.message : 'Не вдалося оновити згоду');
    } finally {
      setBusyAction(null);
    }
  };

  const handleLogout = async () => {
    await logout();
    await clearConsentToken();
    navigation.reset({ index: 0, routes: [{ name: 'Start' }] });
  };

  const confirmDeleteAccount = () => {
    Alert.alert(
      'Видалити акаунт і всі дані?',
      'Цю дію неможливо скасувати. Ваш акаунт, згоди, бронювання, маршрути та історію активності буде видалено назавжди.',
      [
        { text: 'Скасувати', style: 'cancel' },
        {
          text: 'Видалити назавжди',
          style: 'destructive',
          onPress: async () => {
            setBusyAction('delete-account');
            try {
              const res = await deleteAccount();
              await clearConsentToken();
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
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Акаунт</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {!user ? (
          <View style={styles.guestCard}>
            <View style={styles.guestIconWrap}>
              <Ionicons name="person-outline" size={32} color={COLORS.primary} />
            </View>
            <Text style={styles.guestTitle}>Увійдіть в акаунт</Text>
            <Text style={styles.guestSub}>
              Керуйте роллю, геолокацією, бронюваннями та персональними даними.
            </Text>
            <TouchableOpacity
              style={styles.loginBtn}
              onPress={() => navigation.navigate('Auth')}
            >
              <Text style={styles.loginBtnText}>Увійти або зареєструватися</Text>
            </TouchableOpacity>

            <View style={[styles.sectionCard, { width: '100%', marginTop: 20 }]}>
              <TouchableOpacity
                style={styles.row}
                activeOpacity={0.7}
                onPress={() => navigation.navigate('PrivacyPolicy')}
              >
                <View style={styles.rowIconWrap}>
                  <Ionicons name="shield-checkmark-outline" size={20} color={COLORS.primary} />
                </View>
                <View style={styles.rowBody}>
                  <Text style={styles.rowTitle}>Політика конфіденційності</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#94A3B8" />
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <>
            {/* Profile Summary Card */}
            <View style={styles.profileCard}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{getInitials(user.full_name)}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{user.full_name}</Text>
                <Text style={styles.subInfo}>{user.nickname ?? user.email}</Text>
                {user.nickname && <Text style={styles.email}>{user.email}</Text>}
              </View>
            </View>

            {/* Settings Group */}
            <Text style={styles.sectionLabel}>Налаштування</Text>
            <View style={styles.sectionCard}>
              {/* Role row */}
              <TouchableOpacity
                style={styles.row}
                activeOpacity={0.7}
                onPress={handleToggleRole}
                disabled={busyAction !== null}
              >
                <View style={styles.rowIconWrap}>
                  <Ionicons name="briefcase-outline" size={20} color={COLORS.primary} />
                </View>
                <View style={styles.rowBody}>
                  <Text style={styles.rowTitle}>Роль</Text>
                  <Text style={styles.rowSub}>
                    {user.role === 'guide' ? 'Гід' : 'Турист'} • натисніть, щоб змінити
                  </Text>
                </View>
                {busyAction === 'role' ? (
                  <ActivityIndicator size="small" color={COLORS.primary} />
                ) : (
                  <View style={styles.roleRight}>
                    <Text style={styles.roleValue}>
                      {user.role === 'guide' ? 'Гід' : 'Турист'}
                    </Text>
                    <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
                  </View>
                )}
              </TouchableOpacity>

              <View style={styles.divider} />

              {/* Geolocation row with Switch */}
              <View style={styles.row}>
                <View style={styles.rowIconWrap}>
                  <Ionicons name="location-outline" size={20} color={COLORS.primary} />
                </View>
                <View style={styles.rowBody}>
                  <Text style={styles.rowTitle}>Геолокація</Text>
                  <Text style={styles.rowSub}>
                    {user.geolocation_consent ? 'Доступ увімкнено' : 'Доступ вимкнено'}
                  </Text>
                </View>
                <Switch
                  value={user.geolocation_consent}
                  onValueChange={handleToggleGeoConsent}
                  disabled={busyAction !== null}
                  trackColor={{ false: '#CBD5E1', true: '#99F6E4' }}
                  thumbColor={user.geolocation_consent ? COLORS.primary : '#F8FAFC'}
                />
              </View>

              <View style={styles.divider} />

              {/* Privacy Policy link row */}
              <TouchableOpacity
                style={styles.row}
                activeOpacity={0.7}
                onPress={() => navigation.navigate('PrivacyPolicy')}
              >
                <View style={styles.rowIconWrap}>
                  <Ionicons name="shield-checkmark-outline" size={20} color={COLORS.primary} />
                </View>
                <View style={styles.rowBody}>
                  <Text style={styles.rowTitle}>Політика конфіденційності</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            {/* Account Actions Group */}
            <Text style={styles.sectionLabel}>Керування акаунтом</Text>
            <View style={styles.sectionCard}>
              <TouchableOpacity
                style={styles.row}
                activeOpacity={0.7}
                onPress={handleLogout}
                disabled={busyAction !== null}
              >
                <View style={[styles.rowIconWrap, styles.neutralIconWrap]}>
                  <Ionicons name="log-out-outline" size={20} color={COLORS.text} />
                </View>
                <View style={styles.rowBody}>
                  <Text style={styles.rowTitle}>Вийти з акаунту</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#94A3B8" />
              </TouchableOpacity>

              <View style={styles.divider} />

              <TouchableOpacity
                style={styles.row}
                activeOpacity={0.7}
                onPress={confirmDeleteAccount}
                disabled={busyAction !== null}
              >
                <View style={[styles.rowIconWrap, styles.dangerIconWrap]}>
                  <Ionicons name="trash-outline" size={20} color="#DC2626" />
                </View>
                <View style={styles.rowBody}>
                  <Text style={styles.dangerRowTitle}>Видалити акаунт і всі дані</Text>
                  <Text style={styles.rowSub}>Незворотне видалення профілю та історії</Text>
                </View>
                {busyAction === 'delete-account' ? (
                  <ActivityIndicator size="small" color="#DC2626" />
                ) : (
                  <Ionicons name="chevron-forward" size={20} color="#FCA5A5" />
                )}
              </TouchableOpacity>
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTitle: { fontSize: 20, fontWeight: '700', color: COLORS.text },
  scrollContent: { padding: 16, paddingBottom: 36 },
  guestCard: {
    alignItems: 'center',
    paddingTop: 12,
  },
  guestIconWrap: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#CCFBF1',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  guestTitle: { fontSize: 19, fontWeight: '700', color: COLORS.text, marginBottom: 6 },
  guestSub: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 18,
    paddingHorizontal: 12,
  },
  loginBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 14,
    width: '100%',
    alignItems: 'center',
  },
  loginBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 20,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#CCFBF1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontWeight: '700', fontSize: 18, color: COLORS.primaryDark },
  name: { fontSize: 18, fontWeight: '700', color: COLORS.text },
  subInfo: { color: COLORS.primaryDark, fontWeight: '500', fontSize: 14, marginTop: 1 },
  email: { color: COLORS.textSecondary, fontSize: 12, marginTop: 2 },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 8,
    marginLeft: 4,
  },
  sectionCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 20,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 12,
  },
  rowIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#F0FDFA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  neutralIconWrap: { backgroundColor: '#F1F5F9' },
  dangerIconWrap: { backgroundColor: '#FEF2F2' },
  rowBody: { flex: 1 },
  rowTitle: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  dangerRowTitle: { fontSize: 15, fontWeight: '600', color: '#DC2626' },
  rowSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  roleRight: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  roleValue: { fontSize: 14, color: COLORS.primaryDark, fontWeight: '600' },
  divider: { height: 1, backgroundColor: '#F1F5F9', marginLeft: 62 },
});
