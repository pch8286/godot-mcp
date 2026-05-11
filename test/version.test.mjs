import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isGodotVersionAtLeast, supportsResourceUids } from '../build/version.js';

describe('Godot version helpers', () => {
  it('accepts stable and prerelease Godot 4.6 versions', () => {
    assert.equal(isGodotVersionAtLeast('4.6.stable.official', 4, 6), true);
    assert.equal(isGodotVersionAtLeast('4.6.dev.custom_build', 4, 6), true);
    assert.equal(isGodotVersionAtLeast('4.5.1.stable.official', 4, 6), false);
  });

  it('keeps UID support enabled for Godot 4.4 and later', () => {
    assert.equal(supportsResourceUids('4.3.stable.official'), false);
    assert.equal(supportsResourceUids('4.4.stable.official'), true);
    assert.equal(supportsResourceUids('4.6.stable.official'), true);
  });
});
