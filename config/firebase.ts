import { initializeApp, getApp, getApps } from 'firebase/app';
import { initializeAuth, getReactNativePersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import AsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
  apiKey: "AIzaSyCh2tGMXZ8gHndsTnjdz7eshQJENVyZiPM",
  authDomain: "blended-learning-89dc5.firebaseapp.com",
  projectId: "blended-learning-89dc5",
  storageBucket: "blended-learning-89dc5.firebasestorage.app",
  messagingSenderId: "162503863099",
  appId: "1:162503863099:web:e4090d0205170a7923651e"
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage)
});

const db = getFirestore(app);
const storage = getStorage(app);

export { app, auth, db, storage };
