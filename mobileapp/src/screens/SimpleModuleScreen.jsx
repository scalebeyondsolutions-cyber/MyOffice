import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function SimpleModuleScreen({ route }) {
  const title = route?.params?.title || 'Module';
  const icon = route?.params?.icon || 'construct-outline';
  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Ionicons name={icon} size={42} color="#4f46e5" />
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>
          This module is ready for integration. Use the menu to navigate to other sections.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6fa', justifyContent: 'center', padding: 20 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e5e9f2',
  },
  title: { fontSize: 18, fontWeight: '700', color: '#0f172a', marginTop: 12 },
  subtitle: { fontSize: 13.5, color: '#64748b', textAlign: 'center', marginTop: 8 },
});
