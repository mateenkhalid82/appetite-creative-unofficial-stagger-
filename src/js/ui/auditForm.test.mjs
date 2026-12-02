// node src/js/ui/auditForm.test.mjs — the form's field rules (same as the live site's)
import assert from 'node:assert/strict';
import { fieldOk } from './auditForm.js';

const f = (type, value) => ({ tagName: 'INPUT', getAttribute: () => type, value });
assert.equal(fieldOk(f('text', '')), false);
assert.equal(fieldOk(f('text', 'Ann')), true);
assert.equal(fieldOk(f('email', 'a@b.co')), true);
assert.equal(fieldOk(f('email', 'a@b')), false);
assert.equal(fieldOk(f('tel', '1234567')), false); // 7 chars or fewer fails
assert.equal(fieldOk(f('tel', '+371 26816446')), true);
assert.equal(fieldOk(f('tel', '12345678abc')), false);
console.log('auditForm ok');
