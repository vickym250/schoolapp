import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  Alert,
  ActivityIndicator,
  SafeAreaView
} from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera"; // 🔥 Naya Camera API
import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import { db } from "../firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase/storage";

export default function StudentApplication({ navigation, route }) {
  const { studentData } = route.params || {};
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraVisible, setCameraVisible] = useState(false);
  const [image, setImage] = useState(null);
  const [uploading, setUploading] = useState(false);
  const cameraRef = useRef(null);

  if (!permission) return <View />; // Loading permissions

  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <Text style={{ textAlign: 'center', marginBottom: 10 }}>We need your permission to show the camera</Text>
        <TouchableOpacity onPress={requestPermission} style={styles.btn}><Text style={{color:'#fff'}}>Grant Permission</Text></TouchableOpacity>
      </View>
    );
  }

  // 1. Photo Click Karne ka Function
  const takePicture = async () => {
    if (cameraRef.current) {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.5 });
      setImage(photo.uri);
      setCameraVisible(false);
    }
  };

  // 2. Firebase par Upload karne ka Function
  const uploadAndSubmit = async () => {
    if (!image) return;
    setUploading(true);
    try {
      const storage = getStorage();
      const response = await fetch(image);
      const blob = await response.blob();
      const fileRef = ref(storage, `applications/${studentData.id}_${Date.now()}.jpg`);
      
      await uploadBytes(fileRef, blob);
      const url = await getDownloadURL(fileRef);

      await addDoc(collection(db, "applications"), {
        studentId: studentData.id,
        studentName: studentData.name,
        photoURL: url,
        status: "pending",
        createdAt: serverTimestamp(),
      });

      Alert.alert("Success", "Application Sent!");
      navigation.goBack();
    } catch (e) {
      Alert.alert("Error", "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  // 🔥 AGAR CAMERA OPEN HAI TO PURA SCREEN CAMERA DIKHEGA
  if (cameraVisible) {
    return (
      <View style={{ flex: 1 }}>
        <CameraView style={{ flex: 1 }} ref={cameraRef}>
          <View style={styles.cameraOverlay}>
            <TouchableOpacity onPress={() => setCameraVisible(false)} style={styles.closeBtn}>
              <Ionicons name="close" size={35} color="#fff" />
            </TouchableOpacity>
            
            <TouchableOpacity onPress={takePicture} style={styles.captureBtn}>
              <View style={styles.captureInternal} />
            </TouchableOpacity>
          </View>
        </CameraView>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>Submit Application</Text>
      
      <View style={styles.previewBox}>
        {image ? (
          <Image source={{ uri: image }} style={styles.fullImg} />
        ) : (
          <Text style={{color:'#94a3b8'}}>No Photo Taken</Text>
        )}
      </View>

      <View style={styles.row}>
        <TouchableOpacity style={styles.btnAction} onPress={() => setCameraVisible(true)}>
          <Ionicons name="camera" size={24} color="#fff" />
          <Text style={styles.btnLabel}>Open Full Camera</Text>
        </TouchableOpacity>
      </View>

      {image && (
        <TouchableOpacity style={styles.sendBtn} onPress={uploadAndSubmit} disabled={uploading}>
          {uploading ? <ActivityIndicator color="#fff" /> : <Text style={styles.sendText}>Send to School</Text>}
        </TouchableOpacity>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8fafc", padding: 20, alignItems: 'center' },
  title: { fontSize: 22, fontWeight: '900', color: '#1e3a8a', marginVertical: 20 },
  previewBox: { width: '100%', height: 350, backgroundColor: '#fff', borderRadius: 20, justifyContent: 'center', alignItems: 'center', overflow: 'hidden', borderWidth: 1, borderColor: '#e2e8f0', marginBottom: 20 },
  fullImg: { width: '100%', height: '100%', resizeMode: 'cover' },
  cameraOverlay: { flex: 1, backgroundColor: 'transparent', justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 50 },
  captureBtn: { width: 80, height: 80, borderRadius: 40, backgroundColor: 'rgba(255,255,255,0.3)', justifyContent: 'center', alignItems: 'center', borderWidth: 4, borderColor: '#fff' },
  captureInternal: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#fff' },
  closeBtn: { position: 'absolute', top: 50, left: 20 },
  btnAction: { backgroundColor: '#2563eb', padding: 15, borderRadius: 15, flexDirection: 'row', alignItems: 'center', width: '100%', justifyContent: 'center' },
  btnLabel: { color: '#fff', fontWeight: '800', marginLeft: 10 },
  sendBtn: { backgroundColor: '#16a34a', width: '100%', padding: 20, borderRadius: 15, marginTop: 15, alignItems: 'center' },
  sendText: { color: '#fff', fontSize: 18, fontWeight: '900' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  btn: { backgroundColor: '#2563eb', padding: 15, borderRadius: 10 }
});