# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 공부일지 (`study-log/index.html`)

A single-file Korean study journal: a Pomodoro timer that adds up net study time (순공부시간), a to-do list for what to study, a study log of what was studied, and 7-day and per-subject bar charts. It has inline CSS and JS, no build step and no libraries. Open the file in a browser to run it.

It is published as a claude.ai artifact at https://claude.ai/artifact/D3r6bpxqdEDUsFVCrK7AXW (slug `61936885-af06-4ac0-b5d0-01a0f671b19d`).
- The artifact declares the `db` and `user` capabilities.
- To republish, use the artifacts tools (`publish_files` with the slug and current version). Republishing keeps the declaration.
- If you remove the db code, publish first and then clear the declaration.

### State

Everything is in one object `S`, normalized by `norm()` so older saved data still loads. Keep its keys stable.
- `goal`: the daily target in minutes. `len {f,s,l}`: focus, short break and long break lengths in minutes. `auto`: whether the next phase starts automatically.
- `subjects`: the subject list. A subject's color comes from its index in `COLORS`.
- `todos`: `[{id,t,s,done,at,doneAt}]`. The list shows every undone item plus items done today. Undone items from earlier days get the "이월" (carried over) tag.
- `days`: `{ 'YYYY-MM-DD': { logs: [{id,s,sec,note,at,src:'timer'|'manual'}] } }`. Net study time is the sum of `sec`.
- `cur {s,note}`: the subject and note for the current timer session.
- `timer {mode,run,end,left,cycle}`.
- `pend`, `synced`: sync bookkeeping (see below).

Dates are local date keys from `dk()`, never `toISOString`.

### Timer

The timer is timestamp-based. While running it stores `end`, and `remain()` computes the time left, so a throttled background tab or a reload doesn't drift. A session that ended while the page was closed is credited on the next load.
- `finish()` credits a full focus session and advances `cycle`. Every 4th focus session is followed by a long break.
- `switchTo()` (used by reset and the mode tabs) and `skip()` credit any partial focus of 60 s or more through `credit()`.
- Focus time that is paused but not yet credited still counts in today's total, through `liveSec()`.

### Storage

- **localStorage:** key `studylog` holds the whole `S`. It works everywhere, including when the file is opened locally.
- **claude.ai db:** when `claude.use('db')` and `claude.use('user')` are available, data syncs to the user's private collection `data/users/<id>/`.
  - Doc `meta` holds goal, len, auto, subjects and todos.
  - One doc `d-YYYY-MM-DD` per day holds that day's logs.
  - Call `mark(docName)` after every change. With db connected it debounces a `set` of that doc. Offline, it records the doc in `S.pend`.
  - When `connect()` reads the collection:
    - On the device's first sync it unions local and remote data by id.
    - After that, remote data wins, except for docs listed in `pend`, which are uploaded.
  - Never write before that read has answered.

### Conventions

- User text is always passed through `esc()` before it goes into `innerHTML`.
- Keep the `<meta name="claude:search">` description accurate when the page changes.
- The design is a tomato-red timer band whose color changes with the mode (`--f`, `--s`, `--l`). Below it are white cards. A dark theme comes from `light-dark()` and `data-theme`.
