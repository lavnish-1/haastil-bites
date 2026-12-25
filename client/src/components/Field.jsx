import { useId } from 'react';

// A label, an input and its error message. Pass <option>s as children for a dropdown.
export default function Field({ label, error, children, ...inputProps }) {
  const id = useId();
  const Input = children ? 'select' : 'input';

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <Input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        {...inputProps}
      >
        {children}
      </Input>
      {error && (
        <p id={`${id}-error`} className="field-error">
          {error}
        </p>
      )}
    </div>
  );
}
