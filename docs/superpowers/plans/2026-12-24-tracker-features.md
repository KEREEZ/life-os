# Tracker-inspired LifeOS implementation plan
Goal: build a task roadmap and board using existing dates, plus user-controlled Intelligence roles.
- Reuse the LifeOS sidebar and existing task editor. New Roadmap shows week/month, priorities, date bars, undated tasks and board by actual status. No schema changes or automatic schedule writes.
- Agent Controls sits inside Intelligence. Read-only by default for knowledge and annales extraction; planner apply requires existing explicit confirmation and may be paused independently; undo remains available. Per-user settings only, no public API, credentials, key generation or new AI calls. Display known planning history.
- Test date range and missing/reversed dates, board grouping, disabled agent actions, escape via undo; run existing tests and TypeScript/production build. Deploy only after approval of tested change.
