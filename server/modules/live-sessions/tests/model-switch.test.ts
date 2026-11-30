import assert from 'node:assert/strict';
import test from 'node:test';

import { modelFamily } from '@/modules/live-sessions/services/model-switch.service.js';

test('model families: composer aliases and recorded ids of one family match', () => {
  assert.equal(modelFamily('opus'), modelFamily('claude-opus-5-5'));
  assert.equal(modelFamily('opus[1m]'), 'opus');
  assert.equal(modelFamily('opusplan'), 'opus');
  assert.equal(modelFamily('fable'), modelFamily('claude-fable-5-1'));
  assert.equal(modelFamily('sonnet'), 'sonnet');
  assert.equal(modelFamily('claude-haiku-5-5'), 'haiku');
  assert.notEqual(modelFamily('opus'), modelFamily('fable'));
});
