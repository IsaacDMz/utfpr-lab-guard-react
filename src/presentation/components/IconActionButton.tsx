import type { ButtonHTMLAttributes } from 'react';
import { LoaderCircle, type LucideIcon } from 'lucide-react';
import styles from './IconActionButton.module.css';

interface IconActionButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'aria-label'> {
  icon: LucideIcon;
  label: string;
  variant?: 'default' | 'danger' | 'warning';
  loading?: boolean;
}

export function IconActionButton({ icon: Icon, label, variant = 'default', loading = false, disabled, className = '', title, ...props }: IconActionButtonProps) {
  return <button {...props} type="button" className={`${styles.button} ${styles[variant]} ${className}`} aria-label={label} title={title ?? label} aria-busy={loading || undefined} disabled={disabled || loading}>
    {loading ? <LoaderCircle size={17} className={styles.spinner} aria-hidden="true" /> : <Icon size={17} aria-hidden="true" />}
  </button>;
}
