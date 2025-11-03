import React, { useState, useCallback, useEffect, useRef } from "react";
import {
  View, Text, TouchableOpacity, StyleSheet, FlatList,
  ActivityIndicator, Alert,
} from "react-native";
import { supabase } from "../supabase";
import { useFocusEffect, useNavigation } from "@react-navigation/native";

export default function RequesterScreen() {
  const navigation = useNavigation();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const channelRef = useRef(null);

  const fetchByEmail = useCallback(async (email) => {
    if (!email) return;
    const { data, error } = await supabase
      .from("requests")
      .select("*")
      .eq("created_by", email)
      .order("created_at", { ascending: false });
    if (!error) setRequests(data ?? []);
    setLoading(false);
  }, []);

  const subscribeRealtime = useCallback((email) => {
    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
      channelRef.current = null;
    }
    if (!email) return;

    channelRef.current = supabase
      .channel("requester_rt")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "requests" },
        ({ eventType, new: n, old: o }) => {
          if (eventType === "INSERT" && n?.created_by === email) {
            setRequests((prev) => (prev.some((r) => r.id === n.id) ? prev : [n, ...prev]));
          } else if (eventType === "UPDATE" && n?.created_by === email) {
            setRequests((prev) => prev.map((r) => (r.id === n.id ? n : r)));
          } else if (eventType === "DELETE" && o?.created_by === email) {
            setRequests((prev) => prev.filter((r) => r.id !== o.id));
          }
        }
      )
      .subscribe();
  }, []);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      (async () => {
        setLoading(true);
        const { data } = await supabase.auth.getUser();
        const email = data?.user?.email || null;
        if (!alive) return;
        await fetchByEmail(email);
        subscribeRealtime(email);
      })();
      return () => { alive = false; };
    }, [fetchByEmail, subscribeRealtime])
  );

  useEffect(() => {
    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
    };
  }, []);

  const handleDelete = async (id) => {
    Alert.alert("Delete Request", "Delete this request?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete", style: "destructive",
        onPress: async () => {
          const { error } = await supabase.from("requests").delete().eq("id", id);
          if (error) return Alert.alert("Error", error.message);
          setRequests((prev) => prev.filter((r) => r.id !== id));
        },
      },
    ]);
  };
  const getDisplayStatus = (item) => {
    // terminal states first
    if (item.status === "Rejected") return "Rejected";
    if (item.status === "Completed") return "Completed";
  
    // in-flight states based on stage progress
    if (item.current_stage === "Authorizer") return "Pending (with Authorizer)";
    if (item.current_stage === "Approver" && item.authorizer_status === "Approved")
      return "Approved by Authorizer";
    if (item.current_stage === "Coordinator" && item.approver_status === "Approved")
      return "Approved by Approver";
  
    // fallback
    return item.status || "Pending";
  };
  
  const renderItem = ({ item }) => (
    <View style={styles.card}>
      <TouchableOpacity
        onPress={() =>
          navigation.navigate("RequestDetails", { request: item, role: "Requester" })
        }
      >
        <Text style={styles.reqTitle}>{item.title}</Text>
        <Text>Created By: {item.created_by}</Text>
        <Text>Role: {item.created_by_role}</Text>
        <Text>Status: {getDisplayStatus ? getDisplayStatus(item) : item.status}</Text>
        <Text>Stage: {item.current_stage}</Text>

      </TouchableOpacity>
  
      <TouchableOpacity style={styles.deleteButton} onPress={() => handleDelete(item.id)}>
        <Text style={styles.deleteText}>Delete</Text>
      </TouchableOpacity>
    </View>
  );  

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Requester Dashboard</Text>

      {loading ? (
        <ActivityIndicator style={{ marginTop: 20 }} />
      ) : (
        <FlatList
          data={requests}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderItem}
          ListEmptyComponent={<Text style={{ textAlign: "center", marginTop: 20 }}>No requests yet</Text>}
          contentContainerStyle={{ paddingBottom: 100 }}
        />
      )}

      <TouchableOpacity style={styles.button} onPress={() => navigation.navigate("NewRequest")}>
        <Text style={styles.buttonText}>+ Raise New Request</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: "#f2f2f2", marginTop: 60 },
  title: { fontSize: 26, fontWeight: "700", marginBottom: 10, color: "#333" },
  card: {
    backgroundColor: "white", padding: 15, marginVertical: 8, borderRadius: 8,
    shadowColor: "#000", shadowOpacity: 0.08, shadowOffset: { width: 0, height: 2 }, shadowRadius: 4, elevation: 2,
  },
  reqTitle: { fontSize: 18, fontWeight: "600", color: "#333" },
  button: { backgroundColor: "#4D8462", padding: 15, borderRadius: 8, marginTop: 20, alignItems: "center" },
  buttonText: { color: "white", fontSize: 18, fontWeight: "600" },
  deleteButton: { marginTop: 10, backgroundColor: "#B00020", padding: 10, borderRadius: 6, alignItems: "center" },
  deleteText: { color: "white", fontWeight: "700" },
});
