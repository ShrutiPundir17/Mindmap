import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { prefersStillness } from '../lib/shader';
import Orb from './Orb';

// The same rhythm as on the crisis support page.
const STEPS = [
  { name: 'Breathe in', seconds: 4, scale: 1 },
  { name: 'Hold', seconds: 4, scale: 1 },
  { name: 'Breathe out', seconds: 6, scale: 0.62 },
];

// A full-screen breathing exercise. It goes on until the person has had enough.
export default function Breathe({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [second, setSecond] = useState(-3); // Three seconds to settle first.

  useEffect(() => {
    if (!dialog.current!.open) dialog.current!.showModal();
    const timer = setInterval(() => setSecond(s => s + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  const round = STEPS.reduce((sum, { seconds }) => sum + seconds, 0);
  let into = ((second % round) + round) % round;
  const step = STEPS.find(({ seconds }) => {
    if (into < seconds) return true;
    into -= seconds;
    return false;
  })!;
  const isWaiting = second < 0;
  const rounds = Math.floor(Math.max(0, second) / round);

  return (
    <dialog ref={dialog} className="breathe" aria-labelledby="breathe-title" onClose={onClose}>
      <h2 id="breathe-title" className="sr-only">Breathing exercise</h2>
      <button className="btn btn-ghost icon-btn breathe-close" aria-label="Close breathing exercise" onClick={() => dialog.current!.close()}>
        <X size={24} aria-hidden="true" />
      </button>
      <div
        className="breathe-orb"
        style={
          prefersStillness()
            ? undefined
            : {
                transform: `scale(${isWaiting ? 0.62 : step.scale})`,
                transitionDuration: `${isWaiting ? 1 : step.seconds}s`,
              }
        }
      >
        <i />
        <i />
        <Orb score={5} intensity={1} />
      </div>
      <p className="breathe-step" role="status">{isWaiting ? 'Get comfortable' : step.name}</p>
      <p className="breathe-count" aria-hidden="true">{isWaiting ? '' : step.seconds - into}</p>
      <p className="breathe-rounds">
        {rounds === 0 ? 'In for 4, hold for 4, out for 6.' : `${rounds} ${rounds === 1 ? 'round' : 'rounds'} done. Stop whenever you like.`}
      </p>
    </dialog>
  );
}
