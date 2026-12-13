import { useEffect } from 'react';
import { X } from 'lucide-react';
import s from './ui.module.css';

export function PageHead({ title, subtitle, children }) {
  return (
    <header className={s.pageHead}>
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {children && <div className={s.actions}>{children}</div>}
    </header>
  );
}

export function Card({ title, extra, children, className = '' }) {
  return (
    <section className={`${s.card} ${className}`}>
      {(title || extra) && (
        <div className={s.cardHead}>
          {title && <h2>{title}</h2>}
          {extra && <div className={s.extra}>{extra}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export function Stat({ label, value, tone }) {
  return (
    <div className={s.stat}>
      <span>{label}</span>
      <b className={tone ? s[tone] : ''}>{value}</b>
    </div>
  );
}

const PILL = {
  rented: ['Rented', 'navy'], available: ['Available', 'ok'], overdue: ['Overdue', 'bad'],
  maintenance: ['Maintenance', 'warn'], open: ['Open', 'navy'], closed: ['Closed', 'muted'],
  paid: ['Paid', 'ok'], unpaid: ['Unpaid', 'bad'], planned: ['Planned', 'info'],
  'in progress': ['In progress', 'warn'], done: ['Done', 'ok'], blocked: ['Blocked', 'bad'],
  active: ['Active', 'ok'], extrakm: ['Extra km', 'warn'], ontime: ['On time', 'ok'],
};

export function Pill({ status, children }) {
  const [label, tone] = PILL[status] || [status, 'muted'];
  return <span className={`${s.pill} ${s[tone]}`}>{children || label}</span>;
}

export function Button({ variant = 'secondary', icon: Icon, children, className = '', ...props }) {
  return (
    <button type="button" {...props} className={`${s.btn} ${s[variant] || ''} ${className}`}>
      {Icon && <Icon size={16} aria-hidden="true" />}{children}
    </button>
  );
}

export function Modal({ title, onClose, children, footer, wide }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className={s.shade} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`${s.modal} ${wide ? s.wide : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className={s.modalHead}>
          <h2>{title}</h2>
          <button type="button" className={s.close} aria-label="Close" onClick={onClose}><X size={18} /></button>
        </div>
        <div className={s.modalBody}>{children}</div>
        {footer && <div className={s.modalFoot}>{footer}</div>}
      </div>
    </div>
  );
}

export function Field({ label, error, children, full }) {
  return (
    <label className={`${s.field} ${full ? s.full : ''}`}>
      <span>{label}</span>
      {children}
      {error && <em role="alert">{error}</em>}
    </label>
  );
}

export function Empty({ children }) {
  return <p className={s.empty}>{children}</p>;
}

export function Bar({ value, max = 100, tone }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return <span className={s.bar}><i className={tone ? s[tone] : ''} style={{ width: `${pct}%` }} /></span>;
}
