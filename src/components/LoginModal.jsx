import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { FiCpu, FiMail, FiLock, FiUser, FiEye, FiEyeOff, FiArrowRight } from 'react-icons/fi';

export default function LoginModal() {
    const { login, signup, loginAsGuest } = useAuth();
    const [tab, setTab] = useState('login'); // 'login' | 'signup'
    const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
    const [showPw, setShowPw] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const set = (field) => (e) => setForm(f => ({ ...f, [field]: e.target.value }));

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            if (tab === 'login') {
                await login({ email: form.email, password: form.password });
            } else {
                if (!form.name.trim()) throw new Error('Please enter your name.');
                if (!form.email.includes('@')) throw new Error('Please enter a valid email.');
                if (form.password.length < 6) throw new Error('Password must be at least 6 characters.');
                if (form.password !== form.confirm) throw new Error('Passwords do not match.');
                await signup({ name: form.name.trim(), email: form.email, password: form.password });
            }
        } catch (err) {
            // Map Firebase error codes to friendly messages
            const code = err.code || '';
            if (code === 'auth/user-not-found' || code === 'auth/invalid-credential') {
                setError('No account found with this email. Please sign up first.');
            } else if (code === 'auth/wrong-password') {
                setError('Incorrect password. Please try again.');
            } else if (code === 'auth/email-already-in-use') {
                setError('An account with this email already exists. Please sign in.');
            } else if (code === 'auth/invalid-email') {
                setError('Please enter a valid email address.');
            } else if (code === 'auth/too-many-requests') {
                setError('Too many attempts. Please wait a moment and try again.');
            } else if (code === 'auth/network-request-failed') {
                setError('Network error. Please check your internet connection.');
            } else {
                setError(err.message || 'Something went wrong. Please try again.');
            }
        } finally {
            setLoading(false);
        }
    };


    return (
        <div className="login-overlay">
            <div className="login-bg-shapes">
                <div className="bg-shape s1" />
                <div className="bg-shape s2" />
                <div className="bg-shape s3" />
            </div>

            <div className="login-card">
                {/* Logo */}
                <div className="login-logo">
                    <div className="login-logo-icon"><FiCpu size={26} /></div>
                    <div>
                        <h1 className="login-logo-title">AI <span>Coder</span></h1>
                        <p className="login-logo-sub">Your AI-Powered IDE</p>
                    </div>
                </div>

                {/* Tabs */}
                <div className="login-tabs">
                    <button className={`login-tab ${tab === 'login' ? 'active' : ''}`} onClick={() => { setTab('login'); setError(''); }}>
                        Sign In
                    </button>
                    <button className={`login-tab ${tab === 'signup' ? 'active' : ''}`} onClick={() => { setTab('signup'); setError(''); }}>
                        Sign Up
                    </button>
                </div>

                {/* Form */}
                <form className="login-form" onSubmit={handleSubmit}>
                    {tab === 'signup' && (
                        <div className="login-field">
                            <label><FiUser size={13} /> Name</label>
                            <input type="text" placeholder="Your full name" value={form.name} onChange={set('name')} autoFocus />
                        </div>
                    )}
                    <div className="login-field">
                        <label><FiMail size={13} /> Email</label>
                        <input type="email" placeholder="you@example.com" value={form.email} onChange={set('email')} autoFocus={tab === 'login'} />
                    </div>
                    <div className="login-field">
                        <label><FiLock size={13} /> Password</label>
                        <div className="login-pw-wrap">
                            <input type={showPw ? 'text' : 'password'} placeholder={tab === 'signup' ? 'Min. 6 characters' : 'Your password'} value={form.password} onChange={set('password')} />
                            <button type="button" className="login-eye" onClick={() => setShowPw(s => !s)}>
                                {showPw ? <FiEyeOff size={14} /> : <FiEye size={14} />}
                            </button>
                        </div>
                    </div>
                    {tab === 'signup' && (
                        <div className="login-field">
                            <label><FiLock size={13} /> Confirm Password</label>
                            <div className="login-pw-wrap">
                                <input type={showPw ? 'text' : 'password'} placeholder="Re-enter password" value={form.confirm} onChange={set('confirm')} />
                            </div>
                        </div>
                    )}

                    {error && <div className="login-error">{error}</div>}

                    <button className="login-submit" type="submit" disabled={loading}>
                        {loading ? 'Please wait...' : tab === 'login' ? 'Sign In' : 'Create Account'}
                        {!loading && <FiArrowRight size={15} />}
                    </button>
                </form>

                <div className="login-divider"><span>or</span></div>

                <button className="login-guest" onClick={loginAsGuest}>
                    Continue as Guest
                </button>

                <p className="login-switch">
                    {tab === 'login' ? "Don't have an account? " : 'Already have an account? '}
                    <button type="button" onClick={() => { setTab(tab === 'login' ? 'signup' : 'login'); setError(''); }}>
                        {tab === 'login' ? 'Sign Up' : 'Sign In'}
                    </button>
                </p>
            </div>
        </div>
    );
}
