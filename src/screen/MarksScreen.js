// screens/ReportCardScreen.js
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
  Image,
} from "react-native";

import * as Print from "expo-print";
import * as Sharing from "expo-sharing";

import { collection, query, where, getDocs } from "firebase/firestore";
import { db } from "../firebase";

export default function ReportCardScreen({ route }) {
  const student = route.params?.student ?? {};
  const className = student.className;
  const roll = student.rollNumber;

  const [selectedExam, setSelectedExam] = useState("Quarterly");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  /* ================= FETCH RESULT ================= */
  const loadResult = async (examType) => {
    setLoading(true);
    setSelectedExam(examType);

    try {
      const q = query(
        collection(db, "examResults"),
        where("roll", "==", roll.toString()),
        where("className", "==", className),
        where("exam", "==", examType)
      );

      const snap = await getDocs(q);
      if (!snap.empty) setData(snap.docs[0].data());
      else setData({ notFound: true });
    } catch (e) {
      setData({ notFound: true });
    }
    setLoading(false);
  };

  useEffect(() => {
    loadResult("Quarterly");
  }, []);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size={40} color="#1e40af" />
      </View>
    );
  }

  if (data?.notFound) {
    return (
      <View style={styles.center}>
        <Text style={{ color: "red", fontSize: 18 }}>
          No Result Found
        </Text>
      </View>
    );
  }

  /* ================= LOGIC (🔥 IMPORTANT FIX) ================= */
  const subjects = data?.rows ?? [];

  const grandTotalMax = subjects.reduce(
    (s, r) => s + (Number(r.total) || 0),
    0
  );
  const grandTotalObt = subjects.reduce(
    (s, r) => s + (Number(r.marks) || 0),
    0
  );

  const percent = grandTotalMax
    ? ((grandTotalObt / grandTotalMax) * 100).toFixed(2)
    : "0.00";

  const result = Number(percent) >= 33 ? "PASS" : "FAIL";
  const division =
    percent >= 60 ? "1st" : percent >= 45 ? "2nd" : "3rd";

  /* ================= PDF ================= */
 const getHTML = () => `
<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8" />
<style>
  @page {
    size: A4 portrait;
    margin: 12mm;
  }

  body {
    font-family: "Times New Roman", serif;
    margin: 0;
    padding: 0;
  }

  .card {
    border: 4px double #1e40af;
    padding: 12px;
  }

  h1 {
    text-align: center;
    font-size: 22px;
    color: #1e40af;
    margin: 0;
  }

  h2 {
    text-align: center;
    font-size: 12px;
    margin: 4px 0 10px;
    letter-spacing: 1px;
  }

  .info {
    width: 100%;
    margin-bottom: 10px;
  }

  .info td {
    font-size: 12px;
    padding: 4px;
    border-bottom: 1px solid #000;
  }

  .photo {
    width: 90px;
    height: 110px;
    border: 2px solid #1e40af;
  }

  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 12px;
  }

  th, td {
    border: 1px solid #000;
    padding: 6px;
    text-align: center;
  }

  th {
    background: #1e40af;
    color: white;
  }

  .total {
    font-weight: bold;
    background: #eee;
  }

  .result-box {
    margin-top: 12px;
    border: 2px solid #1e40af;
    display: flex;
  }

  .result-col {
    flex: 1;
    padding: 6px;
    text-align: center;
    font-size: 12px;
  }

  .mid {
    border-left: 2px solid #1e40af;
    border-right: 2px solid #1e40af;
  }

  .sign {
    margin-top: 30px;
    display: flex;
    justify-content: space-between;
    font-size: 10px;
  }
</style>
</head>

<body>
  <div class="card">

    <h1>BOARD OF INTERMEDIATE & SECONDARY EDUCATION</h1>
    <h2>PROVISIONAL RESULT CARD</h2>

    <table class="info">
      <tr>
        <td><b>Candidate:</b> ${data.name}</td>
        <td rowspan="4" align="right">
          ${
            data.photoURL
              ? `<img src="${data.photoURL}" class="photo" />`
              : ""
          }
        </td>
      </tr>
      <tr><td><b>Roll No:</b> ${data.roll}</td></tr>
      <tr><td><b>Father:</b> ${data.fatherName}</td></tr>
      <tr><td><b>Class:</b> ${data.className}</td></tr>
    </table>

    <table>
      <tr>
        <th>SR</th>
        <th>SUBJECT</th>
        <th>TOTAL</th>
        <th>OBTAINED</th>
      </tr>

      ${subjects
        .map(
          (s, i) => `
        <tr>
          <td>${i + 1}</td>
          <td>${s.subject}</td>
          <td>${s.total}</td>
          <td>${s.marks}</td>
        </tr>`
        )
        .join("")}

      <tr class="total">
        <td colspan="2">GRAND TOTAL</td>
        <td>${grandTotalMax}</td>
        <td>${grandTotalObt}</td>
      </tr>
    </table>

    <div class="result-box">
      <div class="result-col">
        <b>Percentage</b><br/>${percent}%
      </div>
      <div class="result-col mid">
        <b>Result</b><br/>
        <span style="color:${result === "PASS" ? "green" : "red"}">
          ${result}
        </span>
      </div>
      <div class="result-col">
        <b>Division</b><br/>${division}
      </div>
    </div>

    <div class="sign">
      <span>CLERK</span>
      <span>CONTROLLER OF EXAMINATIONS</span>
    </div>

  </div>
</body>
</html>
`;


