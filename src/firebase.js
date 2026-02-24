import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
    apiKey: "AIzaSyCJu6NUXDDZOYyluleAtUVoZOXZMbbPd6U",
    authDomain: "ai-coder-47fac.firebaseapp.com",
    projectId: "ai-coder-47fac",
    storageBucket: "ai-coder-47fac.firebasestorage.app",
    messagingSenderId: "559589076444",
    appId: "1:559589076444:web:131c9d360a80050e093319",
    measurementId: "G-ZVPWXRVS62"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export default app;
