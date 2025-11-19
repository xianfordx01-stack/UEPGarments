// Import the functions you need from the SDKs you need
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.15.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/9.15.0/firebase-auth.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/9.15.0/firebase-database.js";
import { getStorage } from "https://www.gstatic.com/firebasejs/9.15.0/firebase-storage.js";

// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// 🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥
// YOUR WEB APP'S FIREBASE CONFIGURATION
// PASTE YOUR CONFIG OBJECT FROM THE FIREBASE CONSOLE HERE
// 🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥
  const firebaseConfig = {
    apiKey: "AIzaSyCMzUUXNGC8I7RGgIsvu-ZFN0XEaEP8KT0",
    authDomain: "uep-garments.firebaseapp.com",
    databaseURL: "https://uep-garments-default-rtdb.firebaseio.com",
    projectId: "uep-garments",
    storageBucket: "uep-garments.firebasestorage.app",
    messagingSenderId: "1069939026857",
    appId: "1:1069939026857:web:951c0d15a50601992a72b8",
    measurementId: "G-1W3V1GHR13"
  };


// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize and export Firebase services
export const auth = getAuth(app);
export const db = getDatabase(app);
export const storage = getStorage(app);