import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

const script = readFileSync(new URL('../src/scripts/godot_operations.gd', import.meta.url), 'utf8');

describe('Godot operations script 4.6 compatibility contract', () => {
  it('defines shared helpers for resource paths, scene saving, and UIDs', () => {
    for (const helper of [
      'func to_resource_path(',
      'func ensure_resource_directory(',
      'func save_packed_scene(',
      'func get_resource_uid_text(',
      'func resource_exists(',
    ]) {
      assert.ok(script.includes(helper), `${helper} should exist`);
    }
  });

  it('uses ResourceLoader UID APIs before sidecar UID fallback', () => {
    assert.ok(script.includes('ResourceLoader.get_resource_uid'));
    assert.ok(script.includes('ResourceUID.id_to_text'));
  });
});
