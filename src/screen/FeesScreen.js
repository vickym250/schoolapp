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
import { useIsFocused } from "@react-navigation/native";

const monthsOrder = [
  "April", "May", "June", "July", "August", "September",
  "October", "November", "December", "January", "February", "March"
];

/* ---------- LANGUAGES OBJECT ---------- */
const translations = {
  en: {
    title: "Fees Summary",
    totalFees: "Total Fees",
    paidAmount: "Paid Amount",
    pendingAmount: "Pending Amount",
    monthTitle: "Month-wise Fees",
    paid: "Paid",
    pending: "Pending",
    loading: "Loading Fees...",
    receipt: "📄"
  },
  hi: {
    title: "फीस सारांश",
    totalFees: "कुल शुल्क",
    paidAmount: "भुगतान राशि",
    pendingAmount: "बकाया राशि",
    monthTitle: "मासिक फीस विवरण",
    paid: "भुगतान हो गया",
    pending: "बकाया",
    loading: "फीस लोड हो रही है...",
    receipt: "📄 रसीद"
  }
};

export default function FeesScreen({ route, navigation }) {
  const { student } = route.params;
  const isFocused = useIsFocused();
  const [lang, setLang] = useState("en");
  const [liveStudent, setLiveStudent] = useState(null);
  const [loading, setLoading] = useState(true);

  const t = translations[lang];

  /* ---------------- SYNC LANGUAGE ---------------- */
  useEffect(() => {
    const loadLang = async () => {
      const savedLang = await AsyncStorage.getItem("appLang");
      if (savedLang) setLang(savedLang);
    };
    if (isFocused) loadLang();
  }, [isFocused]);

  /* ---------------- FIREBASE LIVE DATA ---------------- */
  useEffect(() => {
    const ref = doc(db, "students", student.id);
    const unsubscribe = onSnapshot(ref, (snap) => {
      if (snap.exists()) {
        setLiveStudent({ id: snap.id, ...snap.data() });
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, [student.id]);

  if (loading || !liveStudent) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={styles.loaderText}>{t.loading}</Text>
      </View>
    );
  }

  /* ---------------- FEES LOGIC ---------------- */
  const feesData = liveStudent.fees || {};
  let totalFees = 0;
  let paidAmount = 0;

  monthsOrder.forEach((m) => {
    if (feesData[m]) {
      totalFees += feesData[m].total || 0;
      paidAmount += feesData[m].paid || 0;
    }
  });

  const pendingAmount = Math.max(totalFees - paidAmount, 0);

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <Text style={styles.title}>💰 {t.title}</Text>

      {/* SUMMARY CARD */}
      <View style={styles.summaryCard}>
        <Item label={t.totalFees} amount={`₹ ${totalFees}`} />
        <Item label={t.paidAmount} amount={`₹ ${paidAmount}`} color="green" />
        <Item label={t.pendingAmount} amount={`₹ ${pendingAmount}`} color="red" />
      </View>

      {/* MONTH WISE LIST */}
      <Text style={styles.subTitle}>📅 {t.monthTitle}</Text>

      <View style={styles.monthCard}>
        {monthsOrder.map((month) => {
          const m = feesData[month];
          if (!m) return null;

          const isPaid = m.paid >= m.total && m.total > 0;

          return (
            <View key={month} style={styles.monthRow}>
              {/* MONTH INFO */}
              <View style={{ flex: 1 }}>
                <Text style={styles.monthName}>{month}</Text>
                <Text style={styles.monthAmount}>
                  ₹ {m.paid || 0} / {m.total || 0}
                </Text>
              </View>

              {/* STATUS BADGE */}
              <Text
                style={[
                  styles.statusBadge,
                  {
                    backgroundColor: isPaid ? "#22c55e33" : "#ef444433",
                    color: isPaid ? "#15803d" : "#b91c1c",
                  },
                ]}
              >
                {isPaid ? t.paid : t.pending}
              </Text>

              {/* RECEIPT BUTTON */}
              <TouchableOpacity
                style={[
                  styles.monthBtn,
                  { backgroundColor: isPaid ? "#2563eb" : "#94a3b8" },
                ]}
                disabled={!isPaid}
                onPress={() =>
                  navigation.navigate("FeesReceipt", {
                    name: liveStudent?.name || "",
                    fatherName: liveStudent?.fatherName || "-",
                    studentClass: liveStudent?.className || "",
                    roll: liveStudent?.rollNumber || "",
                    month,
                    paidAmount: m?.paid || 0,
                    totalAmount: m?.total || 0,
                    receiptNo: `REC-${month.substring(0,3)}-${liveStudent?.rollNumber || ""}`,
                    paidAt: m?.paidAt || null,
                  })
                }
              >
                <Text style={styles.monthBtnText}>{t.receipt}</Text>
              </TouchableOpacity>
            </View>
          );
        })}
      </View>
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

/* ---------------- COMPONENT ---------------- */
function Item({ label, amount, color = "#1e293b" }) {
  return (
    <View style={styles.summaryRow}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={[styles.summaryValue, { color }]}>{amount}</Text>
    </View>
  );
}

/* ---------------- STYLES ---------------- */
const styles = StyleSheet.create({
  container: { flex: 1, padding: 15, backgroundColor: "#f1f5f9" },
  loaderContainer: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#f1f5f9" },
  loaderText: { marginTop: 10, fontSize: 16, fontWeight: "700", color: "#2563eb" },
  title: { fontSize: 24, fontWeight: "900", textAlign: "center", color: "#1e3a8a", marginVertical: 15 },
  summaryCard: { backgroundColor: "#fff", padding: 18, borderRadius: 15, elevation: 4, marginBottom: 20 },
  summaryRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 10, borderBottomWidth: 1, borderColor: "#e2e8f0" },
  summaryLabel: { fontSize: 16, fontWeight: "700", color: "#475569" },
  summaryValue: { fontSize: 17, fontWeight: "900" },
  subTitle: { fontSize: 19, fontWeight: "800", marginBottom: 12, color: "#1e3a8a", paddingLeft: 5 },
  monthCard: { backgroundColor: "#fff", padding: 12, borderRadius: 15, elevation: 3, marginBottom: 20 },
  monthRow: { flexDirection: "row", alignItems: "center", paddingVertical: 12, borderBottomWidth: 1, borderColor: "#f1f5f9" },
  monthName: { fontSize: 16, fontWeight: "800", color: "#1e293b" },
  monthAmount: { fontSize: 13, fontWeight: "600", color: "#64748b", marginTop: 2 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, fontSize: 11, fontWeight: "800", marginHorizontal: 5, textAlign: 'center', minWidth: 60 },
  monthBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, justifyContent: 'center' },
  monthBtnText: { color: "#fff", fontSize: 12, fontWeight: "900" },
});