import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { auth, db } from '../firebase';
import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signInAnonymously,
    signOut,
    updatePassword,
    EmailAuthProvider,
    reauthenticateWithCredential,
    onAuthStateChanged,
} from 'firebase/auth';
import {
    doc, setDoc, getDoc, updateDoc, serverTimestamp,
} from 'firebase/firestore';

const AuthContext = createContext(null);

// Build a user object from Firebase Auth + Firestore profile
function buildUser(firebaseUser, profile = {}) {
    return {
        id: firebaseUser.uid,
        email: firebaseUser.email || '',
        name: profile.name || firebaseUser.displayName || (firebaseUser.isAnonymous ? 'Guest User' : 'User'),
        avatar: profile.avatar || (firebaseUser.isAnonymous ? '👤' : '🧑‍💻'),
        bio: profile.bio || '',
        joinedAt: profile.joinedAt?.toDate?.()?.toISOString() || new Date().toISOString(),
        isGuest: firebaseUser.isAnonymous || false,
    };
}

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true); // true while Firebase restores session

    // Auto-restore session when app loads
    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
            if (firebaseUser) {
                if (firebaseUser.isAnonymous) {
                    setUser(buildUser(firebaseUser, {}));
                } else {
                    try {
                        const snap = await getDoc(doc(db, 'users', firebaseUser.uid));
                        setUser(buildUser(firebaseUser, snap.exists() ? snap.data() : {}));
                    } catch {
                        setUser(buildUser(firebaseUser, {}));
                    }
                }
            } else {
                setUser(null);
            }
            setLoading(false);
        });
        return unsubscribe;
    }, []);

    // ── Sign Up ──────────────────────────────────────────────────────────
    const signup = useCallback(async ({ name, email, password }) => {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        await setDoc(doc(db, 'users', cred.user.uid), {
            name,
            email,
            avatar: '🧑‍💻',
            bio: '',
            joinedAt: serverTimestamp(),
        });
    }, []);

    // ── Sign In ──────────────────────────────────────────────────────────
    const login = useCallback(async ({ email, password }) => {
        await signInWithEmailAndPassword(auth, email, password);
    }, []);

    // ── Guest (Anonymous) ────────────────────────────────────────────────
    const loginAsGuest = useCallback(async () => {
        await signInAnonymously(auth);
    }, []);

    // ── Sign Out ─────────────────────────────────────────────────────────
    const logout = useCallback(async () => {
        await signOut(auth);
    }, []);

    // ── Update Profile ───────────────────────────────────────────────────
    const updateProfile = useCallback(async ({ name, avatar, bio }) => {
        const firebaseUser = auth.currentUser;
        if (firebaseUser && !firebaseUser.isAnonymous) {
            await updateDoc(doc(db, 'users', firebaseUser.uid), { name, avatar, bio });
        }
        setUser(prev => ({ ...prev, name, avatar, bio }));
    }, []);

    // ── Change Password ──────────────────────────────────────────────────
    const changePassword = useCallback(async ({ currentPassword, newPassword }) => {
        const firebaseUser = auth.currentUser;
        if (!firebaseUser) throw new Error('Not logged in.');
        if (firebaseUser.isAnonymous) throw new Error('Guests cannot change passwords.');
        const credential = EmailAuthProvider.credential(firebaseUser.email, currentPassword);
        await reauthenticateWithCredential(firebaseUser, credential);
        await updatePassword(firebaseUser, newPassword);
    }, []);

    return (
        <AuthContext.Provider value={{
            user, loading,
            login, signup, loginAsGuest, logout,
            updateProfile, changePassword,
        }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
    return ctx;
}
