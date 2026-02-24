import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { FiX, FiUser, FiMail, FiCalendar, FiLock, FiSave, FiEye, FiEyeOff } from 'react-icons/fi';

const AVATARS = ['🧑‍💻', '👩‍💻', '🧑‍🔬', '👨‍🎨', '🧙‍♂️', '🦸', '🤖', '👾', '🐱', '🦊', '🐼', '🦄'];

export default function ProfileModal({ onClose }) {
    const { user, updateProfile, changePassword, logout } = useAuth();
    const [name, setName] = useState(user?.name || '');
    const [bio, setBio] = useState(user?.bio || '');
    const [avatar, setAvatar] = useState(user?.avatar || '🧑‍💻');
    const [saveMsg, setSaveMsg] = useState('');

    // Password change
    const [showPwSection, setShowPwSection] = useState(false);
    const [pwForm, setPwForm] = useState({ current: '', next: '', confirm: '' });
    const [showPw, setShowPw] = useState(false);
    const [pwMsg, setPwMsg] = useState('');

    const setPw = (f) => (e) => setPwForm(p => ({ ...p, [f]: e.target.value }));

    const handleSave = () => {
        if (!name.trim()) { setSaveMsg('Name cannot be empty.'); return; }
        updateProfile({ name: name.trim(), avatar, bio });
        setSaveMsg('✓ Profile saved!');
        setTimeout(() => setSaveMsg(''), 2500);
    };

    const handlePwChange = () => {
        setPwMsg('');
        if (!pwForm.current) { setPwMsg('Enter your current password.'); return; }
        if (pwForm.next.length < 6) { setPwMsg('New password must be at least 6 chars.'); return; }
        if (pwForm.next !== pwForm.confirm) { setPwMsg('Passwords do not match.'); return; }
        try {
            changePassword({ currentPassword: pwForm.current, newPassword: pwForm.next });
            setPwMsg('✓ Password changed!');
            setPwForm({ current: '', next: '', confirm: '' });
            setTimeout(() => setPwMsg(''), 2500);
        } catch (e) {
            setPwMsg(e.message);
        }
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-panel" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <div className="modal-title"><FiUser size={16} /> Profile</div>
                    <button className="modal-close" onClick={onClose}><FiX size={18} /></button>
                </div>

                <div className="modal-body">
                    {/* Avatar */}
                    <div className="profile-avatar-section">
                        <div className="profile-avatar-current">{avatar}</div>
                        <div className="profile-avatar-grid">
                            {AVATARS.map(a => (
                                <button
                                    key={a}
                                    className={`avatar-option ${a === avatar ? 'active' : ''}`}
                                    onClick={() => setAvatar(a)}
                                    title={a}
                                >
                                    {a}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Name */}
                    <div className="settings-row">
                        <label className="settings-label"><FiUser size={13} /> Display Name</label>
                        <input
                            className="settings-input"
                            value={name}
                            onChange={e => setName(e.target.value)}
                            placeholder="Your name"
                        />
                    </div>

                    {/* Bio */}
                    <div className="settings-row">
                        <label className="settings-label">Bio</label>
                        <textarea
                            className="settings-input settings-textarea"
                            value={bio}
                            onChange={e => setBio(e.target.value)}
                            placeholder="Tell us about yourself..."
                            rows={2}
                        />
                    </div>

                    {/* Email (read only) */}
                    {user?.email && (
                        <div className="settings-row">
                            <label className="settings-label"><FiMail size={13} /> Email</label>
                            <input className="settings-input" value={user.email} readOnly disabled />
                        </div>
                    )}

                    {/* Joined */}
                    {user?.joinedAt && (
                        <div className="settings-row profile-meta">
                            <FiCalendar size={12} />
                            <span>Joined {new Date(user.joinedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
                        </div>
                    )}

                    {saveMsg && <div className={`settings-msg ${saveMsg.startsWith('✓') ? 'success' : 'error'}`}>{saveMsg}</div>}

                    <button className="settings-save-btn" onClick={handleSave}>
                        <FiSave size={14} /> Save Profile
                    </button>

                    {/* Change Password */}
                    {!user?.isGuest && (
                        <div className="profile-pw-section">
                            <button className="settings-toggle-btn" onClick={() => setShowPwSection(s => !s)}>
                                <FiLock size={13} /> {showPwSection ? 'Hide' : 'Change Password'}
                            </button>
                            {showPwSection && (
                                <div className="profile-pw-fields">
                                    {['current', 'next', 'confirm'].map((f, i) => (
                                        <div key={f} className="settings-row">
                                            <label className="settings-label">
                                                {f === 'current' ? 'Current Password' : f === 'next' ? 'New Password' : 'Confirm New'}
                                            </label>
                                            <div className="login-pw-wrap">
                                                <input
                                                    type={showPw ? 'text' : 'password'}
                                                    className="settings-input"
                                                    value={pwForm[f]}
                                                    onChange={setPw(f)}
                                                    placeholder="••••••••"
                                                />
                                                {i === 0 && (
                                                    <button type="button" className="login-eye" onClick={() => setShowPw(s => !s)}>
                                                        {showPw ? <FiEyeOff size={14} /> : <FiEye size={14} />}
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                    {pwMsg && <div className={`settings-msg ${pwMsg.startsWith('✓') ? 'success' : 'error'}`}>{pwMsg}</div>}
                                    <button className="settings-save-btn secondary" onClick={handlePwChange}>Update Password</button>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Logout */}
                    <button className="settings-logout-btn" onClick={() => { logout(); onClose(); }}>
                        Sign Out
                    </button>
                </div>
            </div>
        </div>
    );
}
