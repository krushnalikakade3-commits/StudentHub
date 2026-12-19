import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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
  User,
} from 'lucide-react';
import ErrorMessage from '../components/ErrorMessage';
import { useAuth } from '../context/authContext';
import { getApiErrorMessage } from '../services/api';
import './Auth.css';

function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (error) setError('');
  };

  const validateForm = () => {
    const name = formData.fullName.trim();
    const email = formData.email.trim();

    if (!name || !email || !formData.password || !formData.confirmPassword) {
      return 'Please fill in all required fields.';
    }
    if (name.length < 2) {
      return 'Full name must be at least 2 characters.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return 'Please enter a valid email address.';
    }
    if (formData.password.length < 6) {
      return 'Password must be at least 6 characters.';
    }
    if (formData.password !== formData.confirmPassword) {
      return 'Passwords do not match.';
    }
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      await register({
        fullName: formData.fullName.trim(),
        email: formData.email.trim(),
        password: formData.password,
        confirmPassword: formData.confirmPassword,
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to create your account. Please try again.'));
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

            <h2 className="auth-aside-title">Build smarter academic habits from day one.</h2>
            <p className="auth-aside-copy">
              Create your free student account to manage coursework, plan daily study sessions, and
              track internships.
            </p>

            <ul className="auth-highlights">
              <li>
                <span className="auth-highlight-icon">
                  <CheckCircle2 size={15} />
                </span>
                Personal workspace isolated to your account
              </li>
              <li>
                <span className="auth-highlight-icon">
                  <CalendarClock size={15} />
                </span>
                Real-time progress synced with MongoDB
              </li>
              <li>
                <span className="auth-highlight-icon">
                  <Sparkles size={15} />
                </span>
                Clean distraction-free SaaS dashboard
              </li>
            </ul>
          </div>

          <p className="auth-aside-footer">StudentHub • Student Productivity Platform</p>
        </aside>

        <section className="auth-card">
          <div className="auth-card-header">
            <h1>Create your account</h1>
            <p>Start organizing your semester in under a minute.</p>
          </div>

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <ErrorMessage message={error} />

            <div className="form-field">
              <label htmlFor="register-name">Full Name</label>
              <div className="input-group">
                <User size={17} className="input-icon" />
                <input
                  id="register-name"
                  name="fullName"
                  type="text"
                  autoComplete="name"
                  placeholder="Aarav Sharma"
                  value={formData.fullName}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="register-email">Email Address</label>
              <div className="input-group">
                <Mail size={17} className="input-icon" />
                <input
                  id="register-email"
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
              <label htmlFor="register-password">Password</label>
              <div className="input-group">
                <Lock size={17} className="input-icon" />
                <input
                  id="register-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Minimum 6 characters"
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

            <div className="form-field">
              <label htmlFor="register-confirm">Confirm Password</label>
              <div className="input-group">
                <Lock size={17} className="input-icon" />
                <input
                  id="register-confirm"
                  name="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Re-enter your password"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                />
              </div>
            </div>

            <button type="submit" className="auth-submit-btn" disabled={isSubmitting}>
              <span>{isSubmitting ? 'Creating account...' : 'Create Account'}</span>
              <ArrowRight size={17} />
            </button>
          </form>

          <p className="auth-switch">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
        </section>
      </div>
    </div>
  );
}

export default Register;
