# Design one DecentCity landmark

This is a private study. Don't publish the pilot, participant data or screenshots.
The ordinary visitor needs no account, editor, fork or setup.

1. Select a building or its book. **Edit block in VS Code** opens that exact file
   in the local preview worktree. If the browser cannot launch VS Code, open
   the displayed relative path. **Copy AI brief** gives your agent that path
   and the design constraints. Add your idea. Never give an agent a wallet key
   or access to publish on your behalf.
2. Prefer to sketch first? Use the pencil at a doorstep or **Try a design**.
   Change a preset, select a part or add a new one. Set its shape, position,
   size, color and spin. Undo or redo changes; **Street view** shows the draft
   among its neighbors. The linked path opens the original, not your draft.
   In the studio, **Copy AI brief** includes the validated draft. Nothing is
   sent to an agent or committed for you.
3. **Download JSON** saves a file to keep. **Import** tries a saved design on
   this block only. Invalid files are not applied; invalid raw JSON keeps the
   last valid view and disables export and draft handoff. Leaving the studio
   restores the street. The last valid draft is kept per project for this tab
   across reloads if session storage is available. **Use original** restores
   the file loaded at the last refresh. A missing or invalid design gets a
   labeled garden, not another creator's design.
4. Change only that file on a feature branch. Save and refresh the local preview.
   Run `node --test tests/blocks.test.js` from the repo root. Check the silhouette
   from above and at street level, including the reduced-motion view.

## Design language

```json
{
  "motif": "custom",
  "accent": "#75ebda",
  "parts": [
    { "shape": "column", "at": [0, 9, 0], "size": [10, 18, 10], "color": "#7853bf" },
    { "shape": "crystal", "at": [0, 26, 0], "size": [12, 14, 12], "color": "#75ebda", "spin": true }
  ]
}
```

Use `garden`, `mandala`, `stage`, `directory`, `canopy`, `busker`, `tea`, `gym`,
`gallery`, `mosaic`, `greenhouse`, `language` or `custom` (parts only).
Accent colors the preset; each part uses its own six-digit hex color.
Shapes: `box`, `sphere`, `column`, `cone`, `ring`, `crystal`. `at` is the
center `[x, y, z]` in local building units; y is up, +z faces the court.
`size` is full width, height and depth. Keep the whole shape within ±21 on x/z
and 0–52 on y, including the sweep of optional `spin`. Minimum dimension 0.1.
Maximum 48 parts and 16 KiB. No scripts, external URLs, identity edits,
construction claims or checkout data. Keep the campus and signs readable.

## Design your street's neighborhood

Every street has `neighborhoods/<street>.json` for its courts. Tap the street
sign, then ✎. Pick a ground, a centerpiece and an accent; the street changes as
you go. **Download JSON**, **Copy AI brief** and **Use original** work as in the
block studio, and the draft is kept for this tab. Change only that file.

```json
{ "ground": "island", "centerpiece": "crystal", "accent": "#ffc979" }
```

Grounds: `meadow`, `grove`, `plaza`, `island`, `dunes`. Centerpieces: `pool`,
`fountain`, `tree`, `crystal`, `stage`, `fire`. The accent (`#RRGGBB`) colors the
centerpiece and the flower ring. No other fields; 2 KiB maximum.

New creators start with a meadow and a pool in their street color. Each new
project gets a starter preset suggested by its published name and description;
its book says **Starter design** until the design changes. A starter claims
nothing about the project.

## Once a project is authorized and its design file is published

The local server offers **Edit on GitHub** only for files present in its fetched
`origin/main` at startup. GitHub can guide contributors without write access
through a fork and change proposal. Contributors with write access should choose
a new branch, never a direct commit to main. For local work, fork or branch,
edit the file, validate and propose a one-file PR. Include the intended effect,
test result and creator approval. Reviewers check the contributor's authority,
rights to the design, evidence visibility, motion and performance. Opening a
link is not authorization. Nothing here creates a fork, submits, approves,
merges or deploys a change automatically.
