# ToDoApp
A simple project-management-style to-do list. Create lists, add tasks, check them off, and reset a list to reuse it. Data is saved in a local database, so it persists between sessions.

> **Status:** early development. The app currently runs with a single built-in test user. Real accounts are planned.

## Features

- Create and delete lists
- Add tasks to a list
- Check tasks off (with a progress count)
- Edit a task by double-clicking its text
- Delete individual tasks
- Filter tasks by all, active, or done
- Set due dates with overdue tasks highlighted in red
- Assign tasks priorities (low, medium, high) with color-coded edges.
- Sort tasks by order added, priority, or due date.
- **Clear completed** removes checked tasks
- **Reset list** unchecks everything so the list can be reused
- **Delete list** deletes the entire list and its contents

## Tech stack

- **Front end:** React + Vite (`client/`)
- **Back end:** Node.js + Express (`server/`)
- **Database:** SQLite via `better-sqlite3` (a single file, `todo.db`)

## Prerequisites

- [Node.js](https://nodejs.org) (LTS version recommended)

Check your install:

```bash
node -v  ##Should print "v26.14.0"
npm -v   ##Should print "v11.21.3"
```

## Setup

1. Clone the repo and enter it:

   ```bash
   git clone https://github.com/NSchoch22/ToDoApp.git
   cd ToDoApp
   ```

2. Install the back end's packages:

   ```bash
   cd server
   npm install
   cd ..
   ```

3. Install the front end's packages:

   ```bash
   cd client
   npm install
   cd ..
   ```

If npm warns that `better-sqlite3` has install scripts that aren't approved, run this from the `server` folder, then try again:

```bash
npm install-scripts approve better-sqlite3
npm rebuild better-sqlite3
```

## Running the app

You need two terminals open at the same time.

**Terminal 1: back end** (run from the repo root)

```bash
node server/index.js
```

You should see `API on http://localhost:3001`.

**Terminal 2: front end**

```bash
cd client
npm run dev
```

Open the address it prints, usually `http://localhost:5173`.

Stop either one with `Ctrl+C`. After changing any file in `server/`, stop and restart the back end so it picks up the change (or run it with `node --watch server/index.js` to restart automatically). The front end reloads on its own.

## Project structure

```
.
├── client/          React front end (Vite)
│   └── src/
│       ├── App.jsx  Main UI and logic
│       └── App.css  Styles
├── server/          Express API and database
│   ├── index.js     API routes
│   └── db.js        Database setup and tables
├── .gitignore
└── README.md
```

## API overview

All routes currently act on a hardcoded test user.

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/lists` | Get all lists |
| POST | `/api/lists` | Create a list |
| DELETE | `/api/lists/:id` | Delete a list and its tasks |
| GET | `/api/lists/:id/tasks` | Get a list's tasks |
| POST | `/api/lists/:id/tasks` | Add a task |
| POST | `/api/lists/:id/reset` | Uncheck every task in a list |
| DELETE | `/api/lists/:id/completed` | Delete checked tasks in a list |
| PATCH | `/api/tasks/:id` | Check/uncheck a task or edit its text |
| DELETE | `/api/tasks/:id` | Delete a task |

## Notes

- The database file `todo.db` is created automatically on first run and is not committed to Git, so each machine starts with its own empty data.
- The test user is created automatically the first time the server runs.

## Roadmap

- [X] Filters (all / active / done)
- [X] Due dates
- [X] Task priorities
- [ ] User accounts (sign up, log in, private lists)
- [ ] Shared lists
- [ ] Deployment