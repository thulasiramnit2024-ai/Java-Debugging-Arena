import test from 'node:test';
import assert from 'node:assert/strict';
import { textMatches } from '../services/scoring.js';

test('textMatches accepts an explanation containing an accepted pattern', () => {
  assert.equal(textMatches('The variable is missing a semicolon', {
    explanation: 'Missing semicolon',
    correction: 'add semicolon',
    acceptedPatterns: []
  }), true);
});

test('textMatches rejects unrelated descriptions', () => {
  assert.equal(textMatches('This line prints a message', {
    explanation: 'Index is out of bounds',
    correction: 'Check array bounds',
    acceptedPatterns: []
  }), false);
});

test('textMatches handles alternative accepted patterns', () => {
  assert.equal(textMatches('The method name is spelled incorrectly', {
    explanation: 'Wrong identifier',
    acceptedPatterns: ['method name misspelled']
  }), true);
});
