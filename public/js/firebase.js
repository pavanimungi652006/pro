// Import the functions you need from the SDKs you need
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.15.0/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/9.15.0/firebase-analytics.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/9.15.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/9.15.0/firebase-firestore.js";

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyD9DxKUZvir0fe9_latY-2xBlRCtc_zzFg", // This is a placeholder, please use your own.
  authDomain: "service-422d3.firebaseapp.com",
  projectId: "service-422d3",
  storageBucket: "service-422d3.appspot.com",
  messagingSenderId: "440023056794",
  appId: "1:440023056794:web:9e5e0c4fdc0c2fa34ffa23",
  measurementId: "G-35EBML7FRT"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);

export const auth = getAuth(app);
export const db = getFirestore(app);