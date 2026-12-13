import { useState, type CSSProperties, type FormEvent } from 'react';
import { parseISO, subDays } from 'date-fns';
import { Book, Brain, Dumbbell, Flame, GraduationCap, Heart, Palette, Plus, Target } from 'lucide-react';
import DeleteButton from '../components/DeleteButton';
import HabitTick from '../components/HabitTick';
import { useApp } from '../contexts/AppContext';
import { toDayKey } from '../lib/habits';
import { suggestHabits } from '../lib/insights';
import { LIMITS } from '../lib/types';
import { useToday } from '../lib/useToday';

const habitCategories = [
  { id: 'mindfulness', name: 'Mindfulness', icon: Brain },
  { id: 'exercise', name: 'Exercise', icon: Dumbbell },
  { id: 'journaling', name: 'Journaling', icon: Book },
  { id: 'selfcare', name: 'Self care', icon: Heart },
  { id: 'learning', name: 'Learning', icon: GraduationCap },
  { id: 'creative', name: 'Creative', icon: Palette },
];

const EMPTY = { name: '', description: '', category: 'mindfulness' };
const TRAIL = 14; // Days shown next to each habit.

export default function HabitBuilder() {
  const { state, addHabit, toggleHabit, deleteHabit } = useApp();
  const { habits } = state;
  const today = useToday();
  const { mood, suggestions } = suggestHabits(habits, state.moods, today);
  const [showForm, setShowForm] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [newHabit, setNewHabit] = useState(EMPTY);

  const save = async (habit: typeof newHabit) => {
    if (isSaving) return false;
    setIsSaving(true);
    const isSaved = await addHabit(habit);
    setIsSaving(false);
    return isSaved;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (newHabit.name.trim() && (await save(newHabit))) {
      setNewHabit(EMPTY);
      setShowForm(false);
    }
  };

  const done = habits.filter(habit => habit.completed).length;
  const best = Math.max(...habits.map(habit => habit.bestStreak), 0);
  const isAllDone = habits.length > 0 && done === habits.length;
  const trail = Array.from({ length: TRAIL }, (_, i) => toDayKey(subDays(parseISO(today), TRAIL - 1 - i)));

  return (
    <div className="page">
      <header className="habits-head">
        <div className={`ring${isAllDone ? ' is-full' : ''}`}>
          <svg viewBox="0 0 120 120" aria-hidden="true">
            <circle cx="60" cy="60" r="52" />
            <circle
              className="ring-value"
              cx="60"
              cy="60"
              r="52"
              pathLength="1"
              style={{ '--value': habits.length ? done / habits.length : 0 } as CSSProperties}
            />
          </svg>
          <p>{done}/{habits.length}</p>
        </div>
        <div className="grow">
          <h1 className="display">Habits</h1>
          <p className="lead">
            {isAllDone
              ? 'All done for today.'
              : best > 1
                ? `Your longest streak so far is ${best} days.`
                : 'Small things, done often.'}
          </p>
        </div>
        <button onClick={() => setShowForm(!showForm)} aria-expanded={showForm} className="btn btn-primary btn-lg">
          <Plus size={20} aria-hidden="true" />
          New habit
        </button>
      </header>

      {showForm && (
        <form className="card form" onSubmit={handleSubmit}>
          <h2>New habit</h2>
          <div className="grid grid-cols-2">
            <div>
              <label htmlFor="habit-name">Name</label>
              <input
                id="habit-name"
                value={newHabit.name}
                onChange={e => setNewHabit({ ...newHabit, name: e.target.value })}
                placeholder="Morning stretch"
                maxLength={LIMITS.name}
                className="input"
                required
              />
            </div>
            <div>
              <label htmlFor="habit-category">Category</label>
              <select
                id="habit-category"
                value={newHabit.category}
                onChange={e => setNewHabit({ ...newHabit, category: e.target.value })}
                className="input"
              >
                {habitCategories.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
              </select>
            </div>
          </div>
          <label htmlFor="habit-description">Description (optional)</label>
          <textarea
            id="habit-description"
            value={newHabit.description}
            onChange={e => setNewHabit({ ...newHabit, description: e.target.value })}
            placeholder="When, where, how long"
            maxLength={LIMITS.habitDescription}
            className="input"
            rows={2}
          />
          <div className="actions">
            <button type="submit" className="btn btn-primary" disabled={isSaving}>Add habit</button>
            <button type="button" onClick={() => setShowForm(false)} className="btn btn-secondary">Cancel</button>
          </div>
        </form>
      )}

      <section aria-labelledby="today-title">
        <h2 id="today-title">Today</h2>
        {habits.length === 0 ? (
          <p className="muted">No habits yet. Pick one below, or make your own.</p>
        ) : (
          <ul className="plain habit-list">
            {habits.map(habit => (
              <li key={habit.id} className={`card habit-row${habit.completed ? ' is-done' : ''}`}>
                <HabitTick name={habit.name} isDone={habit.completed} onToggle={() => toggleHabit(habit.id)} />
                <div className="grow">
                  <h3>{habit.name}</h3>
                  {habit.description && <p className="muted">{habit.description}</p>}
                </div>
                <div className="trail" role="img" aria-label={`Done on ${trail.filter(day => habit.completions.includes(day)).length} of the last ${TRAIL} days`}>
                  {trail.map(day => <span key={day} className={habit.completions.includes(day) ? 'is-on' : undefined} />)}
                </div>
                <p className="streak" title="Days in a row">
                  <Flame size={16} aria-hidden="true" />
                  {habit.streak}
                  <span className="sr-only"> days in a row</span>
                </p>
                <DeleteButton
                  label={`Delete ${habit.name}`}
                  question={`Delete "${habit.name}" and every day you did it? This can't be undone.`}
                  onDelete={() => deleteHabit(habit.id)}
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="ideas-title">
        <h2 id="ideas-title">Ideas to try</h2>
        {mood && (
          <p className="muted">
            You've logged feeling {mood} this week, so habits some people find helpful for that come first.
          </p>
        )}
        {suggestions.length === 0 && <p className="muted">You've added every idea we had.</p>}
        <ul className="plain ideas">
          {suggestions.map(({ name, description, category }) => {
            const Icon = habitCategories.find(({ id }) => id === category)?.icon ?? Target;
            return (
              <li key={name} className="card idea">
                <Icon size={24} aria-hidden="true" />
                <h3>{name}</h3>
                <p className="muted">{description}</p>
                <button
                  onClick={() => save({ name, description, category })}
                  aria-label={`Add ${name}`}
                  disabled={isSaving}
                  className="btn btn-sm btn-secondary"
                >
                  <Plus size={16} aria-hidden="true" />
                  Add
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
