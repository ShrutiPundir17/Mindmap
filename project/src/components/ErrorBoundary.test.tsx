import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import * as server from '../test/fakeBackend';
import ErrorBoundary from './ErrorBoundary';

vi.mock('../lib/backend', () => import('../test/fakeBackend'));
beforeEach(() => {
  server.reset();
  vi.spyOn(console, 'error').mockImplementation(() => {}); // React prints every error it catches.
});
afterEach(() => vi.restoreAllMocks());

const failWith = (error: Error) => {
  const Broken = () => {
    throw error;
  };
  render(<ErrorBoundary><Broken /></ErrorBoundary>);
};

it('offers crisis support when a page breaks, and reports nothing personal', () => {
  const error = new TypeError('Cannot read "I feel terrible today"');
  error.stack = `${error.message}\n    at x (https://example.com/assets/index-aB_3.js:12:3456)`;
  failWith(error);

  expect(screen.getByRole('link', { name: 'crisis support' }).getAttribute('href')).toBe('/emergency');
  expect(server.control.errorReports).toEqual([
    { kind: 'TypeError', page: '/', place: 'index-aB_3.js:12:3456', version: __APP_VERSION__ },
  ]);
});

it('does not report errors from outside the app', () => {
  const error = new Error('x');
  error.stack = 'Error: x\n    at chrome-extension://abc/content.js:1:1';
  failWith(error);
  expect(server.control.errorReports).toEqual([]);
});
