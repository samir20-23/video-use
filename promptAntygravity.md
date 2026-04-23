hi antygravity,

please read this entire repository and understand its logic.

1. Read the main files first:
   - README.md
   - install.md
   - SKILL.md

2. Read the helper scripts in `helpers/`:
   - transcribe.py
   - transcribe_batch.py
   - pack_transcripts.py
   - timeline_view.py
   - render.py
   - grade.py

3. Understand how this project is designed:
   - it is currently a skill/prompt-based workflow for an AI agent
   - it is not a normal standalone application with a single launcher
   - the repo expects an agent like Claude Code or Codex to use `SKILL.md` as the skill prompt

4. After you understand the repo, do this:
   - explain whether the repo is an app or just a prompt/skill
   - if it is only a skill, say so clearly
   - if the user wants a real app, propose how to build one using this repo
   - use Next.js as the preferred app framework if you are asked to build an interface

5. If you are going to build an app around this repo:
   - keep the existing helpers as backend logic
   - create a Next.js frontend that can:
     * accept a folder of video files or source paths
     * invoke transcription, packing, editing, and render steps
     * show status and results
   - do not break the current repo structure
   - keep all outputs in the user video directory, not inside `video-use/`

6. If the repo is not ready to run as a standalone app, tell the user exactly that and then offer the cleanest path to make it one.

Use this prompt as your starting point and be explicit about what the repo currently is and what it can become.
