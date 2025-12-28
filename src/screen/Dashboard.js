import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Image,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { MaterialIcons, Ionicons, FontAwesome5, Entypo, MaterialCommunityIcons } from "@expo/vector-icons";
import { collection, query, onSnapshot, orderBy, limit, doc, getDoc, where } from "firebase/firestore";
import { db } from "../firebase";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Speech from "expo-speech";
import { useIsFocused } from "@react-navigation/native";
import * as Notifications from "expo-notifications";



Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true, // Notification popup dikhega
    shouldPlaySound: true, // Awaaz aayegi
    shouldSetBadge: true,
  }),
});




/* ---------- UTILS ---------- */
const formatDate = (value) => {
  if (!value) return "";
  try {
    if (value?.toDate) return value.toDate().toLocaleDateString("en-GB");
    return new Date(value).toLocaleDateString("en-GB");
  } catch { return ""; }
};

/* ---------- TRANSLATIONS OBJECT ---------- */
const translations = {
  en: { dashboard: "Dashboard", attendance: "Attendance", homework: "Homework", marks: "Result", fees: "Fees", profile: "Profile", test: "Test", todayAtt: "Today's Attendance", latestHw: "Latest Homework", latestNotice: "Latest Notice", loading: "Loading...", present: "Present ✅", absent: "Absent ❌", vPresent: "is Present today.", vAbsent: "is Absent today.", vHw: "New homework received:", vNotice: "New notice found:", vNoHw: "No new homework today." },
  hi: { dashboard: "डैशबोर्ड", attendance: "उपस्थिति", homework: "होमवर्क", marks: "परिणाम", fees: "फीस", profile: "प्रोफ़ाइल", test: "टेस्ट", todayAtt: "आज की उपस्थिति", latestHw: "नवीनतम होमवर्क", latestNotice: "नवीनतम सूचना", loading: "लोड हो रहा है...", present: "उपस्थित ✅", absent: "अनुपस्थित ❌", vPresent: "आज उपस्थित है।", vAbsent: "आज अनुपस्थित है।", vHw: "के लिए नया होमवर्क मिला है:", vNotice: "आज एक नई सूचना आई है:", vNoHw: "आज कोई नया होमवर्क नहीं है।" }
};

