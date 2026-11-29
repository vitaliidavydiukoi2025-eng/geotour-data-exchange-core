import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/RootNavigator';
import { COLORS } from '../constants/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'ProfilePrivacy'>;

export default function ProfilePrivacyScreen({ navigation }: Props) {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.back}>← Профіль • Приватність</Text>
        </TouchableOpacity>
        <View style={styles.badge}><Text style={styles.badgeText}>Захист даних</Text></View>
      </View>

      <View style={styles.profile}>
        <View style={styles.avatar}><Text style={styles.avatarText}>OK</Text></View>
        <View>
          <Text style={styles.name}>Олександр Кравченко</Text>
          <Text style={styles.nick}>@oleksandr_liv</Text>
        </View>
      </View>

      <View style={styles.row}>
        <View>
          <Text style={styles.rowTitle}>Поточна роль</Text>
          <Text style={styles.rowSub}>Турист (можна стати Гідом)</Text>
        </View>
        <TouchableOpacity style={styles.switch}><Text style={styles.switchText}>Перемкнути</Text></TouchableOpacity>
      </View>

      <View style={styles.row}>
        <View>
          <Text style={styles.rowTitle}>Доступ до геолокації</Text>
          <Text style={styles.rowSub}>Увімкнено • В оперативній пам’яті</Text>
        </View>
        <TouchableOpacity style={styles.disable} onPress={() => navigation.navigate('ManualCity')}>
          <Text style={styles.disableText}>Вимкнути</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.policy}>
        <Text style={styles.policyTitle}>Політика захисту координат GeoTour:</Text>
        <Text>• Сирі GPS-координати не зберігаються в БД.</Text>
        <Text>• EXIF-геомітки очищуються автоматично.</Text>
        <Text>• Точка збору відкривається після підтвердження.</Text>
      </View>

      <View style={styles.danger}>
        <Text style={styles.dangerTitle}>Керування історією пошуку</Text>
        <TouchableOpacity style={styles.delete}>
          <Text style={styles.deleteText}>Видалити історію моїх геопошуків</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  back: { color: COLORS.primary },
  badge: { backgroundColor: '#DBEAFE', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  badgeText: { color: '#1E40AF', fontSize: 12 },
  profile: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 24 },
  avatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#CCFBF1', alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontWeight: '700', color: COLORS.primary },
  name: { fontSize: 18, fontWeight: '700' },
  nick: { color: COLORS.textSecondary },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16, borderBottomWidth: 1, borderColor: COLORS.border },
  rowTitle: { fontWeight: '600' },
  rowSub: { color: COLORS.textSecondary, fontSize: 13 },
  switch: { borderWidth: 1, borderColor: COLORS.primary, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  switchText: { color: COLORS.primary },
  disable: { backgroundColor: COLORS.primary, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  disableText: { color: '#fff' },
  policy: { backgroundColor: '#F0FDFA', padding: 14, borderRadius: 12, marginTop: 20 },
  policyTitle: { fontWeight: '600', marginBottom: 6 },
  danger: { marginTop: 24, backgroundColor: '#FEF2F2', padding: 14, borderRadius: 12 },
  dangerTitle: { fontWeight: '600', marginBottom: 10, color: '#991B1B' },
  delete: { borderWidth: 1, borderColor: '#FCA5A5', padding: 12, borderRadius: 10, alignItems: 'center', backgroundColor: '#fff' },
  deleteText: { color: '#DC2626', fontWeight: '600' },
});
