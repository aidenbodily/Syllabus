import assert from 'node:assert/strict';
import test from 'node:test';
import { recordLoadError } from '../src/utils/recordErrors.js';

test('record load failures identify permission, sign-in and connectivity recovery without raw error details', () => {
  assert.match(
    recordLoadError({ code: 'permission-denied' }, 'applications'),
    /Firebase denied access/,
  );
  assert.match(
    recordLoadError({ code: 'firestore/permission-denied' }, 'applications'),
    /permission-denied/,
  );
  assert.match(
    recordLoadError({ code: 'unauthenticated' }, 'answers'),
    /Sign out and sign in again/,
  );
  assert.match(recordLoadError({ code: 'unavailable' }, 'applications'), /connection.*retry/i);
  assert.match(
    recordLoadError({ code: 'failed-precondition' }, 'applications'),
    /database.*setup/i,
  );
  assert.doesNotMatch(
    recordLoadError({ message: 'do not expose raw service details' }, 'applications'),
    /raw service details/,
  );
});
