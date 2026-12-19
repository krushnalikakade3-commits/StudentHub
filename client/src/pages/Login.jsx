import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  Mail,
  Sparkles,
} from 'lucide-react';
import ErrorMessage from '../components/ErrorMessage';
import { useAuth } from '../context/authContext';
import { getApiErrorMessage } from '../services/api';
import './Auth.css';

function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectPath = location.state?.from?.pathname || '/dashboard';

  const [formData, setFormData] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const trimmedEmail = formData.email.trim();
    if (!trimmedEmail || !formData.password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      await login({ email: trimmedEmail, password: formData.password });
      navigate(redirectPath, { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to sign in. Please check your credentials.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-container">
        <aside className="auth-aside">
          <div>
            <div className="auth-brand">
              <span className="auth-brand-badge">
                <GraduationCap size={22} />
              </span>
              <span className="auth-brand-text">
                Student<strong>Hub</strong>
              </span>
            </div>

            <h2 className="auth-aside-title">Stay ahead of every deadline and study goal.</h2>
            <p className="auth-aside-copy">
              Organize assignments, plan focused study blocks, and track internship applications in
              one calm academic workspace.
            </p>

            <ul className="auth-highlights">
              <li>
                <span className="auth-highlight-icon">
                  <CheckCircle2 size={15} />
                </span>
                Assignment priorities &amp; due-date tracking
              </li>
              <li>
                <span className="auth-highlight-icon">
                  <CalendarClock size={15} />
                </span>
                Daily study goals with progress insights
              </li>
              <li>
                <span className="auth-highlight-icon">
                  <Sparkles size={15} />
                </span>
                Internship tracker built for college students
              </li>
            </ul>
          </div>

          <p className="auth-aside-footer">StudentHub • Student Productivity Platform</p>
        </aside>

        <section className="auth-card">
          <div className="auth-card-header">
            <h1>Welcome back</h1>
            <p>Sign in to access your StudentHub dashboard.</p>
          </div>

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <ErrorMessage message={error} />

            <div className="form-field">
              <label htmlFor="login-email">Email Address</label>
              <div className="input-group">
                <Mail size={17} className="input-icon" />
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@university.edu"
                  value={formData.email}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="login-password">Password</label>
              <div className="input-group">
                <Lock size={17} className="input-icon" />
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={handleChange}
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <button type="submit" className="auth-submit-btn" disabled={isSubmitting}>
              <span>{isSubmitting ? 'Signing in...' : 'Sign In'}</span>
              <ArrowRight size={17} />
            </button>
          </form>

          <p className="auth-switch">
            New to StudentHub? <Link to="/register">Create an account</Link>
          </p>
        </section>
      </div>
    </div>
  );
}

export default Login;
