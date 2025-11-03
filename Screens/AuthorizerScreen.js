// screens/AuthorizerScreen.js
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
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";

export default function AuthorizerScreen() {
  const navigation = useNavigation();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [myEmail, setMyEmail] = useState(null);

  // Friendly status formatter (same logic as Requester)
  const getDisplayStatus = (item) => {
    if (item.status === "Rejected") return "Rejected";
    if (item.status === "Completed") return "Completed";

    if (item.current_stage === "Authorizer") return "Pending (with Authorizer)";
    if (item.current_stage === "Approver" && item.authorizer_status === "Approved")
      return "Approved by Authorizer";
    if (item.current_stage === "Coordinator" && item.approver_status === "Approved")
      return "Approved by Approver";

    return item.status || "Pending";
  };

  const fetchUser = async () => {
    const { data } = await supabase.auth.getUser();
    setMyEmail(data?.user?.email || null);
  };

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error } = await supabase
      .from("requests")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) setError(error.message);
    else setRequests(data ?? []);
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchUser();
      fetchRequests();
    }, [fetchRequests])
  );

  // Keep global status "Pending" when approving (moves to Approver)
  // Set "Rejected" + "Closed" only when rejecting
  const handleDecision = async (item, decision) => {
    // Optimistic removal from actionable list
    setRequests((prev) => prev.filter((r) => r.id !== item.id));

    const isApprove = decision === "approve";
    const updates = isApprove
      ? {
          authorizer_status: "Approved",
          status: "Pending",         // stays Pending for the overall request
          current_stage: "Approver", // hand off to Approver
        }
      : {
          authorizer_status: "Rejected",
          status: "Rejected",        // terminal result
          current_stage: "Closed",
        };

    const { error } = await supabase.from("requests").update(updates).eq("id", item.id);
    if (error) {
      // rollback UI if DB update fails
      setRequests((prev) => [item, ...prev]);
      Alert.alert("Error", error.message);
    }
  };

  const deleteOwnRequest = async (id) => {
    Alert.alert("Delete Request", "Delete this request?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          const { error } = await supabase.from("requests").delete().eq("id", id);
          if (error) return Alert.alert("Error", error.message);
          setRequests((prev) => prev.filter((r) => r.id !== id));
        },
      },
    ]);
  };

  // Lists
  const actionable = requests.filter(
    (r) => r.current_stage === "Authorizer" && r.created_by !== myEmail
  );
  const myRequests = requests.filter((r) => r.created_by === myEmail);

  const renderActionable = ({ item }) => (
    <View style={styles.card}>
      <TouchableOpacity
        onPress={() =>
          navigation.navigate("RequestDetails", {
            request: item,
            role: "Authorizer",
          })
        }
      >
        <Text style={styles.reqTitle}>{item.title}</Text>
        <Text style={styles.reqStatus}>Created By: {item.created_by}</Text>
        <Text style={styles.reqStatus}>Role: {item.created_by_role}</Text>
        <Text style={styles.reqStatus}>Status: {getDisplayStatus(item)}</Text>
        <Text style={styles.reqStatus}>Stage: {item.current_stage}</Text>

      </TouchableOpacity>

      <View style={{ flexDirection: "row", marginTop: 10 }}>
        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: "#4CAF50" }]}
          onPress={() => handleDecision(item, "approve")}
        >
          <Text style={styles.actionText}>Approve</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: "#F44336" }]}
          onPress={() => handleDecision(item, "reject")}
        >
          <Text style={styles.actionText}>Reject</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderMyRequest = ({ item }) => (
    <View style={[styles.card, { backgroundColor: "#eee" }]}>
      <Text style={styles.reqTitle}>{item.title}</Text>
      <Text style={styles.metaText}>Created By: {item.created_by}</Text>
<Text style={styles.metaText}>Role: {item.created_by_role}</Text>
      <Text style={styles.reqStatus}>Status: {getDisplayStatus(item)}</Text>
      <Text style={styles.reqStatus}>Stage: {item.current_stage}</Text>


      <TouchableOpacity
        style={[styles.actionButton, { backgroundColor: "#B00020", marginTop: 10 }]}
        onPress={() => deleteOwnRequest(item.id)}
      >
        <Text style={styles.actionText}>Delete</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Authorizer Dashboard</Text>

      {loading ? (
        <ActivityIndicator style={{ marginTop: 20 }} />
      ) : error ? (
        <Text style={styles.noRequests}>{error}</Text>
      ) : (
        <>
          <Text style={styles.sectionHeader}>Pending Approvals</Text>
          <FlatList
            data={actionable}
            keyExtractor={(item) => String(item.id)}
            renderItem={renderActionable}
            ListEmptyComponent={<Text style={styles.noRequests}>No approvals pending</Text>}
            contentContainerStyle={{ paddingBottom: 20 }}
          />

          <Text style={styles.sectionHeader}>My Requests</Text>
          <FlatList
            data={myRequests}
            keyExtractor={(item) => String(item.id)}
            renderItem={renderMyRequest}
            ListEmptyComponent={<Text style={styles.noRequests}>No requests created</Text>}
            contentContainerStyle={{ paddingBottom: 100 }}
          />
        </>
      )}

      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate("NewRequest")}
      >
        <Ionicons name="add" size={28} color="white" />
      </TouchableOpacity>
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
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 2,
  },
  reqTitle: { fontSize: 18, fontWeight: "600", color: "#333" },
  reqStatus: { fontSize: 16, color: "#555", marginTop: 4 },
  noRequests: { textAlign: "center", marginTop: 10, color: "#555" },
  metaText: { fontSize: 14, color: "#666", marginTop: 2 },
  actionButton: {
    flex: 1,
    padding: 10,
    marginHorizontal: 5,
    borderRadius: 6,
    alignItems: "center",
  },
  actionText: { color: "white", fontWeight: "600" },
  fab: {
    position: "absolute",
    bottom: 30,
    right: 30,
    backgroundColor: "#4D8462",
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: "center",
    alignItems: "center",
  },
});
