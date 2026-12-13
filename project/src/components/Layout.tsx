import { useEffect, useRef, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Heart, Home, LifeBuoy, MessageCircle, Target, Users } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { useAuth } from '../contexts/AuthContext';
import { averageMoodScore } from '../lib/moods';
import Avatar from './Avatar';
import CareNotice from './CareNotice';
import ImportPrompt from './ImportPrompt';
import MoodDot from './MoodDot';
import Sky from './Sky';

const navItems = [
  { path: '/', icon: Home, label: 'Home' },
  { path: '/mood', icon: Heart, label: 'Mood' },
  { path: '/habits', icon: Target, label: 'Habits' },
  { path: '/chat', icon: MessageCircle, label: 'Chat' },
  { path: '/support', icon: Users, label: 'Rooms' },
];

const WEEK = 7 * 24 * 60 * 60 * 1000;
const OTHER_TITLES: Record<string, string> = {
  '/profile': 'Profile',
  '/privacy': 'Privacy policy',
  '/emergency': 'Crisis support',
};

// Two fine lines that cross at the pointer.
const followPointer = (e: PointerEvent<HTMLElement>) => {
  e.currentTarget.style.setProperty('--x', `${e.clientX}px`);
  e.currentTarget.style.setProperty('--y', `${e.clientY}px`);
};

export default function Layout({ children }: { children: ReactNode }) {
  const location = useLocation();
  const { state: authState } = useAuth();
  const { state, error, setError } = useApp();
  const at = navItems.findIndex(({ path }) => path === location.pathname);
  const isCrisisPage = location.pathname === '/emergency';
  const skyScore = averageMoodScore(state.moods.filter(({ timestamp }) => Date.now() - timestamp.getTime() < WEEK)) ?? 7;
  const main = useRef<HTMLElement>(null);

  useEffect(() => {
    const title = navItems.find(({ path }) => path === location.pathname)?.label ?? OTHER_TITLES[location.pathname];
    document.title = title ? `${title} | MindMate` : 'MindMate';
  }, [location.pathname]);

  // Moving to another page starts at its top, for eyes and for screen readers.
  const shownPage = useRef(location.pathname);
  useEffect(() => {
    if (shownPage.current === location.pathname) return;
    shownPage.current = location.pathname;
    window.scrollTo({ top: 0, behavior: 'instant' });
    main.current?.focus({ preventScroll: true });
  }, [location.pathname]);

  return (
    <div onPointerMove={followPointer}>
      {/* Crisis support stays still and plain. */}
      {!isCrisisPage && (
        <>
          <Sky score={skyScore} />
          <div className="crosshair" aria-hidden="true" />
        </>
      )}
      <a href="#main" className="skip-link">Skip to main content</a>

      <header className="topbar">
        <Link to="/" className="brand">
          <MoodDot score={skyScore} size={26} />
          MindMate
        </Link>
        <nav aria-label="Main" className="nav">
          <ul>
            {at >= 0 && <li className="nav-pill" aria-hidden="true" style={{ '--at': at } as CSSProperties} />}
            {navItems.map(({ path, icon: Icon, label }, i) => (
              <li key={path}>
                <Link to={path} className="nav-link" aria-current={i === at ? 'page' : undefined}>
                  <Icon size={18} aria-hidden="true" />
                  <span>{label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="topbar-end">
          <Link to="/emergency" className="btn btn-crisis" aria-current={isCrisisPage ? 'page' : undefined}>
            <LifeBuoy size={18} aria-hidden="true" />
            Crisis support
          </Link>
          {authState.user && (
            <Link
              to="/profile"
              className="me"
              aria-label="Profile"
              aria-current={location.pathname === '/profile' ? 'page' : undefined}
            >
              <Avatar avatar={authState.user.avatar} name={authState.user.name} size={40} />
            </Link>
          )}
        </div>
      </header>

      <main id="main" ref={main} tabIndex={-1} className="main">
        {error && (
          <div role="alert" className="alert">
            {error}
            <button className="btn btn-sm btn-ghost" onClick={() => setError(null)}>Dismiss</button>
          </div>
        )}
        <ImportPrompt />
        {children}
        {/* These two fill the screen, and have their own notice. */}
        {!['/chat', '/support'].includes(location.pathname) && (
          <footer className="footer">
            <CareNotice />
            <Link to="/privacy">Privacy policy</Link>
          </footer>
        )}
      </main>
    </div>
  );
}
