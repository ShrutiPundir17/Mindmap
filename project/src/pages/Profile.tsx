import { useState } from 'react';
import { useApp } from '../contexts/AppContext';
import { useAuth } from '../contexts/AuthContext';
import { Activity, Check, Download, Flame, Heart, LogOut, Pencil, Sprout, Sun, Trash2 } from 'lucide-react';
import Avatar, { AVATARS } from '../components/Avatar';
import { format } from 'date-fns';
import { Link } from 'react-router-dom';
import { averageMoodScore } from '../lib/moods';
import { LIMITS } from '../lib/types';

export default function Profile() {
  const { state, setError } = useApp();
  const { state: authState, updateProfile, deleteAccount, logout } = useAuth();
  const { moods, habits } = state;
  const user = authState.user!;
  const [activeTab, setActiveTab] = useState('profile');
  const [isEditing, setIsEditing] = useState(false);
  const [editedName, setEditedName] = useState(user.name);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteText, setDeleteText] = useState('');

  const saveProfile = async (changes: { name?: string; avatar?: string }) => {
    try {
      await updateProfile(changes);
      setError(null);
    } catch {
      setError("Your profile wasn't updated. Check your connection and try again.");
    }
  };

  const saveName = () => {
    setIsEditing(false);
    const name = editedName.trim();
    if (name && name !== user.name) void saveProfile({ name });
    else setEditedName(user.name);
  };

  const exportData = () => {
    const contents = {
      exportedAt: new Date(),
      profile: { name: user.name, email: user.email, avatar: user.avatar, joinedDate: user.joinedDate },
      moods,
      habits: habits.map(({ name, description, category, completions }) => ({ name, description, category, completions })),
      chatHistory: state.chatHistory,
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(contents, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `mindmate-${format(new Date(), 'yyyy-MM-dd')}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const signOut = () =>
    logout().catch(() => setError("You're still signed in. Check your connection and try again."));

  const confirmDelete = async () => {
    try {
      await deleteAccount();
    } catch {
      setError("Your account wasn't deleted. Check your connection and try again.");
    }
  };

  const longestStreak = Math.max(...habits.map(h => h.bestStreak), 0);
  const average = averageMoodScore(moods);

  const numbers = [
    ['Moods logged', moods.length],
    ['Average mood', average === null ? 'None yet' : average.toFixed(1)],
    ['Habits', habits.length],
    ['Longest streak', `${longestStreak} ${longestStreak === 1 ? 'day' : 'days'}`],
  ];

  const milestones = [
    { title: 'First check-in', description: 'Log a mood', icon: Heart, isEarned: moods.length > 0 },
    { title: 'Ten check-ins', description: 'Log ten moods', icon: Activity, isEarned: moods.length >= 10 },
    { title: 'First habit', description: 'Choose something to keep doing', icon: Sprout, isEarned: habits.length > 0 },
    { title: 'A week in a row', description: 'Do one habit seven days running', icon: Flame, isEarned: longestStreak >= 7 },
    {
      title: 'A full day',
      description: 'Do every habit today',
      icon: Sun,
      isEarned: habits.length > 0 && habits.every(h => h.completed),
    },
  ];

  const tabs = [
    { id: 'profile', label: 'About you' },
    { id: 'milestones', label: 'Milestones' },
    { id: 'settings', label: 'Settings' },
  ];

  return (
    <div className="page">
      <header className="profile-head">
        <Avatar avatar={user.avatar} name={user.name} size={112} />
        <div className="grow">
          <div className="profile-name">
            {isEditing ? (
              <input
                type="text"
                value={editedName}
                onChange={e => setEditedName(e.target.value)}
                className="input"
                aria-label="Your name"
                maxLength={LIMITS.name}
                onBlur={saveName}
                onKeyDown={e => {
                  if (e.key === 'Enter') e.currentTarget.blur();
                }}
                autoFocus
              />
            ) : (
              <h1 className="display">{user.name}</h1>
            )}
            <button
              aria-label="Edit name"
              className="btn btn-ghost icon-btn"
              // Keeps focus in the input, so its onBlur is what saves.
              onMouseDown={e => isEditing && e.preventDefault()}
              onClick={() => (isEditing ? saveName() : setIsEditing(true))}
            >
              <Pencil size={18} aria-hidden="true" />
            </button>
          </div>
          <p>Here since {format(user.joinedDate, 'MMMM yyyy')}</p>
        </div>
        <button className="btn btn-secondary" onClick={signOut}>
          <LogOut size={18} aria-hidden="true" />
          Sign Out
        </button>
      </header>

      <div className="tabs" role="group" aria-label="Parts of your profile">
        {tabs.map(({ id, label }) => (
          <button
            key={id}
            aria-pressed={activeTab === id}
            onClick={() => setActiveTab(id)}
            className={`btn ${activeTab === id ? 'btn-primary' : 'btn-ghost'}`}
          >
            {label}
          </button>
        ))}
      </div>

      {activeTab === 'profile' && (
        <div className="grid grid-cols-2">
          <section className="card" aria-labelledby="account-title">
            <h2 id="account-title">Your account</h2>
            <dl className="facts">
              <div><dt>Email</dt><dd>{user.email}</dd></div>
              <div><dt>Joined</dt><dd>{format(user.joinedDate, 'd MMMM yyyy')}</dd></div>
            </dl>
            <h3 id="avatar-title">Your colours</h3>
            <div className="avatars" role="group" aria-labelledby="avatar-title">
              {Object.keys(AVATARS).map(name => (
                <button
                  key={name}
                  aria-label={`Use the ${name} colours`}
                  aria-pressed={user.avatar === name}
                  onClick={() => saveProfile({ avatar: name })}
                >
                  <Avatar avatar={name} name={user.name} size={52} />
                </button>
              ))}
            </div>
          </section>
          <section className="card" aria-labelledby="numbers-title">
            <h2 id="numbers-title">So far</h2>
            <dl className="numbers">
              {numbers.map(([label, value]) => (
                <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
              ))}
            </dl>
          </section>
        </div>
      )}

      {activeTab === 'milestones' && (
        <ul className="plain grid grid-cols-2">
          {milestones.map(({ title, description, icon: Icon, isEarned }) => (
            <li key={title} className={`card milestone${isEarned ? ' is-earned' : ''}`}>
              <Icon size={36} strokeWidth={1.5} aria-hidden="true" />
              <div className="grow">
                <h2>{title}</h2>
                <p>{description}</p>
              </div>
              {isEarned ? <Check size={22} aria-label="Reached" /> : <span className="muted">Not yet</span>}
            </li>
          ))}
        </ul>
      )}

      {activeTab === 'settings' && (
        <section className="card" aria-labelledby="data-title">
          <h2 id="data-title">Your data</h2>
          <p>
            What is stored, and who can see it: <Link to="/privacy">privacy policy</Link>
          </p>
          <div className="actions">
            <button className="btn btn-secondary" onClick={exportData}>
              <Download size={18} aria-hidden="true" />
              Export My Data
            </button>
            <button className="btn btn-crisis" aria-expanded={isDeleting} onClick={() => setIsDeleting(!isDeleting)}>
              <Trash2 size={18} aria-hidden="true" />
              Delete Account
            </button>
          </div>
          {isDeleting && (
            <div className="form" style={{ marginTop: 'var(--space-6)', maxWidth: '520px' }}>
              <label htmlFor="confirm-delete">
                This permanently deletes your account, moods, habits and chats. It can't be undone. Type DELETE to
                confirm.
              </label>
              <input
                id="confirm-delete"
                className="input"
                autoComplete="off"
                value={deleteText}
                onChange={e => setDeleteText(e.target.value)}
              />
              <div className="actions">
                <button className="btn btn-crisis" disabled={deleteText !== 'DELETE'} onClick={confirmDelete}>
                  Delete everything
                </button>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
