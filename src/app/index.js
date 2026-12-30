import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, TextInput, StyleSheet, TouchableOpacity, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import PrimaryButton from '../components/PrimaryButton';
import Loading from '../components/Loading';
import { colors } from '../theme';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

export default function LoginScreen() {
  const router = useRouter();
  const { session, loading } = useAuth();
  const registering = useRef(false); // true while we create an account and sign out again

  const [mode, setMode] = useState('login'); // 'login' or 'register'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);

  const isRegister = mode === 'register';

  // already signed in (or just logged in): go to the Groups screen
  useEffect(() => {
    if (!loading && session && !registering.current) {
      router.replace('/groups');
    }
  }, [loading, session]);

  const handleSubmit = async () => {
    if (busy) return;
    setSuccess('');
    if (isRegister && !name.trim()) return setError('Please enter your name.');
    if (!email.trim() || !password) return setError('Please enter email and password.');

    // email must look like something@gmail.com
    const gmailPattern = /^[A-Za-z0-9._%+-]+@gmail\.com$/;
    const cleanEmail = email.trim().toLowerCase();
    if (!gmailPattern.test(cleanEmail)) {
      return setError('Email must be a valid @gmail.com address.');
    }
    if (password.length < 6) return setError('Password must be at least 6 characters.');

    setError('');
    setBusy(true);

    if (isRegister) {
      registering.current = true;
      const { error: signUpError } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: { data: { name: name.trim() } }, // the trigger copies this into profiles
      });
      await supabase.auth.signOut(); // make the user log in after registering
      registering.current = false;
      setBusy(false);
      if (signUpError) return setError(signUpError.message);
      setMode('login');
      setName('');
      setPassword('');
      setSuccess('Account created successfully. Please log in.');
      return;
    }

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });
    setBusy(false);
    if (signInError) setError(signInError.message);
    // on success the useEffect above moves to /groups
  };

  const switchMode = () => {
    setError('');
    setSuccess('');
    setMode(isRegister ? 'login' : 'register');
  };

  if (loading) return <Loading />;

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
          placeholder="Email (example@gmail.com)"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />
        <TextInput
          style={styles.input}
          placeholder="Password (min 6 characters)"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        {!!success && <Text style={styles.success}>{success}</Text>}
        {!!error && <Text style={styles.error}>{error}</Text>}

        <PrimaryButton
          title={busy ? 'Please wait…' : isRegister ? 'Register' : 'Login'}
          onPress={handleSubmit}
        />

        <TouchableOpacity onPress={switchMode}>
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
  success: { color: colors.green, marginBottom: 12, fontWeight: '600' },
  switch: { textAlign: 'center', color: colors.primary, marginTop: 20, fontWeight: '600' },
});