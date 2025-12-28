import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from "react-native";
import { db } from "../firebase";
import { collection, addDoc, serverTimestamp, query, where, getDocs } from "firebase/firestore";

export default function QuestionsPage({ route, navigation }) {
  const test = route?.params?.test;
  const student = route?.params?.student;

  if (!test) return <Text>No test found</Text>;
  if (!student) return <Text>No student found</Text>;

  const questions = test.questions || [];

  const [selected, setSelected] = useState({});     // {0: "A", 1: "C", ...}
  const [submitted, setSubmitted] = useState(false); // review mode flag
  const [loadingCheck, setLoadingCheck] = useState(true);
  const [score, setScore] = useState(null);
  const [total, setTotal] = useState(questions.length);

  // On mount: check if result already exists for this student & test
  useEffect(() => {
    let mounted = true;
    const checkIfAttempted = async () => {
      try {
        const qCheck = query(
          collection(db, "results"),
          where("studentId", "==", student.id),
          where("testId", "==", test.id)
        );
        const snap = await getDocs(qCheck);

        if (!mounted) return;

        if (!snap.empty) {
          // Load the first matching result (should be one)
          const doc = snap.docs[0];
          const data = doc.data();

          // Ensure answers exist
          if (data.answers) {
            setSelected(data.answers);
          }
          setScore(data.score ?? null);
          setTotal(data.total ?? questions.length);
          setSubmitted(true); // review mode immediately
        }
      } catch (err) {
        console.log("Check attempt error:", err);
      } finally {
        if (mounted) setLoadingCheck(false);
      }
    };

    checkIfAttempted();

    return () => {
      mounted = false;
    };
  }, []);

  const handleSubmit = async () => {
    if (Object.keys(selected).length !== questions.length) {
      return Alert.alert("Error", "Please answer all questions!");
    }

    // Prevent multiple attempts (double-check)
    const qCheck = query(
      collection(db, "results"),
      where("studentId", "==", student.id),
      where("testId", "==", test.id)
    );
    const exists = await getDocs(qCheck);

    if (!exists.empty) {
      setSubmitted(true);
      Alert.alert("Info", "You have already attempted this test. Showing review.");
      return;
    }

    let calcScore = 0;
    questions.forEach((q, i) => {
      if (selected[i] === q.correct) calcScore++;
    });

    try {
      await addDoc(collection(db, "results"), {
        studentId: student.id,
        studentName: student.name,
        className: student.className,
        testId: test.id,
        testTitle: test.title,
        testSubject: test.subject,
        total: questions.length,
        score: calcScore,
        answers: selected,
        submittedAt: serverTimestamp(),
      });

      setScore(calcScore);
      setTotal(questions.length);
      setSubmitted(true); // show review immediately
      Alert.alert("Success", `Score: ${calcScore}/${questions.length}`);
    } catch (err) {
      console.log("Result save error:", err);
      Alert.alert("Error", "Failed to save result");
    }
  };

  // Option styling logic
  const getOptionStyle = (i, opt, correct) => {
    if (!submitted) {
      return selected[i] === opt ? styles.selectedOption : styles.optionBtn;
    }

    // After submit/review: show correct + wrong
    if (opt === correct) return styles.correctOption;
    if (selected[i] === opt && opt !== correct) return styles.wrongOption;

    return styles.optionBtn;
  };

  const getOptionTextStyle = (i, opt, correct) => {
    if (!submitted) {
      return selected[i] === opt ? styles.optionSelectedText : styles.optionText;
    }

    if (opt === correct) return styles.correctText;
    if (selected[i] === opt && opt !== correct) return styles.wrongText;

    return styles.optionText;
  };

  // Loading check while verifying existing attempt
  if (loadingCheck) {
    return (
      <View style={[styles.container, { justifyContent: "center", alignItems: "center" }]}>
        <Text>Checking test status...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>{test.title}</Text>
      <Text style={styles.sub}>Subject: {test.subject}</Text>
      <Text style={styles.sub}>Date: {test.date}</Text>

      {submitted && score !== null && (
        <View style={{ marginVertical: 8 }}>
          <Text style={{ fontSize: 16, fontWeight: "700", color: "#0f5132" }}>
            Your Score: {score} / {total}
          </Text>
        </View>
      )}

      {questions.map((q, i) => (
        <View key={i} style={styles.card}>
          <Text style={styles.qText}>{i + 1}. {q.q}</Text>

          {["A", "B", "C", "D"].map((opt) => (
            <TouchableOpacity
              key={opt}
              disabled={submitted} // disable changing in review or after submit
              style={getOptionStyle(i, opt, q.correct)}
              onPress={() => setSelected({ ...selected, [i]: opt })}
            >
              <Text style={getOptionTextStyle(i, opt, q.correct)}>
                {opt}. {q[`option${opt}`]}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      ))}

      {/* Show submit only if not previously attempted and not submitted this session */}
      {!submitted && (
        <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit}>
          <Text style={styles.submitText}>SUBMIT TEST</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 15 },
  title: { fontSize: 24, fontWeight: "700", marginBottom: 5 },
  sub: { fontSize: 16, marginBottom: 3 },

  card: {
    backgroundColor: "#fff",
    padding: 15,
    marginBottom: 10,
    borderRadius: 10,
  },

  qText: { fontSize: 18, fontWeight: "600", marginBottom: 10 },

  optionBtn: {
    padding: 12,
    borderRadius: 8,
    backgroundColor: "#f3f4f6",
    marginBottom: 8,
  },
  selectedOption: { backgroundColor: "#2563eb" },

  correctOption: {
    backgroundColor: "#16a34a",
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },

  wrongOption: {
    backgroundColor: "#dc2626",
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },

  optionText: { color: "#333" },
  optionSelectedText: { color: "#fff", fontWeight: "700" },
  correctText: { color: "#fff", fontWeight: "700" },
  wrongText: { color: "#fff", fontWeight: "700" },

  submitBtn: {
    backgroundColor: "#10b981",
    padding: 15,
    borderRadius: 10,
    marginBottom: 30,
  },

  submitText: {
    color: "#fff",
    fontSize: 18,
    textAlign: "center",
    fontWeight: "700",
  },
});
