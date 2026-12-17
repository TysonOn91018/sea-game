# Personal factory outings — 1.0.377

- The submarine opens a private horizontal map of factories owned by this browser profile. It does not query the public homepage collection.
- Apple and dairy are available; all other types are locked. A second factory costs 1,000 shared coins and starts from level one construction. Duplicate types and insufficient funds are rejected.
- Apple and dairy keep their stock, employees and upgrades separately. Dairy's coin field accesses the apple/shared wallet, so both purchase and sale paths use one balance.
- Ownership, wallet and both progression objects are written together to `sea-game-personal-factories-v1` in localStorage. Purchase writes must succeed before the factory switch is completed. The previous tutorial/session saves remain compatible.
- Checkpoints occur every 15 seconds, on switching, on opening the map and when leaving the page. The boot bridge restores apple progression through its existing validation/migration path; dairy progression restores separately.
- Inactive factories use elapsed-time arithmetic based on permanent unlocked production. No employee means no passive output. Temporary golden boosts are excluded. Automatic selling only runs when the factory's existing corresponding ability is unlocked; production alone does not create coins.
- This release accumulates while the site is in the foreground. Background/closed-site income is intentionally not enabled. Restoring a page rebases timestamps so it never credits offline time twice.
- This is local device storage, not account-based cross-device cloud saves. No new per-second Firebase writes, listeners or server timers are introduced.
