import { initializeApp } from "../node_modules/firebase/app";
import { 
  getFirestore, 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  updateDoc, 
  query, 
  where, 
  getDocs 
} from "../node_modules/firebase/firestore";

// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyALU6L2duyO7iloHZG-R1cc6tUyAhTjdew",
  authDomain: "huroom-afc64.firebaseapp.com",
  projectId: "huroom-afc64",
  storageBucket: "huroom-afc64.firebasestorage.app",
  messagingSenderId: "547846826203",
  appId: "1:547846826203:web:92401166b99f8027cf84fe",
  measurementId: "G-3457CC0PMJ"
};


const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// 필요한 Firestore 함수들을 내보냅니다.
export { firebaseConfig, db, collection, doc, setDoc, getDoc, updateDoc, query, where, getDocs };