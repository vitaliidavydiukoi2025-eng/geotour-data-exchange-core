import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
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
import { useLocationState } from '../context/LocationContext';
import { createTour } from '../services/api';
import BackButton from '../components/BackButton';

type Props = NativeStackScreenProps<RootStackParamList, 'CreateTrip'>;

const CATEGORIES = [
  { key: 'historical', label: 'Історія' },
  { key: 'hiking', label: 'Піші' },
  { key: 'architecture', label: 'Архітектура' },
  { key: 'culture', label: 'Культура' },
  { key: 'nature', label: 'Природа' },
];

export default function CreateTripScreen({ navigation }: Props) {
  const { user, token, updateProfile } = useAuth();
  const { coords } = useLocationState();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [city, setCity] = useState('Львів');
  const [category, setCategory] = useState('historical');
  const [price, setPrice] = useState('400');
  const [durationHours, setDurationHours] = useState('3');
  const [approxArea, setApproxArea] = useState('Центр міста (орієнтовно)');
  const [exactAddress, setExactAddress] = useState('');
  const [instructions, setInstructions] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [switchingRole, setSwitchingRole] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isGuide = user?.role === 'guide';

  const handleBecomeGuide = async () => {
    setError(null);
    setSwitchingRole(true);
    try {
      await updateProfile({ role: 'guide' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не вдалося змінити роль');
    } finally {
      setSwitchingRole(false);
    }
  };

  const handlePublish = async () => {
    setError(null);

    if (!user || !token) {
      navigation.navigate('Auth');
      return;
    }

    if (!isGuide) {
      setError('Публікувати тури можуть лише користувачі з роллю «Гід». Перемкніть роль вище.');
      return;
    }

    if (title.trim().length < 3) {
      setError('Введіть назву туру (мінімум 3 символи).');
      return;
    }
    if (description.trim().length < 5) {
      setError('Додайте короткий опис маршруту (мінімум 5 символів).');
      return;
    }
    if (approxArea.trim().length < 2) {
      setError('Вкажіть публічний орієнтовний район збору.');
      return;
    }
    if (exactAddress.trim().length < 3) {
      setError('Вкажіть закриту точну адресу зустрічі (відкриється після броні).');
      return;
    }

    const parsedPrice = Number(price.replace(',', '.'));
    const parsedDuration = Number(durationHours.replace(',', '.'));
    if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
      setError('Введіть коректну ціну.');
      return;
    }
    if (Number.isNaN(parsedDuration) || parsedDuration <= 0) {
      setError('Введіть коректну тривалість у годинах.');
      return;
    }

    setSubmitting(true);
    try {
      await createTour(
        {
          title: title.trim(),
          description: description.trim(),
          category,
          city: city.trim() || 'Львів',
          duration_hours: parsedDuration,
          price: parsedPrice,
          approx_area_name: approxArea.trim(),
          approx_lat: coords.latitude,
          approx_lon: coords.longitude,
          exact_address: exactAddress.trim(),
          exact_lat: coords.latitude,
          exact_lon: coords.longitude,
          instructions: instructions.trim() || undefined,
        },
        token,
      );

      Alert.alert('Маршрут опубліковано', 'Тур додано до каталогу та розділу «Мої тури».', [
        {
          text: 'OK',
          onPress: () => navigation.navigate('MainTabs', { screen: 'MyTripsTab' }),
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не вдалося опублікувати маршрут');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <BackButton onPress={() => navigation.goBack()} label="Новий маршрут" />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {!user ? (
            <View style={styles.noticeCard}>
              <Text style={styles.noticeTitle}>Потрібна авторизація</Text>
              <Text style={styles.noticeText}>
                Увійдіть в акаунт з роллю Гіда, щоб опублікувати власний маршрут.
              </Text>
              <TouchableOpacity
                style={styles.noticeBtn}
                onPress={() => navigation.navigate('Auth')}
              >
                <Text style={styles.noticeBtnText}>Увійти</Text>
              </TouchableOpacity>
            </View>
          ) : !isGuide ? (
            <View style={styles.noticeCard}>
              <Text style={styles.noticeTitle}>Потрібна роль «Гід»</Text>
              <Text style={styles.noticeText}>
                Зараз ваша роль — Турист. Перемкніть роль на Гіда, щоб публікувати маршрути.
              </Text>
              <TouchableOpacity
                style={styles.noticeBtn}
                onPress={handleBecomeGuide}
                disabled={switchingRole}
              >
                {switchingRole ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={styles.noticeBtnText}>Перемкнути роль на Гіда</Text>
                )}
              </TouchableOpacity>
            </View>
          ) : null}

          <Text style={styles.label}>Назва маршруту</Text>
          <TextInput
            style={styles.input}
            placeholder="Напр.: Вечірня прогулянка дахами Львова"
            placeholderTextColor="#94A3B8"
            value={title}
            onChangeText={setTitle}
            editable={!submitting}
          />

          <Text style={styles.label}>Опис маршруту</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Що побачать учасники, які локації відвідаєте..."
            placeholderTextColor="#94A3B8"
            multiline
            numberOfLines={3}
            value={description}
            onChangeText={setDescription}
            editable={!submitting}
          />

          <Text style={styles.label}>Категорія</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.catRow}
          >
            {CATEGORIES.map(c => (
              <TouchableOpacity
                key={c.key}
                style={[styles.catChip, category === c.key && styles.catChipActive]}
                onPress={() => setCategory(c.key)}
              >
                <Text style={category === c.key ? styles.catTextActive : styles.catText}>
                  {c.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={styles.row2}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Місто</Text>
              <TextInput
                style={styles.input}
                placeholder="Львів"
                placeholderTextColor="#94A3B8"
                value={city}
                onChangeText={setCity}
                editable={!submitting}
              />
            </View>
            <View style={{ width: 96 }}>
              <Text style={styles.label}>Ціна (UAH)</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                value={price}
                onChangeText={setPrice}
                editable={!submitting}
              />
            </View>
            <View style={{ width: 84 }}>
              <Text style={styles.label}>Год</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                value={durationHours}
                onChangeText={setDurationHours}
                editable={!submitting}
              />
            </View>
          </View>

          <View style={styles.geoPublic}>
            <Text style={styles.geoTitle}>1. ПУБЛІЧНА ЛОКАЦІЯ (ОРІЄНТОВНИЙ РАЙОН)</Text>
            <TextInput
              style={styles.innerInput}
              placeholder="Напр.: Площа Ринок (орієнтовно)"
              placeholderTextColor="#94A3B8"
              value={approxArea}
              onChangeText={setApproxArea}
              editable={!submitting}
            />
          </View>

          <View style={styles.geoPrivate}>
            <Text style={styles.geoTitle}>2. ЗАКРИТА АДРЕСА (ВІДКРИЄТЬСЯ ПІСЛЯ БРОНІ)</Text>
            <TextInput
              style={styles.innerInput}
              placeholder="Напр.: м. Львів, вул. Краківська, 5 (біля входу)"
              placeholderTextColor="#94A3B8"
              value={exactAddress}
              onChangeText={setExactAddress}
              editable={!submitting}
            />
            <TextInput
              style={[styles.innerInput, { marginTop: 8 }]}
              placeholder="Інструкції зустрічі (необов’язково)"
              placeholderTextColor="#94A3B8"
              value={instructions}
              onChangeText={setInstructions}
              editable={!submitting}
            />
          </View>

          {error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <TouchableOpacity
            style={[styles.publish, (!isGuide || submitting) && styles.publishDisabled]}
            onPress={handlePublish}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.publishText}>Опублікувати маршрут</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  scrollContent: { padding: 16, paddingBottom: 40 },
  noticeCard: {
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#99F6E4',
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
  },
  noticeTitle: { fontWeight: '700', fontSize: 15, color: COLORS.primaryDark, marginBottom: 4 },
  noticeText: { color: COLORS.textSecondary, fontSize: 13, lineHeight: 19, marginBottom: 12 },
  noticeBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  noticeBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  label: { fontWeight: '600', color: COLORS.text, marginBottom: 6, fontSize: 14 },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 13,
    marginBottom: 14,
    fontSize: 15,
    color: COLORS.text,
    backgroundColor: '#F8FAFC',
  },
  textArea: { minHeight: 78, textAlignVertical: 'top' },
  catRow: { gap: 8, marginBottom: 16 },
  catChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: '#fff',
  },
  catChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  catText: { color: COLORS.textSecondary, fontSize: 13, fontWeight: '500' },
  catTextActive: { color: '#fff', fontSize: 13, fontWeight: '700' },
  row2: { flexDirection: 'row', gap: 10 },
  geoPublic: {
    backgroundColor: '#ECFDF5',
    padding: 14,
    borderRadius: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  geoPrivate: {
    backgroundColor: '#FFFBEB',
    padding: 14,
    borderRadius: 14,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  geoTitle: { fontWeight: '700', fontSize: 12, color: COLORS.text, marginBottom: 8 },
  innerInput: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 11,
    fontSize: 14,
    color: COLORS.text,
  },
  errorBox: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  errorText: { color: '#B91C1C', fontSize: 13 },
  publish: { backgroundColor: COLORS.primary, padding: 16, borderRadius: 14, alignItems: 'center' },
  publishDisabled: { opacity: 0.65 },
  publishText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
