import React, { useState } from 'react';
import { useApp } from '../contexts/AppContext';
import { 
  Heart, 
  TrendingUp,
  Calendar,
  Plus
} from 'lucide-react';
import { format, isToday } from 'date-fns';
import DeleteButton from '../components/DeleteButton';
import HabitInsights from '../components/HabitInsights';
import MoodChart from '../components/MoodChart';
import { dailyMoods } from '../lib/insights';
import { findMood, moodOptions } from '../lib/moods';
import { useToday } from '../lib/useToday';
import { LIMITS } from '../lib/types';

export default function MoodTracker() {
  const { state, addMoodEntry, deleteMood } = useApp();
  const { moods } = state;
  const today = useToday();
  const [shownEntries, setShownEntries] = useState(5);
  const [selectedMood, setSelectedMood] = useState('');
  const [intensity, setIntensity] = useState(5);
  const [notes, setNotes] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMood || isSaving) return;
    setIsSaving(true);
    const isSaved = await addMoodEntry(selectedMood, intensity, notes);
    setIsSaving(false);
    if (isSaved) {
      setSelectedMood('');
      setIntensity(5);
      setNotes('');
      setShowForm(false);
    }
  };

  const todaysMood = moods.find(mood => isToday(mood.timestamp));
  const week = dailyMoods(moods, today, 7).flatMap(({ score }) => score ?? []);
  const avgMoodThisWeek = week.reduce((sum, score) => sum + score, 0) / week.length; // NaN if nothing was logged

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
            Mood Tracker
          </h1>
          <p style={{ 
            fontSize: 'var(--font-size-lg)',
            color: 'var(--neutral-600)',
            margin: 0,
          }}>
            Track and understand your emotional patterns
          </p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="btn btn-primary btn-lg"
        >
          <Plus size={20} />
          Log Mood
        </button>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-stats gap-6" style={{ marginBottom: 'var(--space-8)' }}>
        <div className="card" style={{ textAlign: 'center', background: 'var(--success-50)', border: '1px solid var(--success-200)' }}>
          <Heart size={32} color="var(--success-500)" style={{ margin: '0 auto var(--space-3) auto' }} />
          <p style={{ fontSize: 'var(--font-size-2xl)', fontWeight: '700', color: 'var(--success-600)', margin: '0 0 var(--space-2) 0' }}>
            {week.length > 0 ? `${avgMoodThisWeek.toFixed(1)}/10` : '–'}
          </p>
          <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--neutral-600)', margin: 0 }}>
            Average This Week
          </p>
        </div>

        <div className="card" style={{ textAlign: 'center', background: 'var(--primary-50)', border: '1px solid var(--primary-200)' }}>
          <TrendingUp size={32} color="var(--primary-500)" style={{ margin: '0 auto var(--space-3) auto' }} />
          <p style={{ fontSize: 'var(--font-size-2xl)', fontWeight: '700', color: 'var(--primary-600)', margin: '0 0 var(--space-2) 0' }}>
            {moods.length}
          </p>
          <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--neutral-600)', margin: 0 }}>
            Total Check-ins
          </p>
        </div>

        <div className="card" style={{ textAlign: 'center', background: 'var(--secondary-50)', border: '1px solid var(--secondary-200)' }}>
          <Calendar size={32} color="var(--secondary-500)" style={{ margin: '0 auto var(--space-3) auto' }} />
          <p style={{ fontSize: 'var(--font-size-2xl)', fontWeight: '700', color: 'var(--secondary-600)', margin: '0 0 var(--space-2) 0' }}>
            {todaysMood ? '✓' : '–'}
          </p>
          <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--neutral-600)', margin: 0 }}>
            Logged Today
          </p>
        </div>
      </div>

      {/* Mood Entry Form */}
      {showForm && (
        <div className="card" style={{ marginBottom: 'var(--space-8)', background: 'var(--primary-50)', border: '1px solid var(--primary-200)' }}>
          <h2 style={{ marginBottom: 'var(--space-6)' }}>How are you feeling right now?</h2>
          
          <form onSubmit={handleSubmit}>
            {/* Mood Selection */}
            <div style={{ marginBottom: 'var(--space-6)' }}>
              <p id="mood-label" style={{ 
                fontSize: 'var(--font-size-sm)',
                fontWeight: '600',
                color: 'var(--neutral-700)',
                marginBottom: 'var(--space-3)',
              }}>
                Select your mood:
              </p>
              <div role="group" aria-labelledby="mood-label" className="grid grid-cols-5 gap-3">
                {moodOptions.map((mood) => (
                  <button
                    key={mood.name}
                    type="button"
                    aria-pressed={selectedMood === mood.name}
                    onClick={() => setSelectedMood(mood.name)}
                    style={{
                      padding: 'var(--space-4)',
                      borderRadius: 'var(--radius-lg)',
                      border: selectedMood === mood.name 
                        ? `2px solid ${mood.color}` 
                        : '2px solid var(--neutral-200)',
                      background: selectedMood === mood.name 
                        ? `color-mix(in srgb, ${mood.color} 12%, white)` 
                        : 'white',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 'var(--space-2)',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                    }}
                  >
                    <span aria-hidden="true" style={{ fontSize: '24px' }}>{mood.emoji}</span>
                    <span style={{ 
                      fontSize: 'var(--font-size-xs)',
                      fontWeight: '500',
                      textTransform: 'capitalize',
                      color: 'var(--neutral-700)',
                    }}>
                      {mood.name}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Intensity Slider */}
            <div style={{ marginBottom: 'var(--space-6)' }}>
              <label htmlFor="mood-intensity" style={{ 
                display: 'block',
                fontSize: 'var(--font-size-sm)',
                fontWeight: '600',
                color: 'var(--neutral-700)',
                marginBottom: 'var(--space-3)',
              }}>
                Intensity: {intensity}/10
              </label>
              <input
                type="range"
                min="1"
                max="10"
                value={intensity}
                onChange={(e) => setIntensity(parseInt(e.target.value))}
                id="mood-intensity"
                style={{ width: '100%', accentColor: 'var(--primary-600)' }}
              />
            </div>

            {/* Notes */}
            <div style={{ marginBottom: 'var(--space-6)' }}>
              <label htmlFor="mood-notes" style={{ 
                display: 'block',
                fontSize: 'var(--font-size-sm)',
                fontWeight: '600',
                color: 'var(--neutral-700)',
                marginBottom: 'var(--space-3)',
              }}>
                Notes (optional):
              </label>
              <textarea
                id="mood-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                maxLength={LIMITS.moodNotes}
                placeholder="What's contributing to this mood? Any thoughts you'd like to capture?"
                className="input"
                style={{ minHeight: '100px', resize: 'vertical' }}
              />
            </div>

            <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
              <button 
                type="submit" 
                className="btn btn-primary"
                disabled={!selectedMood || isSaving}
                style={{ opacity: !selectedMood || isSaving ? 0.5 : 1 }}
              >
                Save Entry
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

      <div style={{ marginBottom: 'var(--space-8)' }}>
        <MoodChart moods={moods} today={today} />
      </div>

      <div className="grid grid-cols-2 gap-8">
        <HabitInsights habits={state.habits} moods={moods} today={today} />

        {/* Recent Entries */}
        <div className="card">
          <h2 style={{ marginBottom: 'var(--space-6)' }}>Recent Entries</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)', maxHeight: '320px', overflowY: 'auto' }} tabIndex={0} role="group" aria-label="Recent entries">
            {moods.slice(0, shownEntries).map((mood) => {
              const moodData = findMood(mood.mood);
              return (
                <div 
                  key={mood.id}
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    gap: 'var(--space-3)',
                    padding: 'var(--space-3)',
                    background: 'var(--neutral-50)',
                    borderRadius: 'var(--radius-lg)',
                    border: '1px solid var(--neutral-200)',
                  }}
                >
                  <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '50%',
                    background: moodData?.color || 'var(--neutral-400)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '18px',
                  }}>
                    {moodData?.emoji || '😐'}
                  </div>
                  <div style={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-1)' }}>
                      <span style={{ fontWeight: '600', textTransform: 'capitalize' }}>
                        {mood.mood}
                      </span>
                      <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--neutral-500)' }}>
                        {format(mood.timestamp, 'MMM dd, h:mm a')}
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--neutral-600)' }}>
                        Intensity: {mood.intensity}/10
                      </span>
                    </div>
                    {mood.notes && (
                      <p style={{ 
                        fontSize: 'var(--font-size-sm)', 
                        color: 'var(--neutral-600)',
                        fontStyle: 'italic',
                        margin: 'var(--space-1) 0 0 0',
                      }}>
                        "{mood.notes}"
                      </p>
                    )}
                  </div>
                  <DeleteButton
                    label={`Delete ${mood.mood}, ${format(mood.timestamp, 'MMM d, h:mm a')}`}
                    question="Delete this mood and its notes? This can't be undone."
                    onDelete={() => deleteMood(mood.id)}
                  />
                </div>
              );
            })}
            {moods.length > shownEntries && (
              <button className="btn btn-sm btn-secondary" onClick={() => setShownEntries(shownEntries + 20)}>
                Show more
              </button>
            )}
            {moods.length === 0 && (
              <p style={{ textAlign: 'center', color: 'var(--neutral-500)', fontStyle: 'italic' }}>
                No mood entries yet. Start tracking to see patterns!
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}