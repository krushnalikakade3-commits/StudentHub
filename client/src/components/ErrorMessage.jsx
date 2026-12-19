import { AlertCircle } from 'lucide-react';

/**
 * Reusable error banner for displaying validation and API error feedback.
 */
function ErrorMessage({ message }) {
  if (!message) return null;

  return (
    <div className="error-banner" role="alert">
      <AlertCircle size={18} className="error-banner-icon" />
      <span>{message}</span>
    </div>
  );
}

export default ErrorMessage;