const sharePDF = async () => {
  const file = await Print.printToFileAsync({
    html: getHTML(),
    base64: false,
  });
  await Sharing.shareAsync(file.uri);
};


  /* ================= UI ================= */
  return (
    <ScrollView style={styles.page}>

      {/* EXAM BUTTONS */}
      <View style={styles.examRow}>
        {["Quarterly", "Half-Yearly", "Annual"].map((ex) => (
          <TouchableOpacity
            key={ex}
            onPress={() => loadResult(ex)}
            style={[
              styles.examBtn,
              selectedExam === ex && { backgroundColor: "#2563eb" },
            ]}
          >
            <Text
              style={[
                styles.examText,
                selectedExam === ex && { color: "#fff" },
              ]}
            >
              {ex}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* MAIN CARD */}
      <View style={styles.card}>

        {/* HEADER */}
        <Text style={styles.board}>
          BOARD OF INTERMEDIATE & SECONDARY
        </Text>
        <Text style={styles.board}>EDUCATION</Text>
        <Text style={styles.sub}>PROVISIONAL RESULT CARD</Text>

        <View style={styles.hr} />

        {/* INFO + PHOTO (WEB LIKE) */}
        <View style={styles.infoRow}>
          <View style={{ flex: 1 }}>
            <Info label="Candidate" value={ data.name} />
            <Info label="Roll No" value={data.roll} />
            <Info label="Father" value={data.fatherName} />
            <Info label="Class" value={data.className} />
          </View>

          {/* 🔥 PHOTO (Firebase only) */}
          <View style={styles.photoBox}>
            {data?.photoURL ? (
              <Image
                source={{ uri: data.photoURL }}
                style={styles.photo}
                resizeMode="cover"
              />
            ) : (
              <Text style={{ fontSize: 10, color: "#999" }}>
                NO PHOTO
              </Text>
            )}
          </View>
        </View>

        {/* TABLE */}
        <View style={styles.table}>
          <View style={[styles.tr, styles.th]}>
            <Text style={styles.thText}>SR</Text>
            <Text style={[styles.thText, { flex: 2 }]}>
              SUBJECT
            </Text>
            <Text style={styles.thText}>TOTAL</Text>
            <Text style={styles.thText}>OBTAINED</Text>
          </View>

          {subjects.map((s, i) => (
            <View key={i} style={styles.tr}>
              <Text style={styles.td}>{i + 1}</Text>
              <Text style={[styles.td, { flex: 2 }]}>
                {s.subject}
              </Text>
              <Text style={styles.td}>{s.total}</Text>
              <Text style={styles.td}>{s.marks}</Text>
            </View>
          ))}

          <View style={[styles.tr, styles.totalRow]}>
            <Text style={[styles.td, { flex: 3 }]}>
              GRAND TOTAL
            </Text>
            <Text style={styles.td}>{grandTotalMax}</Text>
            <Text style={styles.td}>{grandTotalObt}</Text>
          </View>
        </View>

        {/* RESULT BOX */}
        <View style={styles.resultBox}>
          <ResultCol label="Percentage" value={`${percent}%`} />
          <ResultCol
            label="Result"
            value={result}
            color={result === "PASS" ? "green" : "red"}
            mid
          />
          <ResultCol label="Division" value={division} />
        </View>

        {/* SIGN */}
        <View style={styles.signRow}>
          <Text style={styles.sign}>CLERK</Text>
          <Text style={styles.sign}>
            CONTROLLER OF EXAMINATIONS
          </Text>
        </View>

        <TouchableOpacity style={styles.btn} onPress={sharePDF}>
          <Text style={{ color: "#fff", fontWeight: "700" }}>
            SHARE PDF
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

/* ================= SMALL COMPONENTS ================= */
const Info = ({ label, value }) => (
  <View style={styles.infoLine}>
    <Text style={styles.infoLabel}>{label}:</Text>
    <Text style={styles.infoValue}>{value}</Text>
  </View>
);

const ResultCol = ({ label, value, color = "#000", mid }) => (
  <View
    style={[
      styles.resultCol,
      mid && {
        borderLeftWidth: 2,
        borderRightWidth: 2,
        borderColor: "#1e40af",
      },
    ]}
  >
    <Text style={styles.resultLabel}>{label}</Text>
    <Text style={[styles.resultValue, { color }]}>{value}</Text>
  </View>
);

/* ================= STYLES ================= */
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#fff" },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },

  examRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    margin: 10,
  },
  examBtn: {
    padding: 8,
    borderWidth: 1,
    borderColor: "#2563eb",
    borderRadius: 6,
  },
  examText: { fontWeight: "700", color: "#2563eb" },

  card: {
    backgroundColor: "#fff",
    margin: 10,
    padding: 10,
    borderWidth: 2,
    borderColor: "#1e40af",
  },

  board: {
    textAlign: "center",
    fontSize: 18,
    fontWeight: "900",
    color: "#1e40af",
  },
  sub: {
    textAlign: "center",
    fontSize: 12,
    fontWeight: "700",
    color: "#555",
  },
  hr: {
    borderBottomWidth: 2,
    borderColor: "#1e40af",
    marginVertical: 10,
  },

  infoRow: { flexDirection: "row", marginBottom: 10 },
  infoLine: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderColor: "#ccc",
    paddingVertical: 4,
  },
  infoLabel: { width: 80, fontWeight: "700", color: "#1e40af" },
  infoValue: { fontWeight: "600" },

  photoBox: {
    width: 100,
    height: 120,
    borderWidth: 2,
    borderColor: "#1e40af",
    marginLeft: 8,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f8fafc",
  },
  photo: { width: "100%", height: "100%" },

  table: { borderWidth: 1, borderColor: "#000" },
  tr: { flexDirection: "row", borderBottomWidth: 1 },
  th: { backgroundColor: "#1e40af" },
  thText: {
    flex: 1,
    padding: 6,
    color: "#fff",
    fontWeight: "700",
    textAlign: "center",
  },
  td: {
    flex: 1,
    padding: 6,
    textAlign: "center",
    fontWeight: "600",
  },
  totalRow: { backgroundColor: "#e5e7eb" },

  resultBox: {
    flexDirection: "row",
    borderWidth: 2,
    borderColor: "#1e40af",
    marginTop: 15,
  },
  resultCol: { flex: 1, alignItems: "center", padding: 8 },
  resultLabel: { fontSize: 10, color: "#555" },
  resultValue: { fontSize: 16, fontWeight: "900" },

  signRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 25,
  },
  sign: { fontSize: 10, fontWeight: "700" },

  btn: {
    marginTop: 20,
    backgroundColor: "#2563eb",
    padding: 12,
    alignItems: "center",
    borderRadius: 6,
  },
});
