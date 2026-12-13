import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Trash2 } from 'lucide-react';

interface DeleteButtonProps {
  label: string; // What screen readers hear, such as "Delete Evening Walk".
  question: string;
  onDelete: () => Promise<boolean>; // False if it could not be deleted.
  children?: ReactNode; // Text next to the icon, if any.
}

// Asks first, because deleting cannot be undone. Put it in a wrapping flex row:
// the question takes a line of its own.
export default function DeleteButton({ label, question, onDelete, children }: DeleteButtonProps) {
  const [step, setStep] = useState<'closed' | 'asking' | 'busy' | 'failed'>('closed');
  const opener = useRef<HTMLButtonElement>(null);
  const keep = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  const isOpen = step !== 'closed';

  useEffect(() => {
    if (isOpen) keep.current?.focus();
    else if (wasOpen.current) opener.current?.focus();
    wasOpen.current = isOpen;
  }, [isOpen]);

  const confirm = async () => {
    setStep('busy');
    const isDeleted = await onDelete();
    setStep(isDeleted ? 'closed' : 'failed');
    // The button usually goes with what it deleted, so give the keyboard a place to be.
    if (isDeleted) document.getElementById('main')?.focus({ preventScroll: true });
  };

  if (!isOpen) {
    return (
      <button ref={opener} className="btn btn-sm btn-ghost delete-open" aria-label={label} onClick={() => setStep('asking')}>
        <Trash2 size={18} aria-hidden="true" />
        {children}
      </button>
    );
  }

  return (
    <div
      role="group"
      aria-label={label}
      className="delete-confirm"
      onKeyDown={e => e.key === 'Escape' && step !== 'busy' && setStep('closed')}
    >
      <p role={step === 'failed' ? 'alert' : undefined}>
        {step === 'failed' ? "That wasn't deleted. Check your connection and try again." : question}
      </p>
      <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
        <button className="btn btn-sm btn-crisis" disabled={step === 'busy'} onClick={confirm}>Delete</button>
        <button
          ref={keep}
          className="btn btn-sm btn-secondary"
          disabled={step === 'busy'}
          onClick={() => setStep('closed')}
        >
          Keep
        </button>
      </div>
    </div>
  );
}