export default function Dashboard({ navigation, route }) {
  const isFocused = useIsFocused();
  const [lang, setLang] = useState("en");
  const [liveStudent, setLiveStudent] = useState(null);
  const [latestHomework, setLatestHomework] = useState(null);
  const [latestNotice, setLatestNotice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [parentId, setParentId] = useState(null);
  const [parentStudents, setParentStudents] = useState([]);
  const [activeStudentId, setActiveStudentId] = useState(null);

  const t = translations[lang];



useEffect(() => {
    const askPermission = async () => {
      const { status } = await Notifications.requestPermissionsAsync();
      if (status !== 'granted') {
        alert("Bhai, notification permission allow kardo warna alert nahi aayega!");
      }
    };
    askPermission();
  }, []);




  useEffect(() => {
    const loadInitialData = async () => {
      const pid = await AsyncStorage.getItem("parentId");
      const savedLang = await AsyncStorage.getItem("appLang");
      if (pid) setParentId(pid);
      if (savedLang) setLang(savedLang);
    };
    loadInitialData();
  }, []);

  /* FIREBASE SYNC */
  useEffect(() => {
    if (!parentId) return;
    const fetchStudents = async () => {
      const parentSnap = await getDoc(doc(db, "parents", parentId));
      if (!parentSnap.exists()) return;
      const ids = parentSnap.data().students || [];
      let list = [];
      for (let sid of ids) {
        const sSnap = await getDoc(doc(db, "students", sid));
        if (sSnap.exists() && !sSnap.data().deletedAt) {
          list.push({ id: sid, name: sSnap.data().name });
        }
      }
      setParentStudents(list);
      if (!activeStudentId && list.length > 0) setActiveStudentId(list[0].id);
      else if (list.length === 0) setLoading(false);
    };
    fetchStudents();
  }, [parentId]);

  useEffect(() => {
    if (!activeStudentId) return;
    const unsub = onSnapshot(doc(db, "students", activeStudentId), (snap) => {
      if (snap.exists()) setLiveStudent({ id: snap.id, ...snap.data() });
      setLoading(false);
    });
    return () => unsub();
  }, [activeStudentId]);

  // Notice Sync (12 Hours Filter)
  useEffect(() => {
    const twelveHoursAgo = new Date(Date.now() - (12 * 60 * 60 * 1000));
    const q = query(collection(db, "notices"), where("date", ">=", twelveHoursAgo), orderBy("date", "desc"));
    return onSnapshot(q, (snap) => {
      if (!snap.empty) {
        const data = snap.docs[0].data();
        if (!data.deletedAt) setLatestNotice(data);
        else setLatestNotice(null);
      } else setLatestNotice(null);
    });
  }, []);

  // Homework Sync (12 Hours Filter)
  useEffect(() => {
    if (!liveStudent?.className) return;
    const twelveHoursAgo = new Date(Date.now() - (12 * 60 * 60 * 1000));
    const q = query(collection(db, "homework"), where("createdAt", ">=", twelveHoursAgo), orderBy("createdAt", "desc"));
    return onSnapshot(q, (snap) => {
      const filtered = snap.docs.map(d => d.data()).filter(h => !h.deletedAt && h.className === liveStudent.className);
      setLatestHomework(filtered[0] || null);
    });
  }, [liveStudent?.className]);

  /* 12 HOUR ATTENDANCE LOGIC (Based on Current Time) */
  const getTodayStatus = () => {
    if (!liveStudent?.attendance) return null;

    const now = new Date();
    const currentHour = now.getHours();

    // Agar raat ke 8 baje (20:00) ke baad ya subah 8 baje se pehle hai, toh hide kar do
    if (currentHour >= 20 || currentHour < 8) return null;

    const month = now.toLocaleString("en-US", { month: "long" });
    const dayKey = `${month}_day_${now.getDate()}`;
    return liveStudent.attendance?.[month]?.[dayKey] || null;
  };

  const announceStatus = () => {
    if (!liveStudent) return;
    Speech.stop();
    const status = getTodayStatus();
    let msg = `${liveStudent.name} `;
    if (status === "P") msg += t.vPresent;
    else if (status === "A") msg += t.vAbsent;
    if (latestNotice) msg += ` . ${t.vNotice} ${latestNotice.title}.`;
    if (latestHomework) msg += ` . ${t.vHw} ${latestHomework.title}.`;
    Speech.speak(msg, { language: lang === "en" ? "en-US" : "hi-IN", rate: 0.9 });
  };

  const Card = ({ title, icon, onPress }) => (
    <TouchableOpacity style={styles.featureCard} onPress={onPress}>
      {icon}
      <Text style={styles.cardTitle}>{title}</Text>
    </TouchableOpacity>
  );

  if (loading || !liveStudent) return <View style={styles.loaderContainer}><ActivityIndicator size="large" color="#2563eb" /></View>;

  return (
    <View style={{ flex: 1 }}>
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.topHeader}>
          <Text style={styles.welcomeText}>{t.dashboard}</Text>
          <TouchableOpacity style={styles.langBtn} onPress={() => setLang(lang === "en" ? "hi" : "en")}>
            <Entypo name="language" size={18} color="#fff" />
            <Text style={styles.langBtnText}>{lang === "en" ? "हिन्दी" : "English"}</Text>
          </TouchableOpacity>
        </View>

        {parentStudents.length > 1 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.switcher}>
            {parentStudents.map((s) => (
              <TouchableOpacity key={s.id} onPress={() => setActiveStudentId(s.id)} style={[styles.studentBtn, activeStudentId === s.id && styles.activeStudentBtn]}>
                <Text style={[styles.studentBtnText, activeStudentId === s.id && { color: "#fff" }]}>{s.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        <View style={styles.profileCard}>
          <Image source={{ uri: liveStudent.photoURL || "https://cdn-icons-png.flaticon.com/512/3135/3135715.png" }} style={styles.avatar} />
          <View style={{ marginLeft: 15, flex: 1 }}>
            <Text style={styles.name}>{liveStudent.name}</Text>
            <Text style={styles.info}>Roll: {liveStudent.rollNumber} | {liveStudent.className}</Text>
          </View>
        </View>

        {getTodayStatus() && (
          <View style={[styles.statusCard, { borderLeftColor: getTodayStatus() === "P" ? "#16a34a" : "#dc2626" }]}>
            <Text style={styles.statusTitle}>📅 {t.todayAtt}</Text>
            <Text style={styles.statusText}>{getTodayStatus() === "P" ? t.present : t.absent}</Text>
          </View>
        )}

        {latestNotice && (
          <View style={[styles.statusCard, { borderLeftColor: "#f59e0b" }]}>
            <Text style={[styles.statusTitle, { color: "#b45309" }]}>🔔 {t.latestNotice}</Text>
            <Text style={styles.statusText}>{latestNotice.title}</Text>
          </View>
        )}

        {latestHomework && (
          <View style={[styles.statusCard, { borderLeftColor: "#2563eb" }]}>
            <Text style={styles.statusTitle}>📘 {t.latestHw}</Text>
            <Text style={styles.statusText}>{latestHomework.title}</Text>
          </View>
        )}

        <View style={styles.grid}>
          <Card title={t.attendance} icon={<MaterialIcons name="event-available" size={30} color="#2563eb" />} onPress={() => navigation.navigate("Attendance", { studentId: activeStudentId })} />
          <Card title={t.homework} icon={<Ionicons name="book-outline" size={30} color="#2563eb" />} onPress={() => navigation.navigate("Homework", { className: liveStudent.className })} />
          <Card title={t.marks} icon={<FontAwesome5 name="chart-line" size={26} color="#2563eb" />} onPress={() => navigation.navigate("Marks", { student: liveStudent })} />
          <Card title={t.fees} icon={<MaterialIcons name="payment" size={30} color="#2563eb" />} onPress={() => navigation.navigate("Fees", { student: liveStudent })} />
          <Card title={t.profile} icon={<Ionicons name="person-outline" size={30} color="#2563eb" />} onPress={() => navigation.navigate("Profile", { student: liveStudent })} />
          <Card title={t.test} icon={<Ionicons name="help-circle-outline" size={30} color="#2563eb" />} onPress={() => navigation.navigate("Test", { student: liveStudent })} />
          <Card title="Application" icon={<Ionicons name="document-text-outline" size={30} color="#2563eb" />} onPress={() => navigation.navigate("StudentApplication", { studentData: liveStudent })} />
        </View>
      </ScrollView>
      <TouchableOpacity style={styles.floatingSpeakBtn} onPress={announceStatus}><MaterialCommunityIcons name="volume-high" size={32} color="#fff" /></TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#dbeafe", padding: 15 },
  loaderContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  topHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  welcomeText: { fontSize: 24, fontWeight: "900", color: "#1e3a8a" },
  langBtn: { backgroundColor: '#2563eb', flexDirection: 'row', paddingHorizontal: 12, paddingVertical: 10, borderRadius: 15, alignItems: 'center' },
  langBtnText: { color: '#fff', fontWeight: '800', marginLeft: 5, fontSize: 13 },
  switcher: { marginBottom: 10 },
  studentBtn: { backgroundColor: "#fff", paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, marginRight: 8 },
  activeStudentBtn: { backgroundColor: "#2563eb" },
  studentBtnText: { fontSize: 13, fontWeight: "700", color: "#1e3a8a" },
  profileCard: { backgroundColor: "#fff", padding: 20, borderRadius: 20, flexDirection: "row", alignItems: "center", marginBottom: 15 },
  avatar: { width: 65, height: 65, borderRadius: 32.5, borderWidth: 2, borderColor: "#2563eb" },
  name: { fontSize: 20, fontWeight: "800", color: "#1e3a8a" },
  info: { fontSize: 13, fontWeight: "600", color: "#475569" },
  statusCard: { backgroundColor: "#fff", padding: 15, borderRadius: 15, marginBottom: 15, borderLeftWidth: 8 },
  statusTitle: { fontSize: 14, fontWeight: "800", color: "#1e3a8a" },
  statusText: { fontSize: 16, fontWeight: "700", color: "#334155", marginTop: 4 },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", paddingBottom: 100 },
  featureCard: { backgroundColor: "#fff", width: "48%", paddingVertical: 25, borderRadius: 20, alignItems: "center", marginBottom: 15 },
  cardTitle: { marginTop: 10, fontSize: 15, fontWeight: "800", color: "#1e3a8a" },
  floatingSpeakBtn: { position: 'absolute', bottom: 30, right: 20, backgroundColor: '#2563eb', width: 65, height: 65, borderRadius: 32.5, justifyContent: 'center', alignItems: 'center', elevation: 12 },
});