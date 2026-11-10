import assert from 'node:assert/strict';
import test from 'node:test';
import { searchJobs } from '../src/services/jobSearch.js';
const criteria = {
  query: 'software',
  location: '',
  remote: false,
  level: 'internship',
  region: 'us',
};

test('job search reports a recoverable message for failed network requests', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => {
    throw new TypeError('NetworkError when attempting to fetch resource.');
  });
  await assert.rejects(
    () => searchJobs(criteria, new AbortController().signal),
    /Could not reach job search.*connection.*try again/i,
  );
});
test('job search preserves cancellation rather than showing a connection error', async (t) => {
  const error = new DOMException('Cancelled', 'AbortError');
  const controller = new AbortController();
  controller.abort();
  t.mock.method(globalThis, 'fetch', async () => {
    throw error;
  });
  await assert.rejects(
    () => searchJobs(criteria, controller.signal),
    (e) => e === error,
  );
});

test('job search handles a connection lost while reading the response', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => ({
    headers: new Headers({ 'content-type': 'application/json' }),
    json: async () => {
      throw new TypeError('NetworkError');
    },
  }));
  await assert.rejects(
    () => searchJobs(criteria, new AbortController().signal),
    /Could not reach job search.*connection.*try again/i,
  );
});
