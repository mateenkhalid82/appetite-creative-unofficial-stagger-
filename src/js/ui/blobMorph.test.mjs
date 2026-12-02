// node src/js/ui/blobMorph.test.mjs — checks the path converter used by the loader swoosh
import assert from 'node:assert/strict';
import { toCubic, SHAPES, mina } from './blobMorph.js';

const [f, m, t] = [SHAPES.from, SHAPES.mid, SHAPES.to].map(toCubic);
assert.equal(f.length, m.length);
assert.equal(m.length, t.length);
// relative "c0,0-2247.49,0-2499,0" from M3000,1000 ends at absolute (501,1000)
assert.deepEqual(f[1].slice(4), [501, 1000]);
// the "to" shape's concave edge: c-1.2,0,501-36,501-503 from (0,1000) ends at (501,497)
assert.deepEqual(t[2].slice(4), [501, 497]);
// V1000 becomes a straight cubic back down to y=1000
assert.deepEqual(f[5].slice(4), [3000, 1000]);
assert.equal(mina.easeinout(0), 0);
assert.equal(mina.easeinout(1), 1);
console.log('blobMorph ok');
