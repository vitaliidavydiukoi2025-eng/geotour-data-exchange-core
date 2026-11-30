import React, { useState } from 'react';
import {
  ActivityIndicator,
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

type Props = NativeStackScreenProps<RootStackParamList, 'ProfileSetup'>;

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'GT';
  return parts
    .slice(0, 2)
    .map(p => p[0]?.toUpperCase() ?? '')
    .join('');
}

export default function ProfileSetupScreen({ navigation }: Props) {
  const { user, updateProfile } = useAuth();

  const [fullName, setFullName] = useState(user?.full_name ?? '');
  const [nickname, setNickname] = useState(user?.nickname ?? '');
  const [role, setRole] = useState<'tourist' | 'guide'>(
    user?.role === 'guide' ? 'guide' : 'tourist',
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFinish = async () => {
    setError(null);
    if (!fullName.trim()) {
      setError('Введіть ім’я та прізвище.');
      return;
    }

    setSaving(true);
    try {
      await updateProfile({
        full_name: fullName.trim(),
        nickname: nickname.trim() || undefined,
        role,
      });
      navigation.reset({
        index: 0,
        routes: [{ name: 'MainTabs', params: { screen: 'CatalogTab' } }],
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не вдалося зберегти профіль');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <BackButton onPress={() => navigation.goBack()} />
          <Text style={styles.step}>Крок 2 з 2</Text>
        </View>

        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{getInitials(fullName || user?.email || 'GT')}</Text>
        </View>
        <Text style={styles.emailLabel}>{user?.email}</Text>

        <Text style={styles.label}>Ім’я та прізвище</Text>
        <TextInput
          style={styles.input}
          placeholder="Олександр Кравченко"
          placeholderTextColor="#94A3B8"
          value={fullName}
          onChangeText={setFullName}
          editable={!saving}
        />

        <Text style={styles.label}>Унікальний @нікнейм (необов’язково)</Text>
        <TextInput
          style={styles.input}
          placeholder="@oleksandr_lviv"
          placeholderTextColor="#94A3B8"
          autoCapitalize="none"
          autoCorrect={false}
          value={nickname}
          onChangeText={setNickname}
          editable={!saving}
        />

        <Text style={styles.label}>Основна роль</Text>
        <View style={styles.roles}>
          <TouchableOpacity
            style={[styles.role, role === 'tourist' && styles.roleActive]}
            onPress={() => setRole('tourist')}
            disabled={saving}
          >
            <Text style={styles.roleTitle}>Турист</Text>
            <Text style={styles.roleSub}>Пошук і попутники</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.role, role === 'guide' && styles.roleActive]}
            onPress={() => setRole('guide')}
            disabled={saving}
          >
            <Text style={styles.roleTitle}>Гід</Text>
            <Text style={styles.roleSub}>Авторські тури</Text>
          </TouchableOpacity>
        </View>

        {error && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <TouchableOpacity style={styles.finish} onPress={handleFinish} disabled={saving}>
          {saving ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.finishText}>Завершити реєстрацію →</Text>
          )}
        </TouchableOpacity>
        <Text style={styles.note}>Змінити роль або видалити дані можна у профілі в будь-який момент</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  scrollContent: { padding: 20, paddingBottom: 36 },
  header: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  back: { color: COLORS.primary, fontSize: 16 },
  step: { color: COLORS.textSecondary },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#CCFBF1',
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  avatarText: { fontSize: 24, fontWeight: '700', color: COLORS.primary },
  emailLabel: { textAlign: 'center', color: COLORS.textSecondary, marginBottom: 20, fontSize: 14 },
  label: { fontWeight: '600', color: COLORS.text, marginTop: 12, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    color: COLORS.text,
    backgroundColor: '#F8FAFC',
  },
  roles: { flexDirection: 'row', gap: 12, marginTop: 8 },
  role: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
  },
  roleActive: { borderColor: COLORS.primary, backgroundColor: '#F0FDFA', borderWidth: 2 },
  roleTitle: { fontWeight: '700', color: COLORS.text },
  roleSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  errorBox: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 12,
    padding: 12,
    marginTop: 16,
  },
  errorText: { color: '#B91C1C', fontSize: 13 },
  finish: {
    backgroundColor: COLORS.primary,
    padding: 16,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 24,
  },
  finishText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  note: { textAlign: 'center', color: COLORS.textSecondary, marginTop: 10, fontSize: 12 },
});
