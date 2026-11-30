import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/RootNavigator';
import { COLORS } from '../constants/theme';
import { PRIVACY_POLICY_META, PRIVACY_POLICY_SECTIONS } from '../constants/privacyPolicy';
import BackButton from '../components/BackButton';

type Props = NativeStackScreenProps<RootStackParamList, 'PrivacyPolicy'>;

export default function PrivacyPolicyScreen({ navigation }: Props) {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <BackButton onPress={() => navigation.goBack()} label="Політика конфіденційності" />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>{PRIVACY_POLICY_META.title}</Text>
        <Text style={styles.meta}>
          Дата набрання чинності: {PRIVACY_POLICY_META.effectiveDate} • Версія:{' '}
          {PRIVACY_POLICY_META.version}
        </Text>

        {PRIVACY_POLICY_SECTIONS.map(section => (
          <View key={section.number} style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>
              {section.number}. {section.title}
            </Text>
            {section.paragraphs.map((paragraph, index) => (
              <Text key={index} style={styles.paragraph}>
                {paragraph}
              </Text>
            ))}
          </View>
        ))}

        <TouchableOpacity style={styles.doneBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.doneBtnText}>Ознайомлено</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  back: { color: COLORS.primary, fontSize: 16, fontWeight: '600' },
  versionBadge: {
    backgroundColor: '#CCFBF1',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  versionText: { color: COLORS.primaryDark, fontSize: 12, fontWeight: '700' },
  content: { padding: 16, paddingBottom: 40 },
  heroBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#CCFBF1',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    marginBottom: 10,
  },
  heroBadgeText: { color: COLORS.primaryDark, fontSize: 12, fontWeight: '700' },
  title: { fontSize: 19, fontWeight: '700', color: COLORS.text, lineHeight: 26, marginBottom: 8 },
  meta: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 16 },
  sectionCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: COLORS.primaryDark, marginBottom: 8 },
  paragraph: { fontSize: 14, color: '#334155', lineHeight: 21, marginBottom: 8 },
  doneBtn: {
    marginTop: 8,
    backgroundColor: COLORS.primary,
    padding: 16,
    borderRadius: 14,
    alignItems: 'center',
  },
  doneBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
