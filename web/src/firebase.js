import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

// Public Firebase web config. These values are safe to ship in the browser —
// access is governed by Firestore security rules (see firestore.rules), not by
// hiding this config. Project: feynman-method-7522.
const firebaseConfig = {
  apiKey: "AIzaSyASEPOizFAGA_vstiF6COp8Gb3DdEAtdtY",
  authDomain: "feynman-method-7522.firebaseapp.com",
  projectId: "feynman-method-7522",
  storageBucket: "feynman-method-7522.firebasestorage.app",
  messagingSenderId: "697756071721",
  appId: "1:697756071721:web:fb0a15648082c1ccee6938",
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
