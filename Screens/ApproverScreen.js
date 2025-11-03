import React, { useCallback, useState } from "react";
import {
  View, Text, TouchableOpacity, StyleSheet, FlatList,
  ActivityIndicator, Alert,
} from "react-native";
import { supabase } from "../supabase";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";

export default function ApproverScreen() {
  const navigation = useNavigation();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [myEmail, setMyEmail] = useState(null);
  const [error, setError] = useState(null);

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

 // ApproverScreen: Approved -> Proprietor | Rejected -> Closed
const handleDecision = async (item, decision) => {
  // Optimistic remove from actionable list
  setRequests((prev) => prev.filter((r) => r.id !== item.id));

  const isApprove = decision === "approve";
  const updates = isApprove
    ? {
        approver_status: "Approved",
        status: "Pending",            // stays Pending until Proprietor/Coordinator finishes
        current_stage: "Proprietor",  // <- hand off to Proprietor now
      }
    : {
        approver_status: "Rejected",
        status: "Rejected",
        current_stage: "Closed",
      };

  const { error } = await supabase.from("requests").update(updates).eq("id", item.id);
  if (error) {
    setRequests((prev) => [item, ...prev]); // rollback
    Alert.alert("Error", error.message);
  }
};

const getDisplayStatus = (item) => {
  if (item.current_stage === "Authorizer" && item.authorizer_status === "Approved") {
    return "Approved by Authorizer";
  }
  if (item.current_stage === "Authorizer" && item.authorizer_status === "Rejected") {
    return "Rejected by Authorizer";
  }
  if (item.current_stage === "Approver" && item.status === "Pending") {
    return "Pending (at Approver)";
  }
  if (item.current_stage === "Approver" && item.status === "Approved") {
    return "Approved by Approver";
  }
  if (item.current_stage === "Approver" && item.status === "Rejected") {
    return "Rejected by Approver";
  }
  return item.status || "Pending";
};


  const deleteOwnRequest = async (id) => {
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

  const actionable = requests.filter(
    (r) => r.current_stage === "Approver" && r.created_by !== myEmail
  );
  const myRequests = requests.filter((r) => r.created_by === myEmail);

  const renderActionable = ({ item }) => (
    <View style={styles.card}>
      <TouchableOpacity
        onPress={() =>
          navigation.navigate("RequestDetails", {
            request: item,
            role: "Approver",
          })
        }
      >
        <Text style={styles.reqTitle}>{item.title}</Text>
<Text>Created By: {item.created_by}</Text>
<Text>Role: {item.created_by_role}</Text>
<Text>Status: {getDisplayStatus(item)}</Text>
<Text>Stage: {item.current_stage}</Text>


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
      <Text style={styles.reqTitle}>{item.title}</Text>
<Text>Created By: {item.created_by}</Text>
<Text>Role: {item.created_by_role}</Text>
<Text>Status: {getDisplayStatus(item)}</Text>



  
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
      <Text style={styles.title}>Approver Dashboard</Text>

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

      <TouchableOpacity style={styles.fab} onPress={() => navigation.navigate("NewRequest")}>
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
  noRequests: { textAlign: "center", marginTop: 10, color: "#555" },
  //metaText: { fontSize: 14, color: "#666", marginTop: 2 },
  actionButton: { flex: 1, padding: 10, marginHorizontal: 5, borderRadius: 6, alignItems: "center" },
  actionText: { color: "white", fontWeight: "600" },
  fab: {
    position: "absolute", bottom: 30, right: 30,
    backgroundColor: "#4D8462", width: 60, height: 60, borderRadius: 30,
    justifyContent: "center", alignItems: "center",
  },
});
