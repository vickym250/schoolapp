import React, { useEffect, useState } from "react";
import { ActivityIndicator, View, Image, Text } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { Provider as PaperProvider } from "react-native-paper";
import * as Notifications from "expo-notifications";
import { doc, getDoc } from "firebase/firestore"; 
import { db } from "./src/firebase"; 

import { navigationRef } from "./src/navigationRef";

// SCREENS
import LoginScreen from "./src/screen/LoginScreen";
import Dashboard from "./src/screen/Dashboard";
import AttendanceScreen from "./src/screen/AttendanceScreen";
import HomeworkScreen from "./src/screen/HomeworkScreen";
import MarksScreen from "./src/screen/MarksScreen";
import FeesScreen from "./src/screen/FeesScreen";
import ProfileScreen from "./src/screen/ProfileScreen";
import TestPage from "./src/screen/Test";
import QuestionsPage from "./src/screen/QuestionsPage";
import FeesReceiptScreen from "./src/screen/FeesRecipt";
import StudentApplication from "./src/screen/StudentApplication";

const Stack = createNativeStackNavigator();

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export default function App() {
  const [student, setStudent] = useState(null);
  const [schoolInfo, setSchoolInfo] = useState({ 
    name: "Dashboard", 
    logo: null, 
    affiliation: "" 
  });

  /* 🏫 FETCH SCHOOL SETTINGS FROM FIREBASE */
  useEffect(() => {
    const fetchSchoolData = async () => {
      try {
        // Screenshot ke mutabiq: collection "settings" aur doc "schoolDetails"
        const schoolSnap = await getDoc(doc(db, "settings", "schoolDetails"));
        if (schoolSnap.exists()) {
          const data = schoolSnap.data();
          setSchoolInfo({
            name: data.name || "School Name",
            logo: data.logoUrl || null,
            affiliation: data.affiliation || ""
          });
        }
      } catch (error) {
        console.error("Error fetching school details:", error);
      }
    };
    fetchSchoolData();
  }, []);

  /* 🔔 NOTIFICATION CLICK */
  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response?.notification?.request?.content?.data;
      if (!navigationRef.isReady()) return;

      if (data?.screen) {
        navigationRef.navigate(data.screen, { studentId: data?.studentId || null });
      }
    });
    return () => sub.remove();
  }, []);

  return (
    <PaperProvider>
      <NavigationContainer ref={navigationRef}>
        <Stack.Navigator
          initialRouteName="Login"
          screenOptions={{
            headerStyle: { backgroundColor: "#2563eb" },
            headerTintColor: "#fff",
            headerTitleStyle: { fontWeight: "800" },
          }}
        >
          {/* 🔐 LOGIN */}
          <Stack.Screen name="Login" options={{ headerShown: false }}>
            {(props) => <LoginScreen {...props} setStudent={setStudent} />}
          </Stack.Screen>

          {/* 🏠 DASHBOARD - Custom Header with Logo & Name */}
          <Stack.Screen 
            name="Dashboard" 
            options={{ 
              headerTitle: () => (
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  {schoolInfo.logo && (
                    <Image 
                      source={{ uri: schoolInfo.logo }} 
                      style={{ width: 35, height: 35, borderRadius: 5, backgroundColor: '#fff', marginRight: 10 }} 
                    />
                  )}
                  <View>
                    <Text style={{ color: '#fff', fontWeight: '900', fontSize: 16 }}>
                      {schoolInfo.name}
                    </Text>
                    {schoolInfo.affiliation ? (
                      <Text style={{ color: '#dbeafe', fontSize: 10, fontWeight: '600' }}>
                        {schoolInfo.affiliation}
                      </Text>
                    ) : null}
                  </View>
                </View>
              ),
            }}
          >
            {(props) => <Dashboard {...props} student={student} setStudent={setStudent} />}
          </Stack.Screen>

          {/* 📅 OTHER SCREENS */}
          <Stack.Screen name="Attendance" component={AttendanceScreen} />
          <Stack.Screen name="Homework" component={HomeworkScreen} />
          <Stack.Screen name="Marks" component={MarksScreen} />
          <Stack.Screen name="Fees" component={FeesScreen} />
          <Stack.Screen name="Profile" component={ProfileScreen} />
          <Stack.Screen name="Test" component={TestPage} />
          <Stack.Screen name="TestDetails" component={QuestionsPage} />
          <Stack.Screen name="FeesReceipt" component={FeesReceiptScreen} />
          <Stack.Screen name="StudentApplication" component={StudentApplication} />
        </Stack.Navigator>
      </NavigationContainer>
    </PaperProvider>
  );
}