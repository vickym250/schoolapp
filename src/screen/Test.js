import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
} from "react-native";

import {
  collection,
  query,
  where,
  onSnapshot,   // ✅ FIXED
} from "firebase/firestore";

import { db } from "../firebase";

export default function TestPage({ route, navigation }) {
  const { student } = route.params;

  const [tests, setTests] = useState([]);
  const [results, setResults] = useState({});
  const [loading, setLoading] = useState(true);

  const className = student.className;

  useEffect(() => {
    // REALTIME TESTS
    const tQuery = query(
      collection(db, "tests"),
      where("className", "==", className)
    );

    const unsubTests = onSnapshot(tQuery, (snap) => {
      let testList = [];
      snap.forEach((doc) =>
        testList.push({ id: doc.id, ...doc.data() })
      );
      setTests(testList);
    });

    // REALTIME RESULTS FOR THIS STUDENT
    const rQuery = query(
      collection(db, "results"),
      where("studentId", "==", student.id)
    );

    const unsubResults = onSnapshot(rQuery, (snap) => {
      let resultMap = {};
      snap.forEach((doc) => {
        const data = doc.data();
        resultMap[data.testId] = data;
      });
      setResults(resultMap);
    });

    setLoading(false);

    return () => {
      unsubTests();
      unsubResults();
    };
  }, []);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Tests for {className}</Text>

      {tests.map((t) => {
        const attempted = results[t.id] ? true : false;
        const result = results[t.id];

        return (
          <TouchableOpacity
            key={t.id}
            style={[styles.card, attempted && styles.doneCard]}
            onPress={() =>
              navigation.navigate("TestDetails", { test: t, student })
            }
          >
            <Text style={styles.cardTitle}>{t.title}</Text>
            <Text style={styles.cardSub}>Subject: {t.subject}</Text>
            <Text style={styles.cardSub}>Date: {t.date}</Text>

            {attempted ? (
              <Text style={styles.scoreText}>
                Score: {result.score} / {result.total}
              </Text>
            ) : (
              <Text style={styles.pendingText}>Not Attempted</Text>
            )}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  container: { flex: 1, padding: 20 },
  title: { fontSize: 22, fontWeight: "700", marginBottom: 15 },

  card: {
    backgroundColor: "#fff",
    padding: 15,
    borderRadius: 10,
    marginBottom: 12,
    elevation: 3,
    borderColor: "#ddd",
    borderWidth: 1,
  },

  doneCard: {
    backgroundColor: "#dcfce7",
    borderLeftWidth: 6,
    borderLeftColor: "#10b981",
  },

  cardTitle: { fontSize: 20, fontWeight: "700", marginBottom: 5 },
  cardSub: { fontSize: 16, color: "#555" },

  scoreText: {
    marginTop: 8,
    fontSize: 18,
    fontWeight: "700",
    color: "#0f5132",
  },

  pendingText: {
    marginTop: 8,
    fontSize: 16,
    color: "#ef4444",
    fontWeight: "600",
  },
});
