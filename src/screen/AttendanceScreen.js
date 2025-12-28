import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "../firebase";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useIsFocused } from "@react-navigation/native"; // 🔥 Add this

const months = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const translations = {
  en: {
    title: "Attendance",
    today: "Today",
    present: "Present ✅",
    absent: "Absent ❌",
    notMarked: "Not Marked",
    performance: "Performance",
    records: "Records",
    loading: "Loading attendance...",
    error: "Record Not Found!"
  },
  hi: {
    title: "उपस्थिति",
    today: "आज",
    present: "उपस्थित ✅",
    absent: "अनुपस्थित ❌",
    notMarked: "अंकित नहीं",
    performance: "प्रदर्शन",
    records: "रिकॉर्ड",
    loading: "उपस्थिति लोड हो रही है...",
    error: "रिकॉर्ड नहीं मिला!"
  }
};

export default function AttendanceScreen({ route }) {
  const { studentId } = route.params || {}; 
  const isFocused = useIsFocused(); // 🔥 Screen focus check karne ke liye
  const [lang, setLang] = useState("en");
  const [student, setStudent] = useState(null);
  const [month, setMonth] = useState(months[new Date().getMonth()]);
  const [loading, setLoading] = useState(true);

  const t = translations[lang];

  /* 1. LOAD LANGUAGE FROM STORAGE */
  useEffect(() => {
    const loadLang = async () => {
      const savedLang = await AsyncStorage.getItem("appLang");
      if (savedLang) setLang(savedLang);
    };
    if (isFocused) loadLang(); // 🔥 Jab bhi screen focus ho, Dashboard wali lang load ho jaye
  }, [isFocused]);

  /* 2. LOAD DATA FROM FIRESTORE */
  useEffect(() => {
    if (!studentId) {
      setLoading(false);
      return;
    }

    const unsub = onSnapshot(doc(db, "students", studentId), (snap) => {
      if (snap.exists()) {
        setStudent({ id: snap.id, ...snap.data() });
      }
      setLoading(false);
    });

    return () => unsub();
  }, [studentId]);

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={{ marginTop: 10, fontWeight: '700' }}>{t.loading}</Text>
      </View>
    );
  }

  if (!student) {
    return (
      <View style={styles.loader}>
        <Text style={{fontWeight: 'bold', color: 'red'}}>{t.error}</Text>
      </View>
    );
  }

  /* ---------------- ATTENDANCE LOGIC ---------------- */
  const daysInMonth = (m) => {
    const idx = months.indexOf(m);
    return new Date(new Date().getFullYear(), idx + 1, 0).getDate();
  };

  const days = Array.from({ length: daysInMonth(month) }, (_, i) => i + 1);
  const monthData = student.attendance?.[month] || {};

  const today = new Date();
  const todayMonth = months[today.getMonth()];
  const todayDay = today.getDate();
  const todayStatus = (todayMonth === month) ? (monthData[`${month}_day_${todayDay}`] || null) : null;

  let present = 0;
  let absent = 0;
  days.forEach((d) => {
    const status = monthData[`${month}_day_${d}`];
    if (status === "P") present++;
    if (status === "A") absent++;
  });

  const totalMarked = present + absent;
  const percentage = totalMarked === 0 ? 0 : Math.round((present / totalMarked) * 100);

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      
      {/* HEADER (Bina language button ke, ye automatic dashboard se sync hogi) */}
      <View style={styles.headerRow}>
        <Text style={styles.title}>📘 {t.title}</Text>
      </View>

      {/* TODAY STATUS */}
      <View style={[
          styles.todayBox,
          todayStatus === "P" ? styles.todayPresent : todayStatus === "A" ? styles.todayAbsent : styles.notMarked
      ]}>
        <Text style={styles.todayText}>
          {t.today}: {todayStatus === "P" ? t.present : todayStatus === "A" ? t.absent : t.notMarked}
        </Text>
      </View>

      {/* STATS */}
      <View style={styles.percentBox}>
        <Text style={styles.percentText}>{t.performance}: {percentage}%</Text>
        <Text style={styles.percentSub}>P: {present} | A: {absent}</Text>
      </View>

      {/* MONTH PICKER */}
      <View style={styles.monthSelector}>
        {months.map((m) => (
          <TouchableOpacity
            key={m}
            onPress={() => setMonth(m)}
            style={[styles.monthBtn, month === m && styles.monthBtnActive]}
          >
            <Text style={[styles.monthBtnText, month === m && styles.monthBtnTextActive]}>
              {m.substring(0, 3)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.selectedMonthTitle}>{month} {t.records}</Text>

      {/* CALENDAR GRID */}
      <View style={styles.grid}>
        {days.map((d) => {
          const status = monthData[`${month}_day_${d}`];
          return (
            <View key={d} style={styles.dayCard}>
              <Text style={styles.dayNum}>{d}</Text>
              <View style={[
                  styles.badge,
                  status === "P" ? styles.pBg : status === "A" ? styles.aBg : styles.nBg
              ]}>
                <Text style={styles.badgeTxt}>{status || "-"}</Text>
              </View>
            </View>
          );
        })}
      </View>
      <View style={{ height: 50 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 15, backgroundColor: "#f1f5f9" },
  headerRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
  loader: { flex: 1, justifyContent: "center", alignItems: "center" },
  title: { fontSize: 22, fontWeight: "900", color: "#1e3a8a" },
  
  todayBox: { padding: 15, borderRadius: 12, marginBottom: 15, alignItems: 'center', elevation: 1 },
  todayPresent: { backgroundColor: '#dcfce7', borderLeftWidth: 5, borderLeftColor: '#22c55e' },
  todayAbsent: { backgroundColor: '#fee2e2', borderLeftWidth: 5, borderLeftColor: '#ef4444' },
  notMarked: { backgroundColor: '#fff' },
  todayText: { fontWeight: '800', fontSize: 16, color: '#1e293b' },

  percentBox: { backgroundColor: '#fff', padding: 15, borderRadius: 12, elevation: 2, marginBottom: 20, alignItems: 'center' },
  percentText: { fontSize: 18, fontWeight: '900', color: '#2563eb' },
  percentSub: { fontSize: 13, color: '#64748b', fontWeight: '700', marginTop: 5 },

  monthSelector: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' },
  monthBtn: { paddingHorizontal: 10, paddingVertical: 8, backgroundColor: '#fff', borderRadius: 8, minWidth: 55, alignItems: 'center', elevation: 1 },
  monthBtnActive: { backgroundColor: '#2563eb' },
  monthBtnText: { fontSize: 11, fontWeight: '700', color: '#64748b' },
  monthBtnTextActive: { color: '#fff' },

  selectedMonthTitle: { fontSize: 17, fontWeight: '800', marginVertical: 15, color: '#1e3a8a', },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'flex-start' },
  dayCard: { width: '22%', backgroundColor: '#fff', padding: 10, borderRadius: 12, alignItems: 'center', elevation: 2 },
  dayNum: { fontSize: 14, fontWeight: '800', marginBottom: 5, color: '#475569' },
  badge: { width: 28, height: 28, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  pBg: { backgroundColor: '#22c55e' },
  aBg: { backgroundColor: '#ef4444' },
  nBg: { backgroundColor: '#f1f5f9' },
  badgeTxt: { color: '#fff', fontWeight: '900', fontSize: 12 }
});