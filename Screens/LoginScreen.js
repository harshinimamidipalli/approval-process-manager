// screens/LoginScreen.js
import React, { useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from "react-native";
import { supabase } from "../supabase";

export default function LoginScreen({ navigation }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedPassword = password.trim();

    if (!trimmedEmail || !trimmedPassword) {
      Alert.alert("Missing info", "Please enter email and password.");
      return;
    }

    setLoading(true);
    try {
      // 1) Sign in with Supabase Auth
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password: trimmedPassword,
      });

      if (signInError) {
        const msg = signInError.message?.toLowerCase() || "";
        let friendly =
          msg.includes("invalid") || msg.includes("credentials")
            ? "Invalid email or password."
            : msg.includes("not found")
            ? "No account found for this email."
            : signInError.message;
        setLoading(false);
        Alert.alert("Login failed", friendly);
        return;
      }

      // 2) Fetch role from public.users
      const { data: userRow, error: roleError } = await supabase
        .from("users")
        .select("role")
        .eq("email", trimmedEmail)
        .single();

      if (roleError) {
        setLoading(false);
        Alert.alert("Role error", "No role record found for this user.");
        return;
      }

      const role = userRow?.role;
      // Allowed routes must exist in your navigator:
      // "Requester", "Authorizer", "Approver", "Proprietor", "Coordinator"
      if (!role) {
        setLoading(false);
        Alert.alert("Access issue", "No role assigned to this user.");
        return;
      }

      // 3) Navigate to the correct dashboard
      navigation.replace(role);
    } catch (e) {
      setLoading(false);
      Alert.alert("Unexpected error", String(e?.message || e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Login</Text>

      <TextInput
        style={styles.input}
        placeholder="Email"
        placeholderTextColor="#aaa"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
        editable={!loading}
      />
      <TextInput
        style={styles.input}
        placeholder="Password"
        placeholderTextColor="#aaa"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
        editable={!loading}
      />

      <TouchableOpacity
        style={[styles.button, loading && { opacity: 0.7 }]}
        onPress={handleLogin}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Login</Text>
        )}
      </TouchableOpacity>

      {/* Signup removed intentionally to make app login-only */}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#4D8462",
    padding: 20,
  },
  title: { fontSize: 28, color: "white", marginBottom: 20 },
  input: {
    width: "80%",
    backgroundColor: "white",
    padding: 12,
    marginVertical: 8,
    borderRadius: 6,
  },
  button: {
    backgroundColor: "#2E5C41",
    padding: 12,
    marginTop: 20,
    borderRadius: 6,
    width: "80%",
    alignItems: "center",
  },
  buttonText: { color: "white", fontSize: 18, fontWeight: "600" },
});
