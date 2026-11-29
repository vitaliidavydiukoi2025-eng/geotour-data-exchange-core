import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/RootNavigator';
import { COLORS } from '../constants/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'ConsentGps'>;

export default function ConsentGpsScreen({ navigation }: Props) {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.back}>← Назад</Text>
        </TouchableOpacity>
        <Text style={styles.step}>Крок геолокації</Text>
      </View>

      <View style={styles.content}>
        <Text style={styles.title}>Знайти маршрути та попутників поруч?</Text>
        <Text style={styles.desc}>
          Координати обробляються лише в оперативній пам’яті для пошуку поїздок у радіусі 5–25 км і не зберігаються в базі даних.
        </Text>
        <View style={styles.note}>
          <Text style={styles.noteText}>Ви можете відкликати доступ у профілі або задати місто старту вручну.</Text>
        </View>
      </View>

      <View style={styles.buttons}>
        <TouchableOpacity style={styles.primary} onPress={() => navigation.replace('CatalogList')}>
          <Text style={styles.primaryText}>Надати доступ до геопозиції</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.secondary} onPress={() => navigation.navigate('ManualCity')}>
          <Text style={styles.secondaryText}>Обрати місто старту вручну</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', padding: 16, alignItems: 'center' },
  back: { fontSize: 16, color: COLORS.primary },
  step: { fontSize: 14, color: COLORS.textSecondary },
  content: { flex: 1, padding: 24, justifyContent: 'center' },
  title: { fontSize: 24, fontWeight: '700', color: COLORS.text, marginBottom: 16 },
  desc: { fontSize: 15, color: COLORS.textSecondary, lineHeight: 22, marginBottom: 20 },
  note: { backgroundColor: '#ECFDF5', padding: 14, borderRadius: 12 },
  noteText: { color: COLORS.primaryDark, fontSize: 14 },
  buttons: { padding: 24, gap: 12 },
  primary: { backgroundColor: COLORS.primary, padding: 16, borderRadius: 14, alignItems: 'center' },
  primaryText: { color: '#fff', fontWeight: '600', fontSize: 16 },
  secondary: { padding: 16, borderRadius: 14, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border, backgroundColor: '#fff' },
  secondaryText: { color: COLORS.text, fontSize: 16 },
});
