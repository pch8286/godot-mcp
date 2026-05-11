# Godot 4.6 Compatibility Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the Godot MCP server compatible with Godot 4.6 scene/resource/UID behavior and install the patched local package.

**Architecture:** Keep MCP tool schemas stable. Move version comparison into a small TypeScript helper, then make the bundled GDScript use shared path, directory, save, and UID helpers for Godot 4.6-friendly resource operations.

**Tech Stack:** Node.js 20, TypeScript, MCP SDK 0.6.0, GDScript for Godot 4.x.

---

## File Structure

- Create `src/version.ts`: parse and compare Godot version strings.
- Create `test/version.test.mjs`: Node built-in tests for version parsing and UID support.
- Modify `src/index.ts`: use version helper and update UID support wording.
- Modify `src/scripts/godot_operations.gd`: add shared resource path/save/UID helpers and refactor affected operations.
- Modify `package.json`: add `test` script.
- Modify `README.md`: document Godot 4.6 support and local install usage.

### Task 1: Version Helper

**Files:**
- Create: `src/version.ts`
- Create: `test/version.test.mjs`
- Modify: `src/index.ts`
- Modify: `package.json`

- [ ] **Step 1: Write the failing test**

```javascript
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test`

Expected: FAIL because `test/version.test.mjs` imports `../build/version.js`, which does not exist yet.

- [ ] **Step 3: Write minimal implementation**

Create `src/version.ts`:

```typescript
export interface GodotVersion {
  major: number;
  minor: number;
  patch: number;
}

export function parseGodotVersion(version: string): GodotVersion | null {
  const match = version.trim().match(/^(\d+)\.(\d+)(?:\.(\d+))?/);
  if (!match) return null;

  return {
    major: Number.parseInt(match[1], 10),
    minor: Number.parseInt(match[2], 10),
    patch: match[3] ? Number.parseInt(match[3], 10) : 0,
  };
}

export function isGodotVersionAtLeast(version: string, major: number, minor: number, patch = 0): boolean {
  const parsed = parseGodotVersion(version);
  if (!parsed) return false;

  if (parsed.major !== major) return parsed.major > major;
  if (parsed.minor !== minor) return parsed.minor > minor;
  return parsed.patch >= patch;
}

export function supportsResourceUids(version: string): boolean {
  return isGodotVersionAtLeast(version, 4, 4);
}
```

Update `src/index.ts` to import `supportsResourceUids` and replace calls to the private `isGodot44OrLater`.

Update `package.json`:

```json
"test": "npm run build && node --test test/*.test.mjs"
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test`

Expected: PASS.

### Task 2: GDScript 4.6 Resource Helpers

**Files:**
- Modify: `src/scripts/godot_operations.gd`
- Create: `test/godot_operations_contract.test.mjs`

- [ ] **Step 1: Write the failing contract test**

```javascript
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test`

Expected: FAIL because the helper functions do not exist yet.

- [ ] **Step 3: Write minimal implementation**

Add helpers near the logging functions in `src/scripts/godot_operations.gd`. Refactor scene and UID operations to use them:

```gdscript
func to_resource_path(path):
    if path.begins_with("res://") or path.begins_with("uid://"):
        return path
    return "res://" + path

func resource_exists(path):
    var resource_path = to_resource_path(path)
    return FileAccess.file_exists(resource_path) or ResourceLoader.exists(resource_path)

func ensure_resource_directory(resource_path):
    var full_path = to_resource_path(resource_path)
    var dir_path = full_path.get_base_dir()
    if dir_path == "res://" or dir_path.is_empty():
        return OK
    var dir = DirAccess.open("res://")
    if dir == null:
        return DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(dir_path))
    return dir.make_dir_recursive(dir_path.substr(6))

func save_packed_scene(scene_root, save_path):
    var resource_path = to_resource_path(save_path)
    var dir_error = ensure_resource_directory(resource_path)
    if dir_error != OK:
        printerr("Failed to create scene directory: " + str(dir_error))
        quit(1)
    var packed_scene = PackedScene.new()
    var pack_error = packed_scene.pack(scene_root)
    if pack_error != OK:
        printerr("Failed to pack scene: " + str(pack_error))
        quit(1)
    var save_error = ResourceSaver.save(packed_scene, resource_path)
    if save_error != OK:
        printerr("Failed to save scene: " + str(save_error))
        quit(1)
    return resource_path

func get_resource_uid_text(resource_path):
    var full_path = to_resource_path(resource_path)
    var uid = ResourceLoader.get_resource_uid(full_path)
    if uid != ResourceUID.INVALID_ID:
        return ResourceUID.id_to_text(uid)
    var uid_path = full_path + ".uid"
    var f = FileAccess.open(uid_path, FileAccess.READ)
    if f:
        var uid_content = f.get_as_text().strip_edges()
        f.close()
        return uid_content
    return ""
```

- [ ] **Step 4: Run tests and build**

Run: `npm test`

Expected: PASS.

### Task 3: Documentation And Local Install

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Update README**

Add Godot 4.6 to requirements and local install instructions:

```markdown
- Godot Engine 4.4 or later. Godot 4.6 is supported and recommended for current projects.
```

```bash
cd /home/chanho/godot-mcp-git
npm install
npm run build
npm link
godot-mcp
```

- [ ] **Step 2: Verify package build and local install**

Run: `npm run build`

Expected: PASS and `build/scripts/godot_operations.gd` exists.

Run: `npm link`

Expected: PASS and a local `godot-mcp` executable is linked.

- [ ] **Step 3: Verify MCP entrypoint**

Run: `timeout 2s godot-mcp`

Expected: The command starts the server and then exits due timeout, or reports that Godot is not configured. A missing Godot binary is acceptable in this environment if the Node entrypoint runs.
