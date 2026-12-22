import { cloneElement, useId } from 'react';

// Connects a label, a control and its error message for screen readers.
export default function Field({ label, error, className = '', children }) {
  const id = useId();
  return (
    <div className={`field ${className}`}>
      <label htmlFor={id}>{label}</label>
      {cloneElement(children, {
        id,
        'aria-invalid': Boolean(error),
        'aria-describedby': error ? `${id}-error` : undefined,
      })}
      {error && <p className="field-error" id={`${id}-error`}>{error}</p>}
    </div>
  );
}
