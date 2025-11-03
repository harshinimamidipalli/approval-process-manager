// screens/CoordinatorScreen.js
import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  Alert,
} from "react-native";
import { supabase } from "../supabase";
import { useFocusEffect } from "@react-navigation/native";

export default function CoordinatorScreen() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    setError(null);

    const { data, error } = await supabase
      .from("requests")
      .select("*")
      .eq("current_stage", "Coordinator") // ✅ only actionable for Coordinator
      .order("created_at", { ascending: false });

    if (error) setError(error.message);
    else setRequests(data ?? []);

    setLoading(false);
  }, []);

  // Refetch on screen focus
  useFocusEffect(
    useCallback(() => {
      fetchRequests();
    }, [fetchRequests])
  );

  const markComplete = async (item) => {
    const { error } = await supabase
      .from("requests")
      .update({
        coordinator_status: "Completed",
        status: "Completed",
        current_stage: "Closed",
      })
      .eq("id", item.id);

    if (error) {
      Alert.alert("Error", error.message);
      return;
    }
    // Remove from current list so it disappears immediately
    setRequests((prev) => prev.filter((r) => r.id !== item.id));
  };

  const renderActionable = ({ item }) => (
    <View style={styles.card}>
     <Text style={styles.cardTitle}>{item.title}</Text>
     <Text style={styles.metaText}>Created By: {item.created_by}</Text>
<Text style={styles.metaText}>Role: {item.created_by_role}</Text>

      <Text>{item.description}</Text>
      <Text>Status: {item.status}</Text>


      <TouchableOpacity
        style={[styles.actionButton, { backgroundColor: "#2E5C41", marginTop: 10 }]}
        onPress={() => markComplete(item)}
      >
        <Text style={styles.actionText}>Mark Complete</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Coordinator Dashboard</Text>

      {loading ? (
        <ActivityIndicator style={{ marginTop: 20 }} />
      ) : error ? (
        <Text style={styles.noRequests}>{error}</Text>
      ) : (
        <>
          <Text style={styles.sectionHeader}>Pending Executions</Text>
          <FlatList
            data={requests}
            keyExtractor={(item) => String(item.id)}
            renderItem={renderActionable}
            ListEmptyComponent={
              <Text style={styles.noRequests}>No requests to be executed</Text>
            }
            contentContainerStyle={{ paddingBottom: 100 }}
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: "#f2f2f2", marginTop: 60 },
  title: { fontSize: 24, fontWeight: "700", marginBottom: 10, color: "#333" },
  sectionHeader: { fontSize: 20, fontWeight: "600", marginVertical: 10, color: "#333" },
  card: {
    backgroundColor: "white",
    padding: 15,
    marginVertical: 8,
    borderRadius: 8,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 3,
  },
  reqTitle: { fontSize: 18, fontWeight: "600", color: "#333" },
  noRequests: { textAlign: "center", marginTop: 10, color: "#555" },
  metaText: { fontSize: 14, color: "#666", marginTop: 2 },
  actionButton: {
    flex: 1,
    padding: 10,
    borderRadius: 6,
    alignItems: "center",
  },
  actionText: { color: "white", fontWeight: "600" },
});
