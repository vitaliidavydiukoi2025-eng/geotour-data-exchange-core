import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/RootNavigator';
import { COLORS } from '../constants/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Start'>;

export default function StartScreen({ navigation }: Props) {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.logo}>GeoTour</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Auth')}>
          <Text style={styles.login}>Увійти</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.hero}>
        <View style={styles.circle}>
          <View style={styles.dot} />
        </View>
        <Text style={styles.title}>Подорожуй з гідом або знаходь попутників поруч</Text>
        <Text style={styles.subtitle}>
          Перевірені маршрути та спільні поїздки без зайвих посередників із захистом вашої геолокації.
        </Text>
      </View>

      <View style={styles.buttons}>
        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={() => navigation.navigate('ConsentGps')}
        >
          <Text style={styles.primaryText}>Показати поруч →</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.secondaryBtn}
          onPress={() => navigation.navigate('ManualCity')}
        >
          <Text style={styles.secondaryText}>Обрати місто без геолокації</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', padding: 20, alignItems: 'center' },
  logo: { fontSize: 22, fontWeight: '700', color: COLORS.primary },
  login: { color: COLORS.textSecondary, fontSize: 16 },
  hero: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  circle: {
    width: 180, height: 180, borderRadius: 90, borderWidth: 2,
    borderColor: COLORS.primary, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', marginBottom: 32,
  },
  dot: { width: 24, height: 24, borderRadius: 12, backgroundColor: COLORS.primary },
  title: { fontSize: 26, fontWeight: '700', textAlign: 'center', color: COLORS.text, marginBottom: 12 },
  subtitle: { fontSize: 15, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 22 },
  buttons: { padding: 24, gap: 12 },
  primaryBtn: { backgroundColor: COLORS.primary, padding: 16, borderRadius: 14, alignItems: 'center' },
  primaryText: { color: '#fff', fontSize: 17, fontWeight: '600' },
  secondaryBtn: { backgroundColor: '#fff', padding: 16, borderRadius: 14, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border },
  secondaryText: { color: COLORS.text, fontSize: 16 },
});
