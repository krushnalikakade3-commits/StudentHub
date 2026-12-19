import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  Mail,
  Pencil,
  RefreshCw,
  Save,
  ShieldCheck,
  X,
} from 'lucide-react';
import ErrorMessage from '../components/ErrorMessage';
import { useAuth } from '../context/authContext';
import { getApiErrorMessage } from '../services/api';
import {
  changePassword,
  getProfile,
  updateProfile,
} from '../services/profileService';
import './Profile.css';

const getInitials = (fullName = '') => {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SH';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const toProfileFormState = (userRecord) => ({
  fullName: userRecord?.fullName || '',
  university: userRecord?.university || '',
  major: userRecord?.major || '',
  academicYear: userRecord?.academicYear || '',
  bio: userRecord?.bio || '',
});

/**
 * Student Profile page for viewing/editing academic information and updating password securely.
 */
function Profile() {
  const { user: authUser, updateUser } = useAuth();

  const [profile, setProfile] = useState(authUser || null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Academic profile edit state
  const [isEditing, setIsEditing] = useState(false);
  const [profileForm, setProfileForm] = useState(() => toProfileFormState(authUser));
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Security / change password state
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: '',
  });
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const fetchProfileData = useCallback(async () => {
    setIsLoading(true);
    setLoadError('');
    try {
      const data = await getProfile();
      setProfile(data.user);
      setProfileForm(toProfileFormState(data.user));
    } catch (err) {
      setLoadError(getApiErrorMessage(err, 'Failed to load your student profile.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isCancelled = false;

    const loadProfile = async () => {
      try {
        const data = await getProfile();
        if (!isCancelled) {
          setProfile(data.user);
          setProfileForm(toProfileFormState(data.user));
          setLoadError('');
        }
      } catch (err) {
        if (!isCancelled) {
          setLoadError(getApiErrorMessage(err, 'Failed to load your student profile.'));
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    loadProfile();

    return () => {
      isCancelled = true;
    };
  }, []);

  const handleProfileChange = (e) => {
    const { name, value } = e.target;
    setProfileForm((prev) => ({ ...prev, [name]: value }));
    if (profileError) setProfileError('');
    if (profileSuccess) setProfileSuccess('');
  };

  const handleStartEdit = () => {
    setProfileForm(toProfileFormState(profile));
    setProfileError('');
    setProfileSuccess('');
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    if (isSavingProfile) return;
    setProfileForm(toProfileFormState(profile));
    setProfileError('');
    setIsEditing(false);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();

    const trimmedName = profileForm.fullName.trim();
    if (trimmedName.length < 2) {
      setProfileError('Full name is required and must be at least 2 characters.');
      return;
    }
    if (trimmedName.length > 80) {
      setProfileError('Full name cannot exceed 80 characters.');
      return;
    }
    if (profileForm.bio.trim().length > 300) {
      setProfileError('Bio cannot exceed 300 characters.');
      return;
    }

    setIsSavingProfile(true);
    setProfileError('');
    setProfileSuccess('');

    try {
      const data = await updateProfile({
        fullName: trimmedName,
        university: profileForm.university.trim(),
        major: profileForm.major.trim(),
        academicYear: profileForm.academicYear.trim(),
        bio: profileForm.bio.trim(),
      });

      setProfile(data.user);
      setProfileForm(toProfileFormState(data.user));
      updateUser(data.user);
      setIsEditing(false);
      setProfileSuccess(data.message || 'Profile updated successfully.');
    } catch (err) {
      setProfileError(getApiErrorMessage(err, 'Unable to update your profile.'));
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswordForm((prev) => ({ ...prev, [name]: value }));
    if (passwordError) setPasswordError('');
    if (passwordSuccess) setPasswordSuccess('');
  };

  const handleSubmitPassword = async (e) => {
    e.preventDefault();

    const { currentPassword, newPassword, confirmNewPassword } = passwordForm;
    if (!currentPassword || !newPassword || !confirmNewPassword) {
      setPasswordError('Please fill in your current password, new password, and confirmation.');
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }
    if (newPassword === currentPassword) {
      setPasswordError('New password must be different from your current password.');
      return;
    }

    setIsChangingPassword(true);
    setPasswordError('');
    setPasswordSuccess('');

    try {
      const data = await changePassword({
        currentPassword,
        newPassword,
        confirmNewPassword,
      });

      setPasswordForm({
        currentPassword: '',
        newPassword: '',
        confirmNewPassword: '',
      });
      setShowCurrentPw(false);
      setShowNewPw(false);
      setShowConfirmPw(false);
      setPasswordSuccess(data.message || 'Password updated successfully.');
    } catch (err) {
      setPasswordError(getApiErrorMessage(err, 'Unable to update your password.'));
    } finally {
      setIsChangingPassword(false);
    }
  };

  if (isLoading) {
    return (
      <div className="profile-loading surface-card" role="status" aria-live="polite">
        <div className="loader-spinner" aria-hidden="true" />
        <p className="loader-text">Loading your student profile...</p>
      </div>
    );
  }

  if (loadError && !profile) {
    return (
      <div className="profile-error-card surface-card">
        <ErrorMessage message={loadError} />
        <button type="button" className="profile-btn-secondary" onClick={fetchProfileData}>
          <RefreshCw size={15} />
          <span>Retry</span>
        </button>
      </div>
    );
  }

  const displayName = profile?.fullName || 'Student';
  const initials = getInitials(displayName);

  return (
    <div className="profile-page">
      {loadError && (
        <ErrorMessage message={loadError} />
      )}

      {/* Profile Overview Header */}
      <section className="profile-hero surface-card" aria-label="Student Profile Overview">
        <div className="profile-hero-identity">
          <div className="profile-avatar-lg" aria-hidden="true">
            {initials}
          </div>

          <div className="profile-hero-text">
            <h2>{displayName}</h2>
            <p className="profile-hero-email">
              <Mail size={14} aria-hidden="true" />
              <span>{profile?.email}</span>
            </p>
            {(profile?.university || profile?.major || profile?.academicYear) && (
              <div className="profile-hero-tags">
                {profile.university && <span className="profile-pill">{profile.university}</span>}
                {profile.major && <span className="profile-pill is-blue">{profile.major}</span>}
                {profile.academicYear && <span className="profile-pill">{profile.academicYear}</span>}
              </div>
            )}
          </div>
        </div>

        {!isEditing && (
          <button type="button" className="profile-btn-primary" onClick={handleStartEdit}>
            <Pencil size={16} />
            <span>Edit Profile</span>
          </button>
        )}
      </section>

      <div className="profile-grid">
        {/* Profile Information Card */}
        <section className="profile-card surface-card" aria-label="Profile Information">
          <header className="profile-card-header">
            <div className="profile-card-title">
              <span className="profile-card-icon" aria-hidden="true">
                <GraduationCap size={18} />
              </span>
              <div>
                <h3>Profile Information</h3>
                <p>Manage your academic background and personal bio</p>
              </div>
            </div>

            {!isEditing && (
              <button
                type="button"
                className="profile-btn-secondary"
                onClick={handleStartEdit}
              >
                <Pencil size={14} />
                <span>Edit</span>
              </button>
            )}
          </header>

          {profileSuccess && (
            <div className="profile-success-banner" role="status">
              <CheckCircle2 size={18} aria-hidden="true" />
              <span>{profileSuccess}</span>
            </div>
          )}

          {isEditing ? (
            <form className="profile-form" onSubmit={handleSaveProfile} noValidate>
              <ErrorMessage message={profileError} />

              <div className="profile-form-row">
                <div className="profile-field">
                  <label htmlFor="profile-fullName">Full Name *</label>
                  <input
                    id="profile-fullName"
                    name="fullName"
                    type="text"
                    maxLength={80}
                    placeholder="Your full name"
                    value={profileForm.fullName}
                    onChange={handleProfileChange}
                  />
                </div>

                <div className="profile-field">
                  <label htmlFor="profile-email">Email Address</label>
                  <input
                    id="profile-email"
                    type="email"
                    value={profile?.email || ''}
                    disabled
                    aria-describedby="profile-email-note"
                  />
                  <span id="profile-email-note" className="profile-field-hint">
                    Email address is tied to your account sign-in.
                  </span>
                </div>
              </div>

              <div className="profile-form-row">
                <div className="profile-field">
                  <label htmlFor="profile-university">University</label>
                  <input
                    id="profile-university"
                    name="university"
                    type="text"
                    maxLength={120}
                    placeholder="e.g., Stanford University"
                    value={profileForm.university}
                    onChange={handleProfileChange}
                  />
                </div>

                <div className="profile-field">
                  <label htmlFor="profile-major">Major / Department</label>
                  <input
                    id="profile-major"
                    name="major"
                    type="text"
                    maxLength={100}
                    placeholder="e.g., Computer Science"
                    value={profileForm.major}
                    onChange={handleProfileChange}
                  />
                </div>
              </div>

              <div className="profile-field">
                <label htmlFor="profile-academicYear">Academic Year</label>
                <input
                  id="profile-academicYear"
                  name="academicYear"
                  type="text"
                  maxLength={50}
                  placeholder="e.g., 3rd Year / Junior"
                  value={profileForm.academicYear}
                  onChange={handleProfileChange}
                />
              </div>

              <div className="profile-field">
                <div className="profile-field-label-row">
                  <label htmlFor="profile-bio">Bio</label>
                  <span className="profile-char-count">{profileForm.bio.length}/300</span>
                </div>
                <textarea
                  id="profile-bio"
                  name="bio"
                  rows={3}
                  maxLength={300}
                  placeholder="Share your study interests, career focus, or semester goals..."
                  value={profileForm.bio}
                  onChange={handleProfileChange}
                />
              </div>

              <div className="profile-form-actions">
                <button
                  type="button"
                  className="profile-btn-secondary"
                  onClick={handleCancelEdit}
                  disabled={isSavingProfile}
                >
                  <X size={15} />
                  <span>Cancel</span>
                </button>
                <button
                  type="submit"
                  className="profile-btn-primary"
                  disabled={isSavingProfile}
                >
                  <Save size={15} />
                  <span>{isSavingProfile ? 'Saving...' : 'Save Changes'}</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="profile-details-grid">
              <div className="profile-detail-item">
                <span className="profile-detail-label">Full Name</span>
                <span className="profile-detail-value">{profile?.fullName}</span>
              </div>

              <div className="profile-detail-item">
                <span className="profile-detail-label">Email Address</span>
                <span className="profile-detail-value">{profile?.email}</span>
              </div>

              <div className="profile-detail-item">
                <span className="profile-detail-label">University</span>
                <span
                  className={`profile-detail-value ${!profile?.university ? 'is-muted' : ''}`}
                >
                  {profile?.university || 'Not specified'}
                </span>
              </div>

              <div className="profile-detail-item">
                <span className="profile-detail-label">Major / Department</span>
                <span className={`profile-detail-value ${!profile?.major ? 'is-muted' : ''}`}>
                  {profile?.major || 'Not specified'}
                </span>
              </div>

              <div className="profile-detail-item is-full">
                <span className="profile-detail-label">Academic Year</span>
                <span
                  className={`profile-detail-value ${!profile?.academicYear ? 'is-muted' : ''}`}
                >
                  {profile?.academicYear || 'Not specified'}
                </span>
              </div>

              <div className="profile-detail-item is-full">
                <span className="profile-detail-label">Bio</span>
                <span className={`profile-detail-value ${!profile?.bio ? 'is-muted' : ''}`}>
                  {profile?.bio || 'No bio added yet. Click Edit Profile to introduce yourself.'}
                </span>
              </div>
            </div>
          )}
        </section>

        {/* Account Security Card */}
        <section className="profile-card surface-card" aria-label="Account Security">
          <header className="profile-card-header">
            <div className="profile-card-title">
              <span className="profile-card-icon is-blue" aria-hidden="true">
                <ShieldCheck size={18} />
              </span>
              <div>
                <h3>Account Security</h3>
                <p>Verify your current password to set a new password</p>
              </div>
            </div>
          </header>

          {passwordSuccess && (
            <div className="profile-success-banner" role="status">
              <CheckCircle2 size={18} aria-hidden="true" />
              <span>{passwordSuccess}</span>
            </div>
          )}

          <form className="profile-form" onSubmit={handleSubmitPassword} noValidate>
            <ErrorMessage message={passwordError} />

            <div className="profile-field">
              <label htmlFor="profile-current-password">Current Password</label>
              <div className="profile-password-wrap">
                <Lock size={15} className="profile-field-icon" aria-hidden="true" />
                <input
                  id="profile-current-password"
                  name="currentPassword"
                  type={showCurrentPw ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter current password"
                  value={passwordForm.currentPassword}
                  onChange={handlePasswordChange}
                />
                <button
                  type="button"
                  className="profile-eye-btn"
                  onClick={() => setShowCurrentPw((prev) => !prev)}
                  aria-label={showCurrentPw ? 'Hide current password' : 'Show current password'}
                >
                  {showCurrentPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div className="profile-field">
              <label htmlFor="profile-new-password">New Password</label>
              <div className="profile-password-wrap">
                <Lock size={15} className="profile-field-icon" aria-hidden="true" />
                <input
                  id="profile-new-password"
                  name="newPassword"
                  type={showNewPw ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Minimum 6 characters"
                  value={passwordForm.newPassword}
                  onChange={handlePasswordChange}
                />
                <button
                  type="button"
                  className="profile-eye-btn"
                  onClick={() => setShowNewPw((prev) => !prev)}
                  aria-label={showNewPw ? 'Hide new password' : 'Show new password'}
                >
                  {showNewPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div className="profile-field">
              <label htmlFor="profile-confirm-password">Confirm New Password</label>
              <div className="profile-password-wrap">
                <Lock size={15} className="profile-field-icon" aria-hidden="true" />
                <input
                  id="profile-confirm-password"
                  name="confirmNewPassword"
                  type={showConfirmPw ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Re-enter new password"
                  value={passwordForm.confirmNewPassword}
                  onChange={handlePasswordChange}
                />
                <button
                  type="button"
                  className="profile-eye-btn"
                  onClick={() => setShowConfirmPw((prev) => !prev)}
                  aria-label={
                    showConfirmPw ? 'Hide confirm password' : 'Show confirm password'
                  }
                >
                  {showConfirmPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div className="profile-form-actions">
              <button
                type="submit"
                className="profile-btn-primary"
                disabled={isChangingPassword}
              >
                <Lock size={15} />
                <span>{isChangingPassword ? 'Updating Password...' : 'Change Password'}</span>
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}

export default Profile;
