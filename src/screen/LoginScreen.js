import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from "react-native";

import {
  collection,
  query,
  where,
  getDocs,
  doc,
  updateDoc,
  arrayUnion,
} from "firebase/firestore";
import { db } from "../firebase";

import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";

export default function ParentLoginScreen({ navigation }) {
  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  /* ================= SAVE FCM TOKEN ================= */
  const saveParentFcmToken = async (parentId) => {
    try {
      // 🔔 Permission
      const { status } = await Notifications.requestPermissionsAsync();
      if (status !== "granted") {
        console.log("❌ Notification permission denied");
        return;
      }

      // 🔑 Get token
      const tokenData = await Notifications.getExpoPushTokenAsync();
      const token = tokenData.data;

      console.log("🔥 FCM TOKEN:", token);

      if (!token || token.trim() === "") return;

      // 🔥 Save token to parent document
      await updateDoc(doc(db, "parents", parentId), {
        fcmTokens: arrayUnion(token),
      });

    } catch (err) {
      console.log("❌ FCM TOKEN SAVE ERROR:", err);
    }
  };

  /* ================= LOGIN ================= */
  const handleLogin = async () => {
    if (!userId || !password) {
      Alert.alert("Error", "Enter Parent ID & Password");
      return;
    }

    setLoading(true);

    try {
      const q = query(
        collection(db, "parents"),
        where("userId", "==", userId),
        where("password", "==", password)
      );

      const snap = await getDocs(q);

      if (snap.empty) {
        Alert.alert("Login Failed", "Invalid ID or Password");
        setLoading(false);
        return;
      }

      const parentDoc = snap.docs[0];

      // 🔥 Save parentId locally
      await AsyncStorage.setItem("parentId", parentDoc.id);

      // 🔔 SAVE FCM TOKEN (IMPORTANT)
      await saveParentFcmToken(parentDoc.id);

      // 🔥 Go to dashboard
      navigation.replace("Dashboard");

    } catch (err) {
      console.log("❌ PARENT LOGIN ERROR:", err);
      Alert.alert("Error", "Something went wrong");
    }

    setLoading(false);
  };

  /* ================= UI ================= */
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Parent Login</Text>

      <TextInput
        value={userId}
        onChangeText={setUserId}
        placeholder="Parent User ID"
        style={styles.input}
      />

      <TextInput
        value={password}
        onChangeText={setPassword}
        placeholder="Password"
        secureTextEntry
        style={styles.input}
      />

      <TouchableOpacity style={styles.btn} onPress={handleLogin}>
        <Text style={styles.btnText}>
          {loading ? "Logging in..." : "Login"}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

/* ================= STYLES ================= */
const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 20,
  },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  btn: {
    backgroundColor: "#2563eb",
    padding: 12,
    borderRadius: 8,
  },
  btnText: {
    color: "#fff",
    textAlign: "center",
    fontWeight: "600",
  },
});
