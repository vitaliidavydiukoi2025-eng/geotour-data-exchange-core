import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/RootNavigator';
import { COLORS } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import BackButton from '../components/BackButton';

type Props = NativeStackScreenProps<RootStackParamList, 'Auth'>;

export default function AuthScreen({ navigation }: Props) {
  const { register, login } = useAuth();

  const [tab, setTab] = useState<'register' | 'login'>('register');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const passwordsMatch = tab === 'login' || (confirmPassword.length > 0 && password === confirmPassword);

  const canSubmit =
    !submitting &&
    privacyAccepted &&
    email.trim().length > 0 &&
    password.length >= (tab === 'register' ? 6 : 1) &&
    passwordsMatch;

  const handleSubmit = async () => {
    setError(null);

    if (!privacyAccepted) {
      setError('Потрібно погодитися з політикою конфіденційності для продовження.');
      return;
    }

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Введіть коректну електронну пошту.');
      return;
    }

    if (tab === 'register') {
      if (password.length < 6) {
        setError('Пароль має містити щонайменше 6 символів.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Паролі не співпадають.');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (tab === 'register') {
        await register({
          email: trimmedEmail,
          password,
          fullName: fullName.trim() || undefined,
          privacyPolicyAccepted: true,
        });
        navigation.replace('ProfileSetup');
      } else {
        await login({
          email: trimmedEmail,
          password,
          privacyPolicyAccepted: true,
        });
        navigation.reset({
          index: 0,
          routes: [{ name: 'MainTabs', params: { screen: 'CatalogTab' } }],
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Сталася помилка авторизації');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.header}>
            <BackButton onPress={() => navigation.goBack()} />
            <Text style={styles.step}>{tab === 'register' ? 'Крок 1 з 2' : 'Вхід'}</Text>
          </View>

          <Text style={styles.title}>
            {tab === 'register' ? 'Створіть акаунт GeoTour' : 'З поверненням!'}
          </Text>
          <Text style={styles.sub}>
            Акаунт потрібен для бронювання поїздок, доступу до точної точки збору та керування
            приватністю даних.
          </Text>

          <View style={styles.tabs}>
            <TouchableOpacity
              style={[styles.tab, tab === 'register' && styles.tabActive]}
              onPress={() => {
                setTab('register');
                setError(null);
              }}
            >
              <Text style={tab === 'register' ? styles.tabTextActive : styles.tabText}>
                Реєстрація
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, tab === 'login' && styles.tabActive]}
              onPress={() => {
                setTab('login');
                setError(null);
              }}
            >
              <Text style={tab === 'login' ? styles.tabTextActive : styles.tabText}>Увійти</Text>
            </TouchableOpacity>
          </View>

          {tab === 'register' && (
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Ім’я та прізвище</Text>
              <TextInput
                style={styles.input}
                placeholder="Олександр Кравченко"
                placeholderTextColor="#94A3B8"
                value={fullName}
                onChangeText={setFullName}
                autoCapitalize="words"
                editable={!submitting}
              />
            </View>
          )}

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Електронна пошта (Email)</Text>
            <TextInput
              style={styles.input}
              placeholder="name@example.com"
              placeholderTextColor="#94A3B8"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              value={email}
              onChangeText={setEmail}
              editable={!submitting}
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Пароль</Text>
            <View style={styles.passwordWrap}>
              <TextInput
                style={styles.passwordInput}
                placeholder={tab === 'register' ? 'Мінімум 6 символів' : 'Введіть пароль'}
                placeholderTextColor="#94A3B8"
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                value={password}
                onChangeText={setPassword}
                editable={!submitting}
              />
              <TouchableOpacity
                style={styles.showBtn}
                onPress={() => setShowPassword(prev => !prev)}
              >
                <Text style={styles.showBtnText}>{showPassword ? 'Сховати' : 'Показати'}</Text>
              </TouchableOpacity>
            </View>
          </View>

          {tab === 'register' && (
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Підтвердження пароля</Text>
              <View style={styles.passwordWrap}>
                <TextInput
                  style={styles.passwordInput}
                  placeholder="Повторіть пароль"
                  placeholderTextColor="#94A3B8"
                  secureTextEntry={!showConfirmPassword}
                  autoCapitalize="none"
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  editable={!submitting}
                />
                <TouchableOpacity
                  style={styles.showBtn}
                  onPress={() => setShowConfirmPassword(prev => !prev)}
                >
                  <Text style={styles.showBtnText}>
                    {showConfirmPassword ? 'Сховати' : 'Показати'}
                  </Text>
                </TouchableOpacity>
              </View>
              {confirmPassword.length > 0 && password !== confirmPassword && (
                <Text style={styles.mismatchText}>Паролі не співпадають</Text>
              )}
            </View>
          )}

          {/* Required Privacy Policy Checkbox */}
          <View style={[styles.consentBox, !privacyAccepted && styles.consentBoxPending]}>
            <TouchableOpacity
              style={styles.checkboxRow}
              activeOpacity={0.75}
              onPress={() => {
                setPrivacyAccepted(prev => !prev);
                setError(null);
              }}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: privacyAccepted }}
            >
              <View style={[styles.checkbox, privacyAccepted && styles.checkboxChecked]}>
                {privacyAccepted && <Text style={styles.checkmark}>✓</Text>}
              </View>
              <Text style={styles.consentText}>
                Я погоджуюсь з{' '}
                <Text
                  style={styles.policyLink}
                  onPress={() => navigation.navigate('PrivacyPolicy')}
                >
                  Політикою конфіденційності
                </Text>{' '}
                та обробкою персональних даних.
              </Text>
            </TouchableOpacity>
          </View>

          {error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <TouchableOpacity
            style={[styles.primary, !canSubmit && styles.primaryDisabled]}
            disabled={!canSubmit}
            onPress={handleSubmit}
          >
            {submitting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.primaryText}>
                {tab === 'register' ? 'Створити акаунт' : 'Увійти'}
              </Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  scrollContent: { padding: 20, paddingBottom: 36 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  step: { color: COLORS.textSecondary, fontSize: 14, fontWeight: '500' },
  title: { fontSize: 24, fontWeight: '700', color: COLORS.text, marginBottom: 8 },
  sub: { color: COLORS.textSecondary, lineHeight: 20, marginBottom: 20 },
  tabs: {
    flexDirection: 'row',
    marginBottom: 20,
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    padding: 4,
  },
  tab: { flex: 1, padding: 12, alignItems: 'center', borderRadius: 10 },
  tabActive: { backgroundColor: COLORS.primary },
  tabText: { color: COLORS.textSecondary, fontWeight: '500' },
  tabTextActive: { color: '#fff', fontWeight: '600' },
  fieldGroup: { marginBottom: 14 },
  label: { fontSize: 14, fontWeight: '600', color: COLORS.text, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    color: COLORS.text,
    backgroundColor: '#F8FAFC',
  },
  passwordWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
  },
  passwordInput: {
    flex: 1,
    padding: 14,
    fontSize: 16,
    color: COLORS.text,
  },
  showBtn: { paddingHorizontal: 14, paddingVertical: 10 },
  showBtnText: { color: COLORS.primary, fontWeight: '600', fontSize: 13 },
  mismatchText: {
    marginTop: 6,
    fontSize: 12,
    color: COLORS.error,
    fontWeight: '500',
  },
  consentBox: {
    marginTop: 4,
    marginBottom: 16,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#99F6E4',
    backgroundColor: '#F0FDFA',
  },
  consentBoxPending: {
    borderColor: COLORS.border,
    backgroundColor: '#F8FAFC',
  },
  checkboxRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: COLORS.primary,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  checkboxChecked: { backgroundColor: COLORS.primary },
  checkmark: { color: '#fff', fontWeight: '700', fontSize: 15 },
  consentText: { flex: 1, fontSize: 13, lineHeight: 19, color: COLORS.text },
  policyLink: { color: COLORS.primary, fontWeight: '700', textDecorationLine: 'underline' },
  errorBox: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  errorText: { color: '#B91C1C', fontSize: 13, fontWeight: '500' },
  primary: {
    backgroundColor: COLORS.primary,
    padding: 16,
    borderRadius: 14,
    alignItems: 'center',
  },
  primaryDisabled: {
    backgroundColor: '#94A3B8',
    opacity: 0.7,
  },
  primaryText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
