# Chore Quest RPG

A lightweight, single-page web app that turns chores into an RPG for kids. It runs completely in the browser (no backend) and saves progress to `localStorage`, with export/import for easy syncing between devices.

## Features
- **Profiles & classes**: Start with Archer, Charlie, and Beckham. Assign a class (Warrior, Rogue, Mage, Ranger, Cleric) to unlock themed talents.
- **XP & leveling**: Earn general XP plus category XP (Strength, Creativity, Focus, Kindness). Levels are calculated automatically from XP.
- **Talents**: Spend talent points as you level to unlock class perks that modify XP, gold, shop pricing, or raid effects.
- **Chores**: Admins can add/remove chores, then players complete them to gain XP, category progression, and gold.
- **Shop**: Spend gold on custom rewards. Purchases land in each profile's inventory.
- **Raid boss**: Create raids with shared health. Applying progress reduces boss health; defeating a boss distributes XP and gold to contributors.
- **Admin panel**: Add/remove profiles, chores, shop items, and raids in one place.
- **Persistence**: Data auto-saves locally; export/import JSON saves to move progress between browsers.

## Running locally
Open `index.html` in any modern browser. No build step or server is required, but you can also serve the folder with any static server (e.g., `python -m http.server 8000`).

## Save migration tips
- Use **Export Save** regularly to back up progress.
- To move to another browser/device, click **Import Save** and choose the exported JSON file.
