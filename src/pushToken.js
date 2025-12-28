import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import { Platform } from "react-native";

// 🔔 Foreground notification enable
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export const getPushToken = async () => {
  try {
    if (!Device.isDevice) {
      console.log("❌ Real device required");
      return null;
    }

    // 🔐 Permission
    const { status: existingStatus } =
      await Notifications.getPermissionsAsync();

    let finalStatus = existingStatus;

    if (existingStatus !== "granted") {
      const { status } =
        await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== "granted") {
      console.log("❌ Notification permission denied");
      return null;
    }

    // 🤖 ANDROID CHANNEL (VERY IMPORTANT)
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("default", {
        name: "default",
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
      });
    }

    // ✅ REAL FCM TOKEN (DEV BUILD / APK)
    const token = (await Notifications.getDevicePushTokenAsync()).data;

    console.log("✅ FCM PUSH TOKEN:", token);
    return token;

  } catch (err) {
    console.log("❌ PUSH TOKEN ERROR:", err);
    return null;
  }
};
