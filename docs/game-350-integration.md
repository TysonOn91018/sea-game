# Game v1.0.350 integration

The game files and assets from the supplied sea-game-v1.0.350 folder are integrated as v1.0.351. Story creation and the shared homepage remain in place.

- The existing URL-fragment character profile supplies name, personal outfit, and body proportions to the updated character renderer.
- Milk profiles open the native milk controller; other profiles retain the existing first-factory presentation adapter.
- Apple and milk completion controllers report through the existing shared-map outbox. The map retains its existing three-stage display format.
- The imported wardrobe renderer is built from character/upstream with character/build-embed.py; the body-size bridge is added during generation.

Validation: 29 Node checks pass, including common tutorial/experience behavior, wardrobe switching, profile encoding, map synchronization, and native milk completion. Browser checks cover apple startup, milk switching, and a milk profile link opening the correct tutorial without application console errors. No test factories were built or published during browser checks.
