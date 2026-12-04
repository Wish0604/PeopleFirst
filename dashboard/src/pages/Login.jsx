import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { getRoleLabel, AUTHORITY_ROLES } from '../constants/authorityRoles';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const navigate = useNavigate();
  const { user, role, signIn, signInTemp, resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedRole, setSelectedRole] = useState('ADMIN');

  useEffect(() => {
    if (user && role && AUTHORITY_ROLES.includes(role)) {
      navigate('/', { replace: true });
    }
  }, [user, role, navigate]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setStatus('');

    if (!email.trim() || !password.trim()) {
      setError('Enter both email and password.');
      return;
    }

    setIsSubmitting(true);

    try {
      await signIn(email.trim(), password);
      navigate('/', { replace: true });
    } catch (loginError) {
      setError(loginError.message || 'Unable to sign in.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTempLogin = async (roleToUse = selectedRole) => {
    setError('');
    setStatus('');
    setIsSubmitting(true);

    try {
      const demoEmail = email.trim() || `demo.${roleToUse.toLowerCase()}@peoplefirst.gov`;
      await signInTemp(roleToUse, demoEmail);
      setStatus(`Logged in via Temp Auth as ${getRoleLabel(roleToUse)}.`);
      navigate('/', { replace: true });
    } catch (tempError) {
      setError(tempError.message || 'Unable to sign in with temp auth.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetPassword = async () => {
    setError('');
    setStatus('');

    if (!email.trim()) {
      setError('Enter your email first to reset the password.');
      return;
    }

    try {
      await resetPassword(email.trim());
      setStatus('Password reset email sent.');
    } catch (resetError) {
      setError(resetError.message || 'Unable to send password reset email.');
    }
  };

  return (
    <div className="auth-shell">
      <section className="auth-card">
        <p className="auth-kicker">Authority login</p>
        <h1>PeopleFirst Control System</h1>
        <p className="muted">
          Sign in with a verified Collector, NDRF, or Admin account to manage alerts,
          logistics, and response coordination.
        </p>

        <form className="auth-form" onSubmit={handleSubmit}>
          <label>
            Email
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              placeholder="authority@example.gov"
            />
          </label>

          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              placeholder="••••••••"
            />
          </label>

          <button className="auth-button" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Signing in...' : 'Login'}
          </button>
        </form>

        <div className="auth-temp-section" style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
          <p className="muted" style={{ marginBottom: '8px', fontSize: '13px' }}>
            ⚡ Fast Access / Demo Mode:
          </p>
          <div style={{ display: 'flex', gap: '8px', marginBottom: '10px' }}>
            <select
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              style={{
                flex: 1,
                padding: '10px',
                borderRadius: '8px',
                background: 'rgba(0,0,0,0.3)',
                color: '#fff',
                border: '1px solid rgba(255,255,255,0.2)'
              }}
            >
              {AUTHORITY_ROLES.map((r) => (
                <option key={r} value={r} style={{ background: '#111', color: '#fff' }}>
                  {getRoleLabel(r)} ({r})
                </option>
              ))}
            </select>
          </div>
          <button
            className="auth-link-button"
            type="button"
            style={{
              width: '100%',
              background: 'linear-gradient(135deg, #2563eb, #3b82f6)',
              color: '#ffffff',
              fontWeight: '600',
              border: 'none',
              padding: '12px',
              borderRadius: '10px',
              cursor: 'pointer'
            }}
            onClick={() => handleTempLogin()}
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Authenticating...' : '⚡ Quick Demo Login (Temp Auth)'}
          </button>
        </div>

        <div className="auth-actions">
          <button className="auth-link-button" type="button" onClick={handleResetPassword}>
            Forgot Password?
          </button>
        </div>

        {status ? <p className="auth-status auth-status--success">{status}</p> : null}
        {error ? <p className="auth-status auth-status--error">{error}</p> : null}

        <div className="auth-note">
          <span className="muted">Supported authority roles:</span>
          <div className="auth-role-list">
            {AUTHORITY_ROLES.map((authorityRole) => (
              <span key={authorityRole} className="role-pill" style={{ cursor: 'pointer' }} onClick={() => handleTempLogin(authorityRole)}>
                {getRoleLabel(authorityRole)}
              </span>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}