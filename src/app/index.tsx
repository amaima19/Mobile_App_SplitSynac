import React, { useState } from 'react';
import {
  View, Text, TextInput, StyleSheet, TouchableOpacity, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import PrimaryButton from '../components/PrimaryButton';
import { colors } from '../theme';

export default function LoginScreen() {
  const router = useRouter();
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const isRegister = mode === 'register';

  const handleSubmit = () => {
    if (isRegister && !name.trim()) return setError('Please enter your name.');
    if (!email.trim() || !password) return setError('Please enter email and password.');
    setError('');
    // Static version: no real authentication yet (Firebase Auth comes later)
    router.replace('/groups');
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Text style={styles.logo}>SplitSync</Text>
        <Text style={styles.tagline}>Share expenses, settle up easily</Text>

        {isRegister && (
          <TextInput
            style={styles.input}
            placeholder="Full name"
            value={name}
            onChangeText={setName}
          />
        )}
        <TextInput
          style={styles.input}
          placeholder="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />
        <TextInput
          style={styles.input}
          placeholder="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        {!!error && <Text style={styles.error}>{error}</Text>}

        <PrimaryButton title={isRegister ? 'Register' : 'Login'} onPress={handleSubmit} />

        <TouchableOpacity
          onPress={() => {
            setError('');
            setMode(isRegister ? 'login' : 'register');
          }}
        >
          <Text style={styles.switch}>
            {isRegister ? 'Already have an account? Login' : "Don't have an account? Register"}
          </Text>
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { flex: 1, justifyContent: 'center', padding: 24 },
  logo: { fontSize: 36, fontWeight: '800', color: colors.primary, textAlign: 'center' },
  tagline: { textAlign: 'center', color: colors.muted, marginBottom: 32, marginTop: 4 },
  input: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 14,
    fontSize: 16,
    marginBottom: 12,
  },
  error: { color: colors.red, marginBottom: 12 },
  switch: { textAlign: 'center', color: colors.primary, marginTop: 20, fontWeight: '600' },
});