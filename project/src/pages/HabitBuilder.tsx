import React, { useState } from 'react';
import { useApp } from '../contexts/AppContext';
import DeleteButton from '../components/DeleteButton';
import { suggestHabits } from '../lib/insights';
import { LIMITS } from '../lib/types';
import { useToday } from '../lib/useToday';
import { 
  Target, 
  Plus, 
  CheckCircle2, 
  Circle, 
  Calendar, 
  Flame,
  Brain,
  Heart,
  Dumbbell,
  Book,
  Coffee,
  Music
} from 'lucide-react';

const habitCategories = [
  { id: 'mindfulness', name: 'Mindfulness', icon: Brain, color: 'var(--primary-500)' },
  { id: 'exercise', name: 'Exercise', icon: Dumbbell, color: 'var(--success-500)' },
  { id: 'journaling', name: 'Journaling', icon: Book, color: 'var(--secondary-500)' },
  { id: 'selfcare', name: 'Self Care', icon: Heart, color: 'var(--warning-500)' },
  { id: 'learning', name: 'Learning', icon: Coffee, color: 'var(--error-500)' },
  { id: 'creative', name: 'Creative', icon: Music, color: 'var(--neutral-500)' },
];

export default function HabitBuilder() {
  const { state, addHabit, toggleHabit, deleteHabit } = useApp();
  const { habits } = state;
  const { mood, suggestions } = suggestHabits(habits, state.moods, useToday());
  const [showForm, setShowForm] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [newHabit, setNewHabit] = useState({
    name: '',
    description: '',
    category: 'mindfulness',
  });

  const save = async (habit: typeof newHabit) => {
    if (isSaving) return false;
    setIsSaving(true);
    const isSaved = await addHabit(habit);
    setIsSaving(false);
    return isSaved;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newHabit.name.trim() && (await save(newHabit))) {
      setNewHabit({ name: '', description: '', category: 'mindfulness' });
      setShowForm(false);
    }
  };

  const completedToday = habits.filter(h => h.completed).length;
  const totalHabits = habits.length;
  const maxStreak = Math.max(...habits.map(h => h.bestStreak), 0);
  const averageCompletion = totalHabits > 0 ? Math.round((completedToday / totalHabits) * 100) : 0;

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 style={{ 
            fontSize: 'var(--font-size-4xl)',
            fontWeight: '700',
            marginBottom: 'var(--space-2)',
            background: 'var(--gradient-primary)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
          }}>
            Habit Builder
          </h1>
          <p style={{ 
            fontSize: 'var(--font-size-lg)',
            color: 'var(--neutral-600)',
            margin: 0,
          }}>
            Build positive habits for better mental wellness
          </p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="btn btn-primary btn-lg"
        >
          <Plus size={20} />
          Add Habit
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-6" style={{ marginBottom: 'var(--space-8)' }}>
        <div className="card" style={{ textAlign: 'center', background: 'var(--primary-50)', border: '1px solid var(--primary-200)' }}>
          <Target size={32} color="var(--primary-500)" style={{ margin: '0 auto var(--space-3) auto' }} />
          <p style={{ fontSize: 'var(--font-size-2xl)', fontWeight: '700', color: 'var(--primary-600)', margin: '0 0 var(--space-2) 0' }}>
            {completedToday}/{totalHabits}
          </p>
          <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--neutral-600)', margin: 0 }}>
            Completed Today
          </p>
        </div>

        <div className="card" style={{ textAlign: 'center', background: 'var(--success-50)', border: '1px solid var(--success-200)' }}>
          <CheckCircle2 size={32} color="var(--success-500)" style={{ margin: '0 auto var(--space-3) auto' }} />
          <p style={{ fontSize: 'var(--font-size-2xl)', fontWeight: '700', color: 'var(--success-600)', margin: '0 0 var(--space-2) 0' }}>
            {averageCompletion}%
          </p>
          <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--neutral-600)', margin: 0 }}>
            Completion Rate
          </p>
        </div>

        <div className="card" style={{ textAlign: 'center', background: 'var(--warning-50)', border: '1px solid var(--warning-200)' }}>
          <Flame size={32} color="var(--warning-500)" style={{ margin: '0 auto var(--space-3) auto' }} />
          <p style={{ fontSize: 'var(--font-size-2xl)', fontWeight: '700', color: 'var(--warning-600)', margin: '0 0 var(--space-2) 0' }}>
            {maxStreak}
          </p>
          <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--neutral-600)', margin: 0 }}>
            Best Streak
          </p>
        </div>

        <div className="card" style={{ textAlign: 'center', background: 'var(--secondary-50)', border: '1px solid var(--secondary-200)' }}>
          <Calendar size={32} color="var(--secondary-500)" style={{ margin: '0 auto var(--space-3) auto' }} />
          <p style={{ fontSize: 'var(--font-size-2xl)', fontWeight: '700', color: 'var(--secondary-600)', margin: '0 0 var(--space-2) 0' }}>
            {totalHabits}
          </p>
          <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--neutral-600)', margin: 0 }}>
            Total Habits
          </p>
        </div>
      </div>

      {/* Add Habit Form */}
      {showForm && (
        <div className="card" style={{ marginBottom: 'var(--space-8)', background: 'var(--primary-50)', border: '1px solid var(--primary-200)' }}>
          <h2 style={{ marginBottom: 'var(--space-6)' }}>Create a New Habit</h2>
          
          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-2 gap-6">
              <div>
                <label htmlFor="habit-name" style={{ 
                  display: 'block',
                  fontSize: 'var(--font-size-sm)',
                  fontWeight: '600',
                  color: 'var(--neutral-700)',
                  marginBottom: 'var(--space-3)',
                }}>
                  Habit Name
                </label>
                <input id="habit-name"
                  type="text"
                  value={newHabit.name}
                  onChange={(e) => setNewHabit({ ...newHabit, name: e.target.value })}
                  placeholder="e.g., Morning Meditation"
                  maxLength={LIMITS.name}
                  className="input"
                  required
                />
              </div>

              <div>
                <label htmlFor="habit-category" style={{ 
                  display: 'block',
                  fontSize: 'var(--font-size-sm)',
                  fontWeight: '600',
                  color: 'var(--neutral-700)',
                  marginBottom: 'var(--space-3)',
                }}>
                  Category
                </label>
                <select id="habit-category"
                  value={newHabit.category}
                  onChange={(e) => setNewHabit({ ...newHabit, category: e.target.value })}
                  className="input"
                >
                  {habitCategories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ marginTop: 'var(--space-4)' }}>
              <label htmlFor="habit-description" style={{ 
                display: 'block',
                fontSize: 'var(--font-size-sm)',
                fontWeight: '600',
                color: 'var(--neutral-700)',
                marginBottom: 'var(--space-3)',
              }}>
                Description
              </label>
              <textarea id="habit-description"
                value={newHabit.description}
                onChange={(e) => setNewHabit({ ...newHabit, description: e.target.value })}
                placeholder="Describe your habit and any specific goals..."
                maxLength={LIMITS.habitDescription}
                className="input"
                style={{ minHeight: '80px' }}
              />
            </div>

            <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-6)' }}>
              <button type="submit" className="btn btn-primary" disabled={isSaving}>
                Add Habit
              </button>
              <button 
                type="button" 
                onClick={() => setShowForm(false)}
                className="btn btn-secondary"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-2 gap-8">
        {/* Current Habits */}
        <div className="card">
          <h2 style={{ marginBottom: 'var(--space-6)' }}>Today's Habits</h2>
          
          {habits.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
              {habits.map((habit) => {
                const category = habitCategories.find(c => c.id === habit.category);
                const Icon = category?.icon || Target;
                
                return (
                  <div 
                    key={habit.id}
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      gap: 'var(--space-4)',
                      padding: 'var(--space-4)',
                      background: habit.completed ? 'var(--success-50)' : 'var(--neutral-50)',
                      borderRadius: 'var(--radius-lg)',
                      border: habit.completed 
                        ? '1px solid var(--success-200)' 
                        : '1px solid var(--neutral-200)',
                      transition: 'all 0.2s ease',
                    }}
                  >
                    <button
                      onClick={() => toggleHabit(habit.id)}
                      aria-label={`${habit.name}, done today`}
                      aria-pressed={habit.completed}
                      style={{
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        padding: 'var(--space-2)',
                        margin: 'calc(-1 * var(--space-2))',
                        color: habit.completed ? 'var(--success-600)' : 'var(--neutral-500)',
                      }}
                    >
                      {habit.completed ? (
                        <CheckCircle2 size={24} />
                      ) : (
                        <Circle size={24} />
                      )}
                    </button>

                    <div 
                      style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: 'var(--radius-lg)',
                        background: category?.color || 'var(--neutral-400)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Icon size={20} color="white" />
                    </div>

                    <div style={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>
                      <h3 style={{
                        fontSize: 'var(--font-size-base)',
                        fontWeight: '600',
                        margin: '0 0 var(--space-1) 0',
                        color: habit.completed ? 'var(--success-700)' : 'var(--neutral-800)',
                        textDecoration: habit.completed ? 'line-through' : 'none',
                      }}>
                        {habit.name}
                      </h3>
                      <p style={{
                        fontSize: 'var(--font-size-sm)',
                        color: 'var(--neutral-600)',
                        margin: 0,
                      }}>
                        {habit.description}
                      </p>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 'var(--space-1)',
                        marginBottom: 'var(--space-1)',
                      }}>
                        <Flame size={16} color="var(--warning-500)" />
                        <span style={{
                          fontSize: 'var(--font-size-sm)',
                          fontWeight: '600',
                          color: 'var(--warning-700)',
                        }}>
                          {habit.streak}
                        </span>
                      </div>
                      <p style={{
                        fontSize: 'var(--font-size-xs)',
                        color: 'var(--neutral-500)',
                        margin: 0,
                        textTransform: 'capitalize',
                      }}>
                        {category?.name || 'General'}
                      </p>
                    </div>
                    <DeleteButton
                      label={`Delete ${habit.name}`}
                      question={`Delete "${habit.name}" and every day you did it? This can't be undone.`}
                      onDelete={() => deleteHabit(habit.id)}
                    />
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: 'var(--space-8)', color: 'var(--neutral-500)' }}>
              <Target size={48} style={{ margin: '0 auto var(--space-4) auto', opacity: 0.5 }} />
              <p>No habits yet. Add your first habit to get started!</p>
            </div>
          )}
        </div>

        {/* Suggested Habits */}
        <div className="card">
          <h2 style={{ marginBottom: mood ? 'var(--space-2)' : 'var(--space-6)' }}>Suggested Habits</h2>
          {mood && (
            <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--neutral-600)' }}>
              You've logged feeling {mood} this week, so habits some people find helpful for that come first.
            </p>
          )}
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            {suggestions.map(({ name, description, category: categoryId }) => {
                const habit = { name, description, category: categoryId };
                const category = habitCategories.find(c => c.id === habit.category);
                const Icon = category?.icon || Target;
                
                return (
                  <div 
                    key={name}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 'var(--space-3)',
                      padding: 'var(--space-3)',
                      background: 'var(--neutral-50)',
                      borderRadius: 'var(--radius-lg)',
                      border: '1px solid var(--neutral-200)',
                    }}
                  >
                    <div 
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: 'var(--radius-md)',
                        background: category?.color || 'var(--neutral-400)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Icon size={16} color="white" />
                    </div>

                    <div style={{ flex: 1 }}>
                      <h3 style={{
                        fontSize: 'var(--font-size-sm)',
                        fontWeight: '600',
                        margin: '0 0 var(--space-1) 0',
                      }}>
                        {habit.name}
                      </h3>
                      <p style={{
                        fontSize: 'var(--font-size-xs)',
                        color: 'var(--neutral-600)',
                        margin: 0,
                      }}>
                        {habit.description}
                      </p>
                    </div>

                    <button
                      onClick={() => save(habit)}
                      aria-label={`Add ${name}`}
                      disabled={isSaving}
                      className="btn btn-sm btn-secondary"
                    >
                      <Plus size={14} />
                      Add
                    </button>
                  </div>
                );
              })}
          </div>

          {suggestions.length === 0 && (
            <p style={{ textAlign: 'center', color: 'var(--neutral-500)', fontStyle: 'italic' }}>
              You've added all our suggested habits! Great job building your routine.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}