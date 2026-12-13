import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import { ArrowRight, ChevronRight, Heart, MessageCircle, Target, Users, Wind } from 'lucide-react';
import Breathe from '../components/Breathe';
import Figure, { HEAD, HEART, SHOULDER, THROAT, type Point } from '../components/Figure';
import HabitTick from '../components/HabitTick';
import Week from '../components/Week';
import { useApp } from '../contexts/AppContext';
import { useAuth } from '../contexts/AuthContext';
import { findMood } from '../lib/moods';
import { useToday } from '../lib/useToday';

// What can be done from here, and where each belongs on the figure.
const PLACES: { label: string; icon: typeof Heart; at: Point | null; to?: string }[] = [
  { label: 'Log a mood', icon: Heart, at: HEAD, to: '/mood' },
  { label: 'Talk it out', icon: MessageCircle, at: THROAT, to: '/chat' },
  { label: 'Take a breath', icon: Wind, at: HEART },
  { label: 'Keep a habit', icon: Target, at: SHOULDER, to: '/habits' },
  { label: 'Support rooms', icon: Users, at: null, to: '/support' },
];

function greeting() {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function Dashboard() {
  const { state, toggleHabit } = useApp();
  const { state: authState } = useAuth();
  const today = useToday();
  const [isBreathing, setIsBreathing] = useState(false);
  const [near, setNear] = useState<string | null>(null); // The place being pointed at.
  const { moods, habits } = state;
  const latest = moods[0];
  const isNewUser = moods.length === 0 && habits.length === 0;
  const done = habits.filter(habit => habit.completed).length;

  const place = ({ label, icon: Icon, at, to }: (typeof PLACES)[number], isSpot: boolean) => {
    const props = {
      onPointerEnter: () => setNear(label),
      onPointerLeave: () => setNear(null),
      onFocus: () => setNear(label),
      onBlur: () => setNear(null),
      // The points on the figure repeat the list, so only the list is announced.
      ...(isSpot
        ? { className: `spot${near === label ? ' is-near' : ''}`, 'data-at': at!.join(), tabIndex: -1, 'aria-hidden': true }
        : { className: `pill${near === label ? ' is-near' : ''}` }),
    };
    const content = isSpot ? (
      <>
        <i />
        <span>{label}</span>
      </>
    ) : (
      <>
        <Icon size={20} aria-hidden="true" />
        {label}
        <ChevronRight size={18} aria-hidden="true" />
      </>
    );
    return to ? (
      <Link key={label} to={to} {...props}>{content}</Link>
    ) : (
      <button key={label} onClick={() => setIsBreathing(true)} {...props}>{content}</button>
    );
  };

  return (
    <div className="page">
      <section className="stage">
        <Figure
          className="stage-figure"
          score={(latest && findMood(latest.mood)?.value) ?? 8}
          zoom={near ? 1.62 : 1.5}
          lift={0.08}
          focus={PLACES.find(({ label }) => label === near)?.at}
          glow={near ? 0.9 : 0.35}
        >
          {PLACES.filter(({ at }) => at).map(item => place(item, true))}
        </Figure>
        <div className="stage-text">
          <h1 className="display">
            {greeting()}, <span className="hero-name">{authState.user!.name}</span>
          </h1>
          <p className="lead">
            {isNewUser
              ? "Let's start your wellness journey. This figure changes with how you feel."
              : latest
                ? `You felt ${latest.mood} ${formatDistanceToNow(latest.timestamp, { addSuffix: true })}. How is it now?`
                : 'How are you feeling right now?'}
          </p>
        </div>
        <div className="card stage-panel">
          <h2>What would help right now?</h2>
          {PLACES.map(item => place(item, false))}
        </div>
      </section>
      {isBreathing && <Breathe onClose={() => setIsBreathing(false)} />}

      <div className="split">
        {moods.length > 0 && (
          <section aria-labelledby="week-title" className="card">
            <div className="section-head">
              <h2 id="week-title">Your week</h2>
              <Link to="/mood" className="more">
                See the chart <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
            <Week moods={moods} today={today} />
          </section>
        )}
        <section aria-labelledby="habits-title" className="card">
          <div className="section-head">
            <h2 id="habits-title">Today's habits</h2>
            <Link to="/habits" className="more">
              {habits.length > 0 ? `${done} of ${habits.length} done` : 'Choose one'} <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
          {habits.length > 0 ? (
            <ul className="plain">
              {habits.slice(0, 5).map(habit => (
                <li key={habit.id} className="quick-habit">
                  <HabitTick name={habit.name} isDone={habit.completed} onToggle={() => toggleHabit(habit.id)} />
                  <span>{habit.name}</span>
                  {habit.streak > 1 && <span className="muted">{habit.streak} days in a row</span>}
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">Something small works best: a short walk, or five slow breaths.</p>
          )}
        </section>
      </div>
    </div>
  );
}
