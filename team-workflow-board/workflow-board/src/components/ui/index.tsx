import React from "react";

interface ButtonProps {
  children: React.ReactNode;
  type?: "button" | "submit" | "reset";
  variant?: "primary" | "secondary" | "destructive";
  size?: "sm" | "md" | "lg";
  onClick?: () => void;
}

export function Button({
  children,
  type,
  variant = "primary",
  size = "md",
  onClick,
}: ButtonProps) {
  return (
    <button type={type} className={`btn ${variant} size-${size}`} onClick={onClick}>
      {children}
    </button>
  );
}

interface TextInputProps {
  label: string;
  name?: string;
  placeholder?: string;
  required?: boolean;
  value?: string;
  defaultValue?: string;
  error?: string;
  onChange?: (value: string) => void;
}

export function TextInput({
  label,
  name,
  placeholder,
  required,
  value,
  defaultValue,
  error,
  onChange,
}: TextInputProps) {
  const id = React.useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        name={name}
        placeholder={placeholder}
        required={required}
        value={value}
        defaultValue={defaultValue}
        onChange={(event) => onChange?.(event.currentTarget.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
      />
      {error && (
        <small id={`${id}-error`} role="alert">
          {error}
        </small>
      )}
    </div>
  );
}

interface TextAreaProps {
  label: string;
  name: string;
  rows: number;
  defaultValue: string;
}

export function TextArea({ label, name, rows, defaultValue }: TextAreaProps) {
  const id = React.useId();
  return (
    <label className="field" htmlFor={id}>
      {label}
      <textarea id={id} name={name} rows={rows} defaultValue={defaultValue} />
    </label>
  );
}

interface SelectProps {
  label: string;
  options: string[];
  name?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
}

export function Select({
  label,
  options,
  name,
  value,
  defaultValue,
  onChange,
}: SelectProps) {
  const id = React.useId();
  return (
    <label className="field" htmlFor={id}>
      {label}
      <select
        id={id}
        name={name}
        value={value}
        defaultValue={defaultValue}
        onChange={(event) => onChange?.(event.currentTarget.value)}
      >
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </label>
  );
}
export function Tag({ children }: { children: React.ReactNode }) {
  return <span className="tag">{children}</span>;
}
export function Card({ children }: { children: React.ReactNode }) {
  return <article className="task-card">{children}</article>;
}
interface ModalProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

export function Modal({ title, onClose, children }: ModalProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const closeRef = React.useRef(onClose);
  React.useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);
  React.useEffect(() => {
    const old = document.activeElement;
    const focusable = () =>
      Array.from(
        ref.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]),input:not([disabled]),textarea:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])',
        ) ?? [],
      );
    (
      ref.current?.querySelector<HTMLElement>("input, textarea, select") ??
      focusable()[0]
    )?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeRef.current();
        return;
      }
      if (e.key === "Tab") {
        const items = focusable();
        if (!items.length) return;
        const first = items[0],
          last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("keydown", key);
      if (old instanceof HTMLElement) old.focus();
    };
  }, []);
  return (
    <div className="overlay">
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        ref={ref}
      >
        <div className="modal-head">
          <h2 id="modal-title">{title}</h2>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
        </div>
        {children}
      </div>
    </div>
  );
}
export function Toast({ message }: { message: string }) {
  return message ? (
    <div className="toast" role="status">
      {message}
    </div>
  ) : null;
}
