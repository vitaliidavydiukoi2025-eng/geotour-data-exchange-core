import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/RootNavigator';
import { COLORS } from '../constants/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'CatalogMap'>;

export default function CatalogMapScreen({ navigation }: Props) {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.location}>📍 Львів (Карта)</Text>
        <View style={styles.tabs}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.tab}>Список</Text>
          </TouchableOpacity>
          <Text style={[styles.tab, styles.tabActive]}>Карта</Text>
        </View>
      </View>

      <View style={styles.mapPlaceholder}>
        <View style={styles.radiusCircle}>
          <View style={styles.centerDot} />
        </View>
        <Text style={styles.mapLabel}>1.5 км • Закопане</Text>
        <Text style={styles.mapLabel2}>2.1 км • Синевир</Text>
      </View>

      <View style={styles.bottomCard}>
        <Text style={styles.cardTitle}>Вихідні на Синевир та Шипіт</Text>
        <Text style={styles.cardSub}>Орієнтовна зона старту: район Стрийського автовокзалу (500 м)</Text>
        <TouchableOpacity style={styles.btn} onPress={() => navigation.navigate('TourDetailsBefore')}>
          <Text style={styles.btnText}>Відкрити спільну поїздку →</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#E0F2FE' },
  header: { padding: 16, flexDirection: 'row', justifyContent: 'space-between', backgroundColor: '#fff' },
  location: { fontWeight: '600' },
  tabs: { flexDirection: 'row', gap: 12 },
  tab: { color: COLORS.textSecondary },
  tabActive: { color: COLORS.primary, fontWeight: '700' },
  mapPlaceholder: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  radiusCircle: {
    width: 220, height: 220, borderRadius: 110, borderWidth: 3,
    borderColor: COLORS.primary, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center',
  },
  centerDot: { width: 20, height: 20, borderRadius: 10, backgroundColor: COLORS.primary },
  mapLabel: { marginTop: 16, backgroundColor: '#fff', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, overflow: 'hidden' },
  mapLabel2: { marginTop: 8, backgroundColor: '#fff', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, overflow: 'hidden' },
  bottomCard: { backgroundColor: '#fff', padding: 20, borderTopLeftRadius: 20, borderTopRightRadius: 20 },
  cardTitle: { fontSize: 17, fontWeight: '700', marginBottom: 4 },
  cardSub: { color: COLORS.textSecondary, marginBottom: 16 },
  btn: { backgroundColor: COLORS.secondary, padding: 16, borderRadius: 14, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '600' },
});
