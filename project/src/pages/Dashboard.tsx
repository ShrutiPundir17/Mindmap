import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import { ArrowRight, MessageCircle, Plus, Users, Wind } from 'lucide-react';
import Breathe from '../components/Breathe';
import HabitTick from '../components/HabitTick';
import Orb from '../components/Orb';
import Week from '../components/Week';
import { useApp } from '../contexts/AppContext';
import { useAuth } from '../contexts/AuthContext';
import { findMood } from '../lib/moods';
import { useToday } from '../lib/useToday';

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
  const { moods, habits } = state;
  const latest = moods[0];
  const isNewUser = moods.length === 0 && habits.length === 0;
  const done = habits.filter(habit => habit.completed).length;

  return (
    <div className="page">
      <section className="hero">
        <div className="hero-text">
          <h1 className="display">
            {greeting()}, <span className="hero-name">{authState.user!.name}</span>
          </h1>
          <p className="lead">
            {isNewUser
              ? "Let's start your wellness journey. This orb will change with how you feel."
              : latest
                ? `You felt ${latest.mood} ${formatDistanceToNow(latest.timestamp, { addSuffix: true })}. How is it now?`
                : 'How are you feeling right now?'}
          </p>
          <div className="actions">
            <Link to="/mood" className="btn btn-primary btn-lg">
              <Plus size={20} aria-hidden="true" />
              Log a mood
            </Link>
            <button className="btn btn-secondary btn-lg" onClick={() => setIsBreathing(true)}>
              <Wind size={20} aria-hidden="true" />
              Take a breath
            </button>
          </div>
        </div>
        <Orb
          className="hero-orb"
          score={(latest && findMood(latest.mood)?.value) ?? 8}
          intensity={latest?.intensity ?? 3}
        />
      </section>
      {isBreathing && <Breathe onClose={() => setIsBreathing(false)} />}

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

      <div className="split">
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

        <div className="stack">
          <Link to="/chat" className="card link-card">
            <MessageCircle size={28} aria-hidden="true" />
            <span>
              <strong>Companion chat</strong>
              Put what's on your mind into words
            </span>
            <ArrowRight size={20} aria-hidden="true" />
          </Link>
          <Link to="/support" className="card link-card">
            <Users size={28} aria-hidden="true" />
            <span>
              <strong>Support rooms</strong>
              Preview group support
            </span>
            <ArrowRight size={20} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
