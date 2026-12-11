# iOS release 1.3.0 (23)

Confirmed on 27 October 2026:

- Native production build: finished successfully.
- Upload to Apple: finished, processing valid, no upload errors or warnings.
- TestFlight: `IN_BETA_TESTING` in the existing internal **Team (Expo)** group.
- App Store: `WAITING_FOR_REVIEW` with build 23 selected.
- Release: `AFTER_APPROVAL` (automatic once Apple approves).
- English App Store listing, reviewer notes, and TestFlight notes verified.
- Four iPhone and three iPad screenshots inherited with complete delivery.

This release includes Alphabet Bingo and its animated winning lines and
“Yay, Bingo!” narration; ten-step Color Closet, fitted clothing/accessories,
and encouragement that finishes before advancing; and fitted phone home/map
layouts. All 80 tests, TypeScript, and web/iOS exports passed before building.
The release archive was checked against current source hashes and all 110
Color Closet recording hashes. Local exports and developer tooling were excluded.

## Records

- [EAS build](https://expo.dev/accounts/flybrewx/projects/abc-touch-and-move/builds/0492cd2f-abdf-44a9-a715-1ac963484d85)
- [EAS Apple upload](https://expo.dev/accounts/flybrewx/projects/abc-touch-and-move/submissions/419e94b6-a0b7-46e0-89c9-6c0898d096de)
- [App Store Connect](https://appstoreconnect.apple.com/apps/6759870465)
- Apple build ID: `a978dad7-43e5-457e-bb8a-c0adc4eb406b`
- App Store version ID: `fd43f663-f856-4cf7-a9a3-12a886ab8d27`
- Review submission ID: `c3641500-36d2-497a-b348-d96aaae4babd`
- [Release metadata](app-store-1.3.0.en-US.json)

EAS's optional TestFlight changelog feature was unavailable on this account's
plan. The standard upload succeeded; TestFlight notes were saved directly
through Apple's API and verified afterward.

Apple required the newer social-media questionnaire answers before accepting
review. The editable app-info declaration was updated to `socialMedia: false`
and `socialMediaAgeRestricted: false`, based on the app having no social feeds
or related user-generated content features. The existing `FOUR_PLUS` rating
and `FIVE_AND_UNDER` child age band were retained. See
[Apple's age-rating definitions](https://developer.apple.com/help/app-store-connect/reference/app-information/age-ratings-values-and-definitions).
