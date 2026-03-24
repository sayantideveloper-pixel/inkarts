import type { InputHTMLAttributes } from 'react';

interface InputFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  icon?: string;
}

const InputField = ({ label, error, icon, id, ...rest }: InputFieldProps) => {
  return (
    <div className="input-group">
      <label htmlFor={id} className="input-label">
        {icon && <span className="input-icon">{icon}</span>}
        {label}
      </label>
      <input
        id={id}
        className={`input-field ${error ? 'input-error' : ''}`}
        {...rest}
      />
      {error && <p className="input-error-text">{error}</p>}
    </div>
  );
};

export default InputField;
