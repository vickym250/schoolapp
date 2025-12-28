// screens/ProfileScreen.js
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "../firebase";

export default function ProfileScreen() {
  const navigation = useNavigation();
  const route = useRoute();

  const paramStudent = route.params?.student || null;

  const [studentData, setStudentData] = useState(paramStudent);
  const [loading, setLoading] = useState(true);

  /* ================= REALTIME PROFILE ================= */
  useEffect(() => {
    let unsubscribe = null;

    const loadProfile = async () => {
      setLoading(true);
      let studentId = paramStudent?.id;

      // 🔁 fallback from storage
      if (!studentId) {
        const saved = await AsyncStorage.getItem("student");
        if (saved) {
          const parsed = JSON.parse(saved);
          studentId = parsed?.id;
        }
      }

      if (!studentId) {
        setLoading(false);
        return;
      }

      unsubscribe = onSnapshot(
        doc(db, "students", studentId),
        async (snap) => {
          if (snap.exists()) {
            const updated = { id: snap.id, ...snap.data() };
            setStudentData(updated);
            await AsyncStorage.setItem("student", JSON.stringify(updated));
          }
          setLoading(false);
        },
        (error) => {
          console.log("Profile realtime error:", error);
          setLoading(false);
        }
      );
    };

    loadProfile();

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [paramStudent?.id]);

  /* ================= LOGOUT ================= */
  const logout = () => {
    Alert.alert("Logout", "Are you sure you want to logout?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Logout",
        style: "destructive",
        onPress: async () => {
          await AsyncStorage.removeItem("student");
          await AsyncStorage.removeItem("parentId");

          navigation.reset({
            index: 0,
            routes: [{ name: "Login" }],
          });
        },
      },
    ]);
  };

  /* ================= LOADER ================= */
  if (loading || !studentData) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={{ marginTop: 10 }}>Loading Profile...</Text>
      </View>
    );
  }

  /* ================= UI ================= */
  return (
    <View style={styles.container}>
      <Image
        source={{
          uri:
            studentData.photoURL ||
            "https://cdn-icons-png.flaticon.com/512/3135/3135715.png",
        }}
        style={styles.avatar}
      />

      <Text style={styles.name}>{studentData.name}</Text>

      <Info label="Class" value={studentData.className} />
      <Info label="Roll Number" value={studentData.rollNumber} />
      <Info label="Phone" value={studentData.phone} />
      <Info label="Address" value={studentData.address} />

      <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
        <Text style={styles.logoutText}>🚪 Logout</Text>
      </TouchableOpacity>
    </View>
  );
}

/* ================= INFO ROW ================= */
const Info = ({ label, value }) => (
  <View style={styles.infoBox}>
    <Text style={styles.label}>{label}</Text>
    <Text style={styles.value}>{value || "-"}</Text>
  </View>
);

/* ================= STYLES ================= */
const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    alignItems: "center",
    backgroundColor: "#eef2ff",
    paddingTop: 50,
  },

  loader: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#eef2ff",
  },

  avatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
    marginBottom: 15,
    borderWidth: 2,
    borderColor: "#2563eb",
  },

  name: {
    fontSize: 22,
    fontWeight: "800",
    color: "#1e3a8a",
    marginBottom: 15,
  },

  infoBox: {
    width: "100%",
    backgroundColor: "#fff",
    padding: 12,
    borderRadius: 10,
    marginBottom: 10,
    elevation: 3,
  },

  label: {
    color: "#64748b",
    fontSize: 14,
  },

  value: {
    fontSize: 16,
    fontWeight: "600",
    marginTop: 2,
    color: "#1e293b",
  },

  logoutBtn: {
    backgroundColor: "#dc2626",
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 8,
    marginTop: 20,
  },

  logoutText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "800",
  },
});
