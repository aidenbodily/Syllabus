import { cloneElement, useEffect, useId, useRef } from 'react';
import Icon from './Icon.jsx';

export function PageHeader({ title, description, children }) {
  return (
    <header className="page-title-row">
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {children}
    </header>
  );
}

export function Notice({ children, error = false }) {
  if (!children) return null;
  return (
    <p role={error ? 'alert' : 'status'} className={error ? 'notice notice-error' : 'notice'}>
      {children}
    </p>
  );
}

export function EmptyState({ title, children, action, label }) {
  return (
    <div className="empty-state">
      <h3>{title}</h3>
      <p>{children}</p>
      {action && (
        <button type="button" className="text-button" onClick={action}>
          {label}
          <Icon name="arrow" size={16} />
        </button>
      )}
    </div>
  );
}

// A native dialog handles Escape, traps keyboard focus, and returns focus to
// the opener. Content and form logic stay in the component that owns the data.
export function Modal({ title, onClose, children }) {
  const dialog = useRef(null);
  useEffect(() => {
    const element = dialog.current;
    const opener = document.activeElement;
    element.showModal();
    return () => {
      element.close();
      opener?.focus();
    };
  }, []);
  return (
    <dialog
      ref={dialog}
      className="dialog"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      aria-labelledby="modal-title"
    >
      <div className="dialog-heading">
        <h2 id="modal-title">{title}</h2>
        <button type="button" className="icon-button" aria-label="Close dialog" onClick={onClose}>
          <Icon name="close" />
        </button>
      </div>
      {children}
    </dialog>
  );
}

export function Field({ label, children, className = '' }) {
  const id = useId();
  return (
    <div className={`form-field ${className}`}>
      <label htmlFor={id}>{label}</label>
      {cloneElement(children, { id })}
    </div>
  );
}

// Search box with a visually hidden label, used above each list.
export function SearchField({ label, inputRef, ...props }) {
  return (
    <label className="search-field">
      <Icon name="search" />
      <span className="sr-only">{label}</span>
      <input ref={inputRef} type="search" {...props} />
    </label>
  );
}
