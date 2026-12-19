/**
 * Reusable centered loading spinner used during session checks and async page transitions.
 */
function Loader({ message = 'Loading...' }) {
  return (
    <div className="loader-screen" role="status" aria-live="polite">
      <div className="loader-spinner" aria-hidden="true" />
      <p className="loader-text">{message}</p>
    </div>
  );
}

export default Loader;
