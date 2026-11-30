import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/RootNavigator';
import { COLORS } from '../constants/theme';
import BackButton from '../components/BackButton';

type Props = NativeStackScreenProps<RootStackParamList, 'AddPeople'>;

const MOCK_USERS = [
  { id: '1', name: 'Андрій Коваленко', nick: '@andriy_liv', added: true },
  { id: '2', name: 'Марія Савчук', nick: '@maria_lviv', added: false },
  { id: '3', name: 'Тарас Бойко', nick: '@taras_ua', added: false },
];

export default function AddPeopleScreen({ navigation }: Props) {
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState(MOCK_USERS);

  const toggle = (id: string) => {
    setUsers(users.map(u => u.id === id ? { ...u, added: !u.added } : u));
  };

  const addedCount = users.filter(u => u.added).length;
  const normalizedQuery = query.trim().toLowerCase();
  const filteredUsers = normalizedQuery
    ? users.filter(
        u =>
          u.name.toLowerCase().includes(normalizedQuery) ||
          u.nick.toLowerCase().includes(normalizedQuery),
      )
    : users;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <BackButton onPress={() => navigation.goBack()} label="Додати людей" />
      </View>

      <Text style={styles.hint}>Знаходьте друзів за @нікнеймом — додані учасники отримають доступ до закритої точки збору.</Text>

      <View style={styles.searchRow}>
        <TextInput style={styles.input} placeholder="Введіть ім’я або @нікнейм..." value={query} onChangeText={setQuery} />
        <TouchableOpacity style={styles.addSmall}><Text style={styles.addSmallText}>Додати</Text></TouchableOpacity>
      </View>

      <FlatList
        data={filteredUsers}
        keyExtractor={i => i.id}
        renderItem={({ item }) => (
          <View style={styles.user}>
            <View style={styles.avatar}><Text>{item.name.split(' ').map(n => n[0]).join('')}</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.nick}>{item.nick}</Text>
            </View>
            <TouchableOpacity style={[styles.addBtn, item.added && styles.added]} onPress={() => toggle(item.id)}>
              <Text style={item.added ? styles.addedText : styles.addBtnText}>{item.added ? '✓ Додано' : '+ Додати'}</Text>
            </TouchableOpacity>
          </View>
        )}
      />

      <TouchableOpacity style={styles.save} onPress={() => navigation.goBack()}>
        <Text style={styles.saveText}>Зберегти учасників ({addedCount}) →</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  back: { color: COLORS.primary },
  badge: { backgroundColor: '#EDE9FE', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  badgeText: { color: COLORS.secondary, fontSize: 12 },
  hint: { color: COLORS.textSecondary, marginBottom: 16, fontSize: 14 },
  searchRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  input: { flex: 1, borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, padding: 12 },
  addSmall: { backgroundColor: COLORS.primary, paddingHorizontal: 16, justifyContent: 'center', borderRadius: 12 },
  addSmallText: { color: '#fff', fontWeight: '600' },
  user: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, gap: 12 },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' },
  name: { fontWeight: '600' },
  nick: { color: COLORS.textSecondary, fontSize: 13 },
  addBtn: { borderWidth: 1, borderColor: COLORS.primary, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  added: { backgroundColor: COLORS.primary },
  addBtnText: { color: COLORS.primary, fontWeight: '600' },
  addedText: { color: '#fff', fontWeight: '600' },
  save: { backgroundColor: COLORS.primary, padding: 16, borderRadius: 14, alignItems: 'center', marginTop: 8 },
  saveText: { color: '#fff', fontWeight: '700' },
});
