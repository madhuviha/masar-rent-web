import { useStore } from '../lib/store.jsx';
import s from './Toast.module.css';

export default function Toast() {
  const { toast } = useStore();
  if (!toast) return null;
  return <div key={toast.id} className={`${s.toast} ${s[toast.tone]}`} role="status">{toast.text}</div>;
}
