import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Recent Node versions define their own global localStorage, which is undefined
// by default and hides jsdom's. Point the global back at jsdom's version.
const { jsdom } = globalThis as unknown as { jsdom: { window: Window } };
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: jsdom.window.localStorage,
});

// jsdom does not implement scrolling, which happens when the page changes.
jsdom.window.scrollTo = () => {};
window.scrollTo = () => {};

// jsdom cannot draw. Without a context, the orb and the sky stay blank.
HTMLCanvasElement.prototype.getContext = () => null;

afterEach(() => {
  cleanup();
  localStorage.clear();
});
