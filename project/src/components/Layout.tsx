import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useApp } from '../contexts/AppContext';
import { useAuth } from '../contexts/AuthContext';
import CareNotice from './CareNotice';
import ImportPrompt from './ImportPrompt';
import { 
  Home, 
  MessageCircle, 
  Heart, 
  Target, 
  Users, 
  AlertTriangle, 
  User,
  Brain,
  LogOut,
  Menu,
  X
} from 'lucide-react';

interface LayoutProps {
  children: ReactNode;
}

const navItems = [
  { path: '/', icon: Home, label: 'Dashboard' },
  { path: '/chat', icon: MessageCircle, label: 'AI Chat' },
  { path: '/mood', icon: Heart, label: 'Mood Tracker' },
  { path: '/habits', icon: Target, label: 'Habits' },
  { path: '/support', icon: Users, label: 'Support' },
  { path: '/emergency', icon: AlertTriangle, label: 'Emergency' },
  { path: '/profile', icon: User, label: 'Profile' },
];

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const { state: authState, logout } = useAuth();
  const { error, setError } = useApp();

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
    const page = navItems.find(({ path }) => path === location.pathname);
    const title = location.pathname === '/privacy' ? 'Privacy policy' : page?.label;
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
    <div className="app">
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
          <AlertTriangle size={16} aria-hidden="true" />
          Crisis support
        </Link>
      </header>
      {isMenuOpen && <div className="menu-overlay" onClick={closeMenu} />}

      {/* Sidebar */}
      <nav id="menu" ref={menu} tabIndex={-1} aria-label="Main" className={`sidebar${isMenuOpen ? ' is-open' : ''}`}>
        <button className="btn btn-ghost icon-btn menu-close" aria-label="Close menu" onClick={closeMenu}>
          <X size={24} aria-hidden="true" />
        </button>

        {/* Logo */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--space-3)',
          marginBottom: 'var(--space-8)',
          padding: 'var(--space-4)',
          background: 'var(--gradient-primary)',
          borderRadius: 'var(--radius-xl)',
          color: 'white',
        }}>
          <Brain size={32} />
          <div>
            <p style={{ 
              fontSize: 'var(--font-size-xl)', 
              fontWeight: '700',
              margin: 0,
              lineHeight: 1,
            }}>
              MindMate
            </p>
            <p style={{ 
              fontSize: 'var(--font-size-sm)', 
              opacity: 0.9,
              margin: 0,
            }}>
              Your Wellness Companion
            </p>
          </div>
        </div>

        {/* User Info */}
        {authState.user && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--space-3)',
            marginBottom: 'var(--space-6)',
            padding: 'var(--space-3)',
            background: 'var(--neutral-50)',
            borderRadius: 'var(--radius-lg)',
            border: '1px solid var(--neutral-200)',
          }}>
            <div style={{
              width: '40px',
              height: '40px',
              flexShrink: 0,
              borderRadius: '50%',
              background: 'var(--gradient-secondary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '18px',
            }}>
              {authState.user.avatar}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ 
                overflowWrap: 'anywhere',
                fontSize: 'var(--font-size-sm)', 
                fontWeight: '600',
                margin: 0,
                color: 'var(--neutral-800)',
              }}>
                {authState.user.name}
              </p>
              <p title={authState.user.email} style={{ 
                fontSize: 'var(--font-size-xs)', 
                color: 'var(--neutral-500)',
                margin: 0,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}>
                {authState.user.email}
              </p>
            </div>
          </div>
        )}

        {/* Navigation */}
        <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            
            return (
              <li key={item.path} style={{ marginBottom: 'var(--space-2)' }}>
                <Link
                  to={item.path}
                  className="nav-link"
                  aria-current={isActive ? 'page' : undefined}
                >
                  <Icon size={20} />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>

        {/* Logout Button */}
        <div style={{ marginTop: 'var(--space-8)' }}>
          <button
            onClick={handleLogout}
            className="nav-link sign-out"
          >
            <LogOut size={20} />
            Sign Out
          </button>
        </div>

        {/* Emergency Button */}
        <div style={{
          marginTop: 'var(--space-6)',
          padding: 'var(--space-4)',
          background: 'var(--error-50)',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--error-200)',
        }}>
          <p style={{ 
            color: 'var(--error-700)',
            fontSize: 'var(--font-size-sm)',
            fontWeight: '600',
            margin: '0 0 var(--space-2) 0',
          }}>
            Need Help?
          </p>
          <p style={{ 
            fontSize: 'var(--font-size-xs)',
            color: 'var(--error-700)',
            margin: '0 0 var(--space-3) 0',
          }}>
            Crisis support is available 24/7
          </p>
          <Link 
            to="/emergency" 
            className="btn btn-sm btn-crisis"
            style={{ width: '100%' }}
          >
            <AlertTriangle size={16} />
            Get Support
          </Link>
        </div>
      </nav>

      {/* Main Content */}
      <main id="main" ref={main} tabIndex={-1} className="main" {...behindMenu}>
        {error && (
          <div
            role="alert"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 'var(--space-4)',
              padding: 'var(--space-3) var(--space-4)',
              marginBottom: 'var(--space-6)',
              background: 'var(--error-50)',
              color: 'var(--error-700)',
              border: '1px solid var(--error-200)',
              borderRadius: 'var(--radius-lg)',
            }}
          >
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
