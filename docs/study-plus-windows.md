# Study Studio: ChatGPT Plus on Windows

This is a manual local handoff, not a hosted ChatGPT login or a background sync. It supports an exam summary, a mind map, and a MedAtlas animation per course.

1. In **Study → Studio IA**, select an imported course. In **ChatGPT Plus sur Windows**, download a request for a summary or mind map.
2. On the PC, open **LifeOS Plus** from Start. Select that JSON request and confirm the selected text can be sent to ChatGPT. The companion uses the already-authorized local Sign in with ChatGPT profile, not Vercel or a billable API key.
3. Back in Studio, choose **Importer le résultat ChatGPT Plus** and select the result printed by the companion. The original request and result are separate files. Delete the local request when no longer needed: it contains the course text.

For an animation, select the course in **Study → MedAtlas** instead. Download the ChatGPT Plus request, use the same Windows companion, then import the result in MedAtlas. Animation results carry a structured description and an exact excerpt from the cited page for each scene.

The companion runs on demand and does not listen on the network. The Windows profile is encrypted with DPAPI for the current user. The companion folder uses the official local [Sign in with ChatGPT DevKit](https://github.com/openai/sign-in-with-chatgpt-devkit), built beside the scripts, and retains its own notices. The source of the standalone script is `scripts/lifeos-plus-companion.mjs`; the launcher is `scripts/lifeos-plus.cmd` and the shared transfer file is `src/lib/study/plus-transfer.mjs` (copy it next to the script). The preview uses the existing pilot's local sign-in. If that connection is revoked, reconnect through the pilot before generating.

Studio checks the result against the currently signed-in user's source and its content hash. If the course was updated, start again with a new request. Summaries and mind maps cite existing pages in the form `[p. 1]`; MedAtlas checks exact excerpts against the cited pages. In every format, check the claim against the course itself. No course PDF, Office file, API credential, or ChatGPT sign-in token is included in a transfer.

## MedAtlas one click on the connected Windows PC

Start **LifeOS One-click** once in the Windows session. In MedAtlas, choose a lesson and click **Associer ce PC**. Allow loopback access in the browser if prompted, then confirm the LifeOS origin in the Windows dialog. Pairing is saved in that browser. **Générer avec ChatGPT Plus** then saves each selected animation directly, with no downloaded files. No jobs run until that button is clicked. The manual transfer remains available on other devices.

The listener binds only to `127.0.0.1:47643` and accepts the exact production LifeOS origin. It requires the local pairing token for generation, accepts only one animation request at a time, and does not write course text or animations to disk. The local pairing token and ChatGPT credentials are protected separately for the current Windows user. The signed-in LifeOS server checks the source hash and exact page excerpts again on import.
