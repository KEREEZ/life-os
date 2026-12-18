# Reel research (Windows + LifeOS)

This prototype adds **Intelligence → Reel research**. A scoped, revocable import key permits only adding reel records. The panel supports source review, notes, status, and a copyable research prompt; approval does not execute anything. Independent, web-backed research is not automated by this version.

## On your Windows laptop

1. Create a dedicated Instagram saved collection (e.g. LifeOS Ideas). Only save material you want researched. The collector uses an unofficial Instagram API; a dedicated account is safer. No bypass of account challenges is attempted.
2. Install Python, Git and FFmpeg from official sources if missing. Clone the LifeOS preview branch, then in PowerShell open its scripts folder.
3. From LifeOS Intelligence → Reel research, create an import key and copy it privately (this endpoint must first be deployed to production).
4. Run `powershell -File .\lifeos-reels-setup.ps1`. Read the prompts; authenticate locally in the upstream wizard, choose your collection, and confirm the text import. The source is pinned to 7c4dae70538ba40ac5f4378ac3ec2538f1cd185b. Dependencies are installed in an isolated virtual environment. The Instagram session is stored on the PC, not uploaded; the import key is encrypted using Windows user-bound DPAPI.
5. Test without downloads: `powershell -File "$env:LOCALAPPDATA\LifeOS-Reels\lifeos-reels-setup.ps1" -Run -DryRun`.
6. Test real sync: `powershell -File "$env:LOCALAPPDATA\LifeOS-Reels\lifeos-reels-setup.ps1" -Run`. Check the Reel research panel. The collector limits each run to five new reels, with local CPU Whisper and bounded text upload. Do not publish any private media or credentials.
7. After a successful test, optionally schedule the same `-Run` command using Windows Task Scheduler, "Run only when user is logged on", no parallel instances, e.g. daily at 18:00. Configure the action to run the full expanded absolute script path. No scheduling is performed automatically.
8. For each imported reel, copy the research prompt to ChatGPT, verify claims against official sources, save notes and approve/reject. No implementation is triggered by approval.

Local media, frames, sessions, and configs remain in %LOCALAPPDATA%\LifeOS-Reels. Never commit them or share the session file. Revoke the import key in the panel if the PC is lost. Incomplete collection analysis is retained for diagnosis; review the local analysis directory before retrying failed items. Instagram's collection API may not list all older saves, and login may fail due to account protections. No paid API calls are necessary for local transcription.

This is a preview implementation; it has not been validated with your Instagram account or your Windows PC.
