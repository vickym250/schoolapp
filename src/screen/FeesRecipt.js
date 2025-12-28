import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from "react-native";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useIsFocused } from "@react-navigation/native";

const translations = {
  en: {
    title: "Fees Receipt",
    schoolName: "AL MUDASSIR PUBLIC SCHOOL",
    date: "Date",
    name: "Name",
    father: "Father",
    class: "Class",
    roll: "Roll No",
    month: "Month",
    paidAmt: "Paid Amount",
    totalAmt: "Total Amount",
    desc: "Description",
    status: "Status",
    paid: "PAID",
    pending: "PENDING",
    download: "Download Receipt (PDF)",
    signature: "Authorized Signature",
    monthlyFees: "Monthly Fees"
  },
  hi: {
    title: "फीस रसीद",
    schoolName: "अल मुदस्सिर पब्लिक स्कूल",
    date: "तारीख",
    name: "नाम",
    father: "पिता",
    class: "कक्षा",
    roll: "रोल नंबर",
    month: "महीना",
    paidAmt: "भुगतान राशि",
    totalAmt: "कुल राशि",
    desc: "विवरण",
    status: "स्थिति",
    paid: "भुगतान हो गया",
    pending: "बकाया",
    download: "रसीद डाउनलोड करें (PDF)",
    signature: "अधिकृत हस्ताक्षर",
    monthlyFees: "मासिक शुल्क"
  }
};

export default function FeesReceiptScreen({ route }) {
  const isFocused = useIsFocused();
  const [lang, setLang] = useState("en");
  const t = translations[lang];

  // 🔥 DATA FROM FeesScreen
  const {
    name = "",
    fatherName = "",
    studentClass = "",
    roll = "",
    month = "",
    paidAmount = 0,
    totalAmount = 0,
    receiptNo = "",
    paidAt = 0,
  } = route?.params || {};

  // 🔥 Sync Language from Dashboard
  useEffect(() => {
    const loadLang = async () => {
      const savedLang = await AsyncStorage.getItem("appLang");
      if (savedLang) setLang(savedLang);
    };
    if (isFocused) loadLang();
  }, [isFocused]);

  const receiptDate = paidAt?.seconds
    ? new Date(paidAt.seconds * 1000).toLocaleDateString("en-IN")
    : "-";

  const isPaid = paidAmount >= totalAmount && totalAmount > 0;

  // 🔥 PDF HTML (Labels translated)
  const getHTML = () => `
    <html>
      <body style="font-family: Arial; padding:20px;">
        <h2 style="text-align:center;">${t.title}</h2>
        <h3 style="text-align:center; color:#2563eb;">${t.schoolName}</h3>
        <hr/>
        <p><b>Receipt No:</b> ${receiptNo}</p>
        <p><b>${t.date}:</b> ${receiptDate}</p>
        <p><b>${t.name}:</b> ${name}</p>
        <p><b>${t.father}:</b> ${fatherName}</p>
        <p><b>${t.class}:</b> ${studentClass}</p>
        <p><b>${t.roll}:</b> ${roll}</p>
        <p><b>${t.month}:</b> ${month}</p>

        <table border="1" cellpadding="8" cellspacing="0" width="100%">
          <tr>
            <th>${t.desc}</th>
            <th>${t.totalAmt} (₹)</th>
          </tr>
          <tr>
            <td>${t.monthlyFees}</td>
            <td>${totalAmount}</td>
          </tr>
          <tr>
            <th>${t.paidAmt}</th>
            <th>₹ ${paidAmount}</th>
          </tr>
        </table>
        <p><b>${t.status}:</b> ${isPaid ? t.paid : t.pending}</p>
        <br/>
        <p style="text-align:right;">${t.signature}</p>
      </body>
    </html>
  `;

  const downloadPDF = async () => {
    const { uri } = await Print.printToFileAsync({ html: getHTML() });
    await Sharing.shareAsync(uri);
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>{t.title}</Text>

      <View style={styles.card}>
        <Row label={`📅 ${t.date}`} value={receiptDate} />
        <Row label={`👦 ${t.name}`} value={name} />
        <Row label={`👨 ${t.father}`} value={fatherName} />
        <Row label={`🏫 ${t.class}`} value={studentClass} />
        <Row label={`🆔 ${t.roll}`} value={roll} />
        <Row label={`📆 ${t.month}`} value={month} />

        <View style={[styles.row, styles.totalRow]}>
          <Text style={styles.totalLabel}>💰 ${t.paidAmt}</Text>
          <Text style={styles.totalValue}>₹ {paidAmount}</Text>
        </View>
      </View>

      <TouchableOpacity style={styles.btn} onPress={downloadPDF}>
        <Text style={styles.btnText}>📥 ${t.download}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const Row = ({ label, value }) => (
  <View style={styles.row}>
    <Text style={styles.label}>{label}</Text>
    <Text style={styles.value}>{value || "-"}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: "#f8fafc" },
  title: { fontSize: 22, fontWeight: "900", textAlign: "center", marginBottom: 16, color: "#1e3a8a" },
  card: { backgroundColor: "#fff", padding: 16, borderRadius: 15, elevation: 4, marginBottom: 20 },
  row: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 10, borderBottomWidth: 0.5, borderColor: "#e2e8f0" },
  label: { fontWeight: "700", width: "50%", color: "#64748b" },
  value: { width: "50%", textAlign: "right", fontWeight: "800", color: "#1e293b" },
  totalRow: { borderBottomWidth: 0, marginTop: 15, backgroundColor: "#f1f5f9", padding: 10, borderRadius: 10 },
  totalLabel: { fontSize: 16, fontWeight: "900", color: "#1e3a8a" },
  totalValue: { fontSize: 18, fontWeight: "900", color: "#16a34a" },
  btn: { backgroundColor: "#2563eb", padding: 16, borderRadius: 12, alignItems: "center", elevation: 2 },
  btnText: { color: "#fff", fontWeight: "800", fontSize: 16 },
});