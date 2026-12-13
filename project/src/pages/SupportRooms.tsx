import { useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Heart, Lock, Send } from 'lucide-react';
import { LIMITS } from '../lib/types';

// Not connected to anything yet: a preview of group support until there are
// real rooms and people to moderate them. Never show invented members,
// activity or promises of privacy here.

interface Room {
  id: string;
  name: string;
  description: string;
  category: string;
  isPrivate: boolean;
}

interface Message {
  id: string;
  user: string;
  message: string;
}

const rooms: Room[] = [
  {
    id: '1',
    name: 'Anxiety Support Circle',
    description: 'A safe space to share experiences with anxiety and coping strategies',
    category: 'anxiety',
    isPrivate: false,
  },
  {
    id: '2',
    name: 'Depression Warriors',
    description: 'Supporting each other through depression with understanding and hope',
    category: 'depression',
    isPrivate: false,
  },
  {
    id: '3',
    name: 'Mindfulness Together',
    description: 'Practice mindfulness and meditation in a supportive community',
    category: 'mindfulness',
    isPrivate: false,
  },
  {
    id: '4',
    name: 'Student Stress Relief',
    description: 'Students supporting students through academic pressure and stress',
    category: 'academic',
    isPrivate: false,
  },
  {
    id: '5',
    name: 'Work-Life Balance',
    description: 'Professionals sharing tips for managing work stress and burnout',
    category: 'professional',
    isPrivate: true,
  },
  {
    id: '6',
    name: 'Recovery Support',
    description: 'Private group for addiction recovery support and accountability',
    category: 'recovery',
    isPrivate: true,
  },
];

const exampleMessages: Message[] = [
  {
    id: '1',
    user: 'Anonymous Butterfly',
    message: 'Thank you all for the support yesterday. Today feels a bit brighter.',
  },
  {
    id: '2',
    user: 'Hopeful Owl',
    message:
      'Has anyone tried the breathing technique we discussed? It really helped me during my presentation today.',
  },
  {
    id: '3',
    user: 'Caring Fox',
    message: "Remember, it's okay to have bad days. What matters is that we're here for each other. 💙",
  },
];

const filters = ['all', 'private', ...rooms.map(({ category }) => category)];

export default function SupportRooms() {
  const [room, setRoom] = useState<Room | null>(null);
  const [typed, setTyped] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const [filter, setFilter] = useState('all');

  const openRoom = (next: Room | null) => {
    setRoom(next);
    setTyped([]);
    setDraft('');
  };

  const send = () => {
    if (!draft.trim()) return;
    setTyped([...typed, { id: crypto.randomUUID(), user: 'You', message: draft }]);
    setDraft('');
  };

  const handleKey = (e: KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  const shown = rooms.filter(
    ({ category, isPrivate }) => filter === 'all' || (filter === 'private' ? isPrivate : category === filter)
  );

  return (
    <div className={`animate-fade-in full-height rooms${room ? ' has-room' : ''}`}>
      <div className="panel-section rooms-header">
        <h1 className="page-title">Support Rooms</h1>
        <p role="note" className="preview-note">
          <strong>Preview: these rooms are examples.</strong> Messages you type aren't sent to anyone. If you need
          support now, see <Link to="/emergency">crisis support</Link>.
        </p>
      </div>

      <div className="rooms-body">
        <section className="rooms-list" aria-label="Example rooms" tabIndex={0}>
          <div
            role="group"
            aria-label="Filter rooms"
            style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)', marginBottom: 'var(--space-4)' }}
          >
            {filters.map(name => (
              <button
                key={name}
                onClick={() => setFilter(name)}
                aria-pressed={filter === name}
                className={`btn btn-sm ${filter === name ? 'btn-primary' : 'btn-secondary'}`}
                style={{ textTransform: 'capitalize' }}
              >
                {name}
              </button>
            ))}
          </div>
          {shown.map(item => (
            <button
              key={item.id}
              className="room"
              aria-pressed={room?.id === item.id}
              onClick={() => openRoom(item)}
            >
              <strong>
                {item.name}
                {item.isPrivate && <Lock size={14} aria-label="Private" />}
              </strong>
              <span>{item.description}</span>
            </button>
          ))}
        </section>

        <section className="rooms-chat" aria-label={room?.name ?? 'Room'}>
          {room ? (
            <>
              <div className="panel-section" style={{ borderBottom: '1px solid var(--neutral-200)' }}>
                <button className="btn btn-sm btn-ghost rooms-back" onClick={() => openRoom(null)}>
                  <ArrowLeft size={16} aria-hidden="true" />
                  Back to rooms
                </button>
                <h2 style={{ margin: 0, fontSize: 'var(--font-size-xl)' }}>{room.name}</h2>
                <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', color: 'var(--neutral-600)' }}>
                  Example conversation
                </p>
              </div>
              <div className="rooms-messages" role="log" aria-label="Example messages" tabIndex={0}>
                {[...exampleMessages, ...typed].map(({ id, user, message }) => (
                  <div key={id} className="room-message">
                    <strong>{user}</strong>
                    <p>{message}</p>
                  </div>
                ))}
              </div>
              <div className="panel-section" style={{ borderTop: '1px solid var(--neutral-200)' }}>
                <div style={{ display: 'flex', gap: 'var(--space-3)', alignItems: 'flex-end' }}>
                  <textarea
                    value={draft}
                    onChange={e => setDraft(e.target.value)}
                    onKeyDown={handleKey}
                    maxLength={LIMITS.chatMessage}
                    aria-label="Try a message (not sent to anyone)"
                    placeholder="Try it out. Nothing is sent."
                    className="input"
                    style={{ minHeight: '60px', resize: 'vertical' }}
                  />
                  <button
                    onClick={send}
                    disabled={!draft.trim()}
                    aria-label="Add to example"
                    className="btn btn-primary"
                    style={{ padding: 'var(--space-4)', height: '60px' }}
                  >
                    <Send size={20} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="rooms-welcome">
              <Heart size={40} color="var(--primary-600)" aria-hidden="true" />
              <h2>Group support is on its way</h2>
              <p>Open an example room to see how it could work.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
