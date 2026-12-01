# REEL Rewind 06 / The Living Room

The Live TV room now contains a 12-station archive planning guide with remote-focusable native buttons, previous/next, surprise selection and local JSON file import. It reuses existing spatial focus and gamepad selection. The guide refreshes only a loaded local session, preserves button focus and clears the session and timer when the room redraws or closes. Shell cache v14 includes the new module; no video or imported file is cached.

The dependency-free JavaScript compatibility port accepts the same REEL_ARCHIVE_GUIDE_V1 input schema and repeats the same finite-window UTC slot arithmetic as ReelCommons at e245b05f02ccad1ea6cb85c40551a110e22f0bf5. It validates registry/catalog structure and source identity, rights-record window, territory and revocation. It does not accept serialized compiled schedules; it constructs a frozen local session instead, so upstream registry digest pinning is not reproduced in this consumer. This is an offline planning preview, not authenticated approval or playback. No external routes, authority, cross-repo network calls, private Jellyfin changes or RCTV changes.

Upstream source references:
- src/reelBroadcast.ts: 0b507177af241fff054a22a1b8994598185b3257
- src/reelArchive.ts: 5667bb994e442bda4663fb69a98bab42618a8469
- src/reelSchedule.ts: 2cdf2df361bc146ed519bfc572e900ebb4ea024b
- src/reelStations.ts: a9d4ff2b0c17cb0834d97a51c99e4998dfb1f728
- src/reelGuide.ts: 5ac388cbff78997011a4adeabeb376cb4dc9cadf

Node tests reproduce the upstream guide fixture and boundary outcomes. This is a manually maintained compatibility implementation, not a shared compiled library; future schema changes require updating both and expanding parity coverage. Existing browser CI and physical Xbox/Fire TV/mobile testing remain necessary. Actual media, full-screen playback, verified rights and synchronization remain outstanding.
