# iOS release 1.3.1 (24)

Confirmed on 4 November 2026 at 15:30 UTC (18:30 Qatar):

- Native Expo production build: finished successfully.
- Apple binary transfer and processing: complete, with matching checksums and a `VALID` build.
- TestFlight: `IN_BETA_TESTING` in the existing internal **Team (Expo)** group.
- App Store: submitted at 15:29 UTC; `WAITING_FOR_REVIEW` with build 24 selected.
- TestFlight release notes and internal group access: verified.
- English App Store description, release notes, and reviewer instructions: saved and verified.
- Eighteen inherited iPhone/iPad screenshots: delivery complete.
- Release setting: `AFTER_APPROVAL` (automatic once Apple approves).
- Production over-the-air update: not published, as requested.

Color Closet now requires Boy or Girl selection before starting. Girl has a
flower top, skirt, frilled socks, bow shoes, and a flower hat. Recorded selection
and clothing prompts use the existing girl voice. The swap button above the
character has been removed. All eight activities remain free with unlimited play.

All 85 tests and TypeScript checks passed. Browser checks covered character
selection, both outfits, and small phone layouts. The production iOS Hermes
export and native build succeeded. The source archive matched the current
character/source files and all 131 dress-up recordings. The signed IPA was
checked for bundle ID, version, build number, and all 131 recording hashes.

## Records

- [Expo build](https://expo.dev/accounts/flybrewx/projects/abc-touch-and-move/builds/20d957d6-e998-4e94-9d6f-4c5e65065fd4)
- [App Store Connect](https://appstoreconnect.apple.com/apps/6759870465)
- App Store version ID: `3cb7c1f4-44ea-4f2b-83ee-6800524de15b`
- Apple build ID: `0e187bb3-0125-45b8-9252-394361cdafba`
- Apple upload ID: `0e187bb3-0125-45b8-9252-394361cdafba`
- Review submission ID: `129eaa1b-f06d-4aea-8a60-28b2809ffe9f`
- Signed IPA SHA-256: `bdee317eeb01588f175dd064923e437bd210b40f625e117359f1292a87388674`
- [Release metadata](app-store-1.3.1.en-US.json)

The original EAS submission stayed queued without starting an upload. It was
canceled before transferring the same verified IPA directly through Apple's
build-upload API. Apple confirmed complete file delivery and matching checksums.

An isolated Expo preview exists on branch `review-1.3.1`, update group
`1242f462-e7cc-4db1-9920-f0c3f57d97f5`. The production channel does not point to
this preview, and no production OTA update was published.
