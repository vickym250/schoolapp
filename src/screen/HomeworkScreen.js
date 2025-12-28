import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
} from "react-native";
import { collection, onSnapshot, query, orderBy, limit } from "firebase/firestore";
import { db } from "../firebase";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useIsFocused } from "@react-navigation/native";
import * as Speech from "expo-speech"; 
import { MaterialIcons } from "@expo/vector-icons";

/* ---------- UTILS ---------- */
const formatDate = (d) => {
  try {
    if (d?.toDate) {
      const dt = d.toDate();
      return dt.toLocaleDateString("en-GB", {
        day: "2-digit", month: "short", year: "numeric",
      });
    }
    return d;
  } catch { return ""; }
};

/* ---------- TRANSLATIONS (Static Labels) ---------- */
const translations = {
  en: {
    header: "Recent Homework",
    empty: "No active homework found.",
    listen: "Listen",
    stop: "Stop",
    visible: "Visible for",
    days: "Day(s)",
    session: "Session",
    class: "Class"
  },
  hi: {
    header: "नवीनतम होमवर्क",
    empty: "कोई होमवर्क नहीं मिला।",
    listen: "सुने",
    stop: "रोकें",
    visible: "दृश्यता",
    days: "दिन",
    session: "सत्र",
    class: "कक्षा"
  }
};

export default function HomeworkScreen({ route }) {
  const className = route.params?.className;
  const isFocused = useIsFocused();
  const [lang, setLang] = useState("en"); // 🔥 Default Choice
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [speakingId, setSpeakingId] = useState(null);

  const t = translations[lang];

  /* 🔥 1. SYNC LANGUAGE CHOICE FROM DASHBOARD */
  useEffect(() => {
    const loadLang = async () => {
      const savedLang = await AsyncStorage.getItem("appLang");
      if (savedLang) setLang(savedLang);
    };
    if (isFocused) loadLang();
  }, [isFocused]);

  /* 🔥 2. VOICE TRANSLATION LOGIC */
  // Agar description English mein hai aur user ne Hindi select ki hai, 
  // toh Google Speech Engine automatic translate karne ki koshish karta hai 
  // agar language "hi-IN" set ho.
  const speakHomework = (item) => {
    Speech.stop();
    if (speakingId === item.id) {
      setSpeakingId(null);
      return;
    }

    setSpeakingId(item.id);
    
    // Yahan hum language ke hisab se prefix badal rahe hain
    const prefix = lang === "en" ? "Subject is" : "विषय है";
    const descPrefix = lang === "en" ? "Description is" : "विवरण है";
    
    const textToRead = `${prefix} ${item.subject || ""}. ${item.title}. ${descPrefix} ${item.description}`;

    Speech.speak(textToRead, {
      language: lang === "en" ? "en-US" : "hi-IN", // 🔥 Language switch
      rate: 0.85,
      onDone: () => setSpeakingId(null),
      onStopped: () => setSpeakingId(null),
    });
  };

  /* 🔥 3. SESSION LOGIC */
  const getSession = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    return month >= 4 ? `${year}-${String(year + 1).slice(-2)}` : `${year - 1}-${String(year).slice(-2)}`;
  };
  const currentSession = getSession();

  /* 🔥 4. FIRESTORE DATA */
  useEffect(() => {
    const q = query(collection(db, "homework"), orderBy("createdAt", "desc"), limit(50));
    const unsubscribe = onSnapshot(q, (snap) => {
      const now = new Date().getTime();
      const data = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
        .filter((item) => {
          const hwTime = item.createdAt?.toDate ? item.createdAt.toDate().getTime() : new Date(item.createdAt).getTime();
          const expiryTime = (item.visibleDays || 1) * 24 * 60 * 60 * 1000;
          return (
            !item.deletedAt &&
            item.className === className &&
            item.session?.trim() === currentSession &&
            (now - hwTime) <= expiryTime
          );
        });
      setList(data);
      setLoading(false);
    });

    return () => {
      unsubscribe();
      Speech.stop();
    };
  }, [className, currentSession]);

  return (
    <View style={styles.container}>
      <Text style={styles.header}>📘 {t.header}</Text>
      <Text style={styles.subHeader}>{t.class} {className} | {t.session} {currentSession}</Text>

      {loading && <ActivityIndicator size="large" color="#2563eb" style={{ marginTop: 20 }} />}

      {!loading && list.length === 0 && (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>{t.empty}</Text>
        </View>
      )}

      <FlatList
        data={list}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.subjectBadge}>{item.subject || "General"}</Text>
              
              <TouchableOpacity onPress={() => speakHomework(item)} style={styles.speakerBtn}>
                <MaterialIcons 
                  name={speakingId === item.id ? "stop-circle" : "volume-up"} 
                  size={26} 
                  color={speakingId === item.id ? "#ef4444" : "#2563eb"} 
                />
                <Text style={[styles.speakerTxt, {color: speakingId === item.id ? "#ef4444" : "#2563eb"}]}>
                  {speakingId === item.id ? t.stop : t.listen}
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.titleText}>{item.title}</Text>
            <Text style={styles.homeworkText}>{item.description}</Text>
            
            <View style={styles.footer}>
              <Text style={styles.dateText}>{formatDate(item.createdAt)}</Text>
              <Text style={styles.expiryTag}>{t.visible}: {item.visibleDays || 1} {t.days}</Text>
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8fafc", padding: 16 },
  header: { fontSize: 22, fontWeight: "900", color: "#1e3a8a", textAlign: "center" },
  subHeader: { fontSize: 13, color: "#64748b", textAlign: "center", marginBottom: 15 },
  emptyContainer: { marginTop: 60, alignItems: "center" },
  emptyText: { fontSize: 16, color: "#94a3b8", fontWeight: "700" },
  card: { backgroundColor: "#fff", padding: 16, borderRadius: 20, marginBottom: 15, elevation: 3, borderLeftWidth: 5, borderLeftColor: "#2563eb" },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  subjectBadge: { backgroundColor: "#dbeafe", color: "#1e40af", paddingVertical: 3, paddingHorizontal: 10, borderRadius: 6, fontWeight: "800", fontSize: 10 },
  speakerBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  speakerTxt: { fontSize: 11, fontWeight: '800' },
  titleText: { fontSize: 17, fontWeight: "800", color: "#1e293b" },
  homeworkText: { marginTop: 6, fontSize: 15, color: "#475569", lineHeight: 22, fontWeight: "500" },
  footer: { marginTop: 12, paddingTop: 8, borderTopWidth: 1, borderTopColor: "#f1f5f9", flexDirection: 'row', justifyContent: 'space-between' },
  dateText: { fontSize: 11, color: "#94a3b8" },
  expiryTag: { fontSize: 10, color: "#94a3b8", fontStyle: "italic" }
});