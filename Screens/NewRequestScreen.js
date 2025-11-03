// screens/NewRequestScreen.js
import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from "react-native";
import { supabase } from "../supabase";

export default function NewRequestScreen({ navigation }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Decide initial stage based on the creator's role
  const computeInitialStage = useCallback((role) => {
    switch (role) {
      case "Requester":
        return "Authorizer";
      case "Authorizer":
        return "Approver";
      case "Approver":
        return "Proprietor"; // <- per your new flow
      default:
        return "Coordinator"; // safe fallback
    }
  }, []);

  const handleSubmit = async () => {
    const t = title.trim();
    const d = description.trim();

    if (!t) {
      Alert.alert("Validation", "Please enter a title.");
      return;
    }

    setSubmitting(true);
    try {
      // Who am I?
      const { data: authData, error: authErr } = await supabase.auth.getUser();
      if (authErr || !authData?.user?.email) {
        throw new Error(authErr?.message || "User not logged in");
      }
      const email = authData.user.email;

      // What is my application role?
      const { data: userRow, error: roleErr } = await supabase
        .from("users")
        .select("role")
        .eq("email", email)
        .single();

      if (roleErr || !userRow?.role) {
        throw new Error("Your role is not set in the users table.");
      }

      const role = userRow.role;
      const initialStage = computeInitialStage(role);

      // Insert request
      const { error: insertErr } = await supabase.from("requests").insert([
        {
          title: t,
          description: d,
          status: "Pending",          // global state starts as Pending
          current_stage: initialStage, // stage routed by role
          created_by: email,
          created_by_role: role,
          // optional stage columns exist but start empty:
          // authorizer_status: null,
          // approver_status: null,
          // proprietor_status: null,
          // coordinator_status: null,
        },
      ]);

      if (insertErr) throw insertErr;

      Alert.alert("Success", "Request created!");
      navigation.goBack();
    } catch (e) {
      Alert.alert("Error", String(e?.message || e));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Raise a New Request</Text>

      <TextInput
        style={styles.input}
        placeholder="Title"
        value={title}
        onChangeText={setTitle}
        editable={!submitting}
      />
      <TextInput
        style={[styles.input, { minHeight: 80 }]}
        placeholder="Description"
        value={description}
        onChangeText={setDescription}
        multiline
        editable={!submitting}
      />

      <TouchableOpacity
        style={[styles.button, submitting && { opacity: 0.7 }]}
        onPress={handleSubmit}
        disabled={submitting}
      >
        {submitting ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Submit</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", padding: 20, backgroundColor: "#4D8462" },
  title: { fontSize: 26, color: "white", marginBottom: 20, textAlign: "center" },
  input: { backgroundColor: "white", padding: 12, borderRadius: 6, marginVertical: 10 },
  button: {
    backgroundColor: "#2E5C41",
    padding: 15,
    borderRadius: 6,
    marginTop: 20,
    alignItems: "center",
  },
  buttonText: { color: "white", fontSize: 18, fontWeight: "600" },
});
