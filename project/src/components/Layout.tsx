import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useApp } from '../contexts/AppContext';
import { useAuth } from '../contexts/AuthContext';
import CareNotice from './CareNotice';
import ImportPrompt from './ImportPrompt';
import Avatar from './Avatar';
import MoodDot from './MoodDot';
import Sky from './Sky';
import { averageMoodScore } from '../lib/moods';
import { Home, MessageCircle, Heart, LifeBuoy, LogOut, Menu, Target, User, Users, X } from 'lucide-react';

interface LayoutProps {
  children: ReactNode;
}

const navItems = [
  { path: '/', icon: Home, label: 'Home' },
  { path: '/mood', icon: Heart, label: 'Mood' },
  { path: '/habits', icon: Target, label: 'Habits' },
  { path: '/chat', icon: MessageCircle, label: 'Chat' },
  { path: '/support', icon: Users, label: 'Support rooms' },
  { path: '/profile', icon: User, label: 'Profile' },
];

const WEEK = 7 * 24 * 60 * 60 * 1000;
const OTHER_TITLES: Record<string, string> = { '/privacy': 'Privacy policy', '/emergency': 'Crisis support' };

// Tells a card where the pointer is, so that its edge can catch the light.
const lightEdge = (e: PointerEvent) => {
  const card = (e.target as Element).closest<HTMLElement>('.card');
  if (!card) return;
  const { left, top } = card.getBoundingClientRect();
  card.style.setProperty('--x', `${e.clientX - left}px`);
  card.style.setProperty('--y', `${e.clientY - top}px`);
};

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const { state: authState, logout } = useAuth();
  const { state, error, setError } = useApp();
  const at = navItems.findIndex(({ path }) => path === location.pathname);
  const skyScore = averageMoodScore(state.moods.filter(({ timestamp }) => Date.now() - timestamp.getTime() < WEEK)) ?? 7;

  const handleLogout = () =>
    logout().catch(() => setError("You're still signed in. Check your connection and try again."));

  // On small screens the menu is a drawer. It belongs to the page it was opened
  // on, so going anywhere else closes it.
  const [menuPage, setMenuPage] = useState<string | null>(null);
  const isMenuOpen = menuPage === location.key;
  const menuButton = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLElement>(null);
  const main = useRef<HTMLElement>(null);

  const closeMenu = () => {
    setMenuPage(null);
    menuButton.current?.focus();
  };

  useEffect(() => {
    if (!isMenuOpen) return;
    menu.current?.focus();
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeMenu();
    };
    // The drawer does not exist on wide screens.
    const handleResize = () => {
      if (window.innerWidth > 1024) setMenuPage(null);
    };
    window.addEventListener('keydown', handleKey);
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('resize', handleResize);
    };
  }, [isMenuOpen]);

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

  // Keeps the keyboard and screen readers inside the open drawer.
  const behindMenu = isMenuOpen ? { inert: '' } : {};

  return (
    <div onPointerMove={lightEdge}>
      {/* Crisis support stays still and plain. */}
      {location.pathname !== '/emergency' && <Sky score={skyScore} />}
      <a href="#main" className="skip-link" {...behindMenu}>Skip to main content</a>

      <header className="topbar" {...behindMenu}>
        <button
          ref={menuButton}
          className="btn btn-ghost icon-btn"
          aria-label="Open menu"
          aria-expanded={isMenuOpen}
          aria-controls="menu"
          onClick={() => setMenuPage(location.key)}
        >
          <Menu size={24} aria-hidden="true" />
        </button>
        <strong>MindMate</strong>
        <Link to="/emergency" className="btn btn-sm btn-crisis">
          <LifeBuoy size={16} aria-hidden="true" />
          Crisis support
        </Link>
      </header>
      {isMenuOpen && <div className="menu-overlay" onClick={closeMenu} />}

      <nav id="menu" ref={menu} tabIndex={-1} aria-label="Main" className={`sidebar${isMenuOpen ? ' is-open' : ''}`}>
        <button className="btn btn-ghost icon-btn menu-close" aria-label="Close menu" onClick={closeMenu}>
          <X size={24} aria-hidden="true" />
        </button>

        <p className="brand">
          <MoodDot score={skyScore} size={30} />
          MindMate
        </p>

        <ul className="nav">
          {at >= 0 && <li className="nav-pill" aria-hidden="true" style={{ '--at': at } as CSSProperties} />}
          {navItems.map(({ path, icon: Icon, label }, i) => (
            <li key={path}>
              <Link to={path} className="nav-link" aria-current={i === at ? 'page' : undefined}>
                <Icon size={20} aria-hidden="true" />
                {label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="sidebar-foot">
          <Link
            to="/emergency"
            className="btn btn-crisis"
            aria-current={location.pathname === '/emergency' ? 'page' : undefined}
          >
            <LifeBuoy size={18} aria-hidden="true" />
            Crisis support
          </Link>
          {authState.user && (
            <div className="me">
              <Avatar avatar={authState.user.avatar} name={authState.user.name} />
              <div className="grow">
                <p>{authState.user.name}</p>
                <p title={authState.user.email}>{authState.user.email}</p>
              </div>
            </div>
          )}
          <button onClick={handleLogout} className="nav-link">
            <LogOut size={20} aria-hidden="true" />
            Sign Out
          </button>
        </div>
      </nav>

      <main id="main" ref={main} tabIndex={-1} className="main" {...behindMenu}>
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
