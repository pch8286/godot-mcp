# Godot 4.6 Compatibility Design

## Goal

Update the Godot MCP server so its scene, resource, and UID operations work reliably with Godot 4.6, then install the local patched package for use by an MCP client.

## Scope

This change targets the existing Node.js/TypeScript MCP server and bundled GDScript operation runner. It does not add new MCP tools, change the public package name, or redesign the server transport. The patch keeps compatibility with Godot 4.4 and 4.5 where the current UID features already apply.

## Architecture

The TypeScript server continues to expose MCP tools, validate arguments, detect the Godot executable, and call the bundled GDScript script with JSON parameters. The GDScript script owns Godot-specific behavior. Godot 4.6 compatibility should therefore be handled primarily in `src/scripts/godot_operations.gd`, with TypeScript updates limited to version checks, clearer tool descriptions, and install documentation.

## GDScript Changes

Add small shared helpers to normalize `res://` paths, check scene/resource existence consistently, create destination directories, pack and save scenes, and read UID data using the current Godot API before falling back to `.uid` sidecar files. Refactor `create_scene`, `add_node`, `load_sprite`, `save_scene`, `get_uid`, and `resave_resources` to use those helpers so Godot 4.6 behavior is consistent across all operations.

Scene mutations must preserve ownership for packed scenes. New nodes added to existing scenes should use `owner = scene_root` after they are added to the tree. Scene save operations should use project resource paths instead of absolute paths wherever possible because Godot's resource APIs are designed around `res://`.

## TypeScript Changes

Replace the Godot 4.4-only helper naming with a generic version comparator so support checks can state "4.4 or later" while allowing Godot 4.6 explicitly. Avoid broad changes to MCP schemas. Update descriptions and error messages where they still imply UID behavior is sidecar-only.

## Documentation And Install

Update `README.md` to mention Godot 4.6 support, local build/install usage, and `GODOT_PATH` recommendations. After implementation, run `npm install` if dependencies are absent, `npm run build`, then install/link the local package so it can be invoked as `godot-mcp` from the local checkout.

## Testing

Use test-first checks where practical for TypeScript helpers. For GDScript, verify through syntax/build copying and, if a Godot 4.6 binary is available, run smoke operations against a temporary Godot project. If no Godot binary is available in the environment, report that limitation and verify the Node build plus package entrypoint.
