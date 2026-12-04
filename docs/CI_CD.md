# Neo Glide CI/CD

Normal development uses **Dev** (case-sensitive). The repository default is Dev;
release pull requests target **main**. Main requires the GitHub Actions
`Required checks` check and a pull request, including for the administrator.
No second reviewer is required. Force-push and deletion are disabled.

Picomatch's repeated-wildcard advisory currently has no published fixed version.
Both build dependency trees use the explicit, pinned local
[backport](../vendor/picomatch/README.md). CI checks source integrity, bounded
regression cases and advisories for the original upstream package before the
unchanged high-severity npm audit gate. New upstream advisories fail closed.
This is a source backport, not an audit suppression or a claim of arbitrary
glob/regex safety. Replace it after validating a supported upstream release.

## Workflows

- **CI**: Dev pushes, pull requests into main and calls from Release. Node 22,
  ESLint, game and pipeline tests, backend tests, required local Auth/Firestore
  emulator integration, Android tests/lint/release compilation, and an iOS
  Release simulator build plus a fresh-device navigation/flight UI test.
- **Release**: main pushes and manual main runs. Both platform checks and signed
  builds must pass before any deployment. `AUTO_PUBLISH_ENABLED=false` makes
  main pushes dry runs. Manual `dry_run=true` always prevents deployment.
- **Device validation**: a manual main Release run with `dry_run=false` and
  `device_test=true` uses only internal TestFlight/Play and Sandbox functions.
  It works while automatic public publishing is paused. See
  [DEVICE_SECURITY_TEST.md](DEVICE_SECURITY_TEST.md).
- **Single-store release**: manual main Release runs accept `store=ios` or
  `store=android`. Both platforms still pass checks, signing and store preflight;
  only the selected store is uploaded. Automatic main releases retain both stores.
- **Grouped Apple review**: a public manual run with `store=ios` and
  `ios_submit_for_review=false` stages the binary and metadata after Firebase
  deployment. It does not submit an App Store review. The `ios-store` ledger stays
  unresolved until the exact build and new IAP versions are submitted together
  through App Store Connect. Verify that actual submission before recording
  `Submitted; awaiting store review`. Retry inputs are immutable; never switch
  an existing run from staged to automatic review or broaden its store targets.
- **Confirm Play review result**: an owner checks the exact build in Play Console
  and records its final outcome. Run on main, initially for existing build **5**,
  only once that build is actually approved/available or rejected. Approval must
  not be inferred from a successful API upload or a `completed` track status.

Release jobs use a queued concurrency group. Do not cancel a release after an
upload starts. Use **Re-run failed jobs**, preserving its original run number,
artifacts and manifests. A full rerun that changes signed bytes fails the
artifact-identity check instead of silently reusing an occupied build number.

## Versions and release notes

`package.json.version` is the marketing-version source. Run `npm run version:sync`
after editing it; this updates the public version file and Xcode marketing
version. Android reads package.json directly. Commit release notes at
`ci/changes/<version>/` for every Play locale in `ci/store-localizations.json`.
The localized store descriptions and subtitles live in that JSON file.
`prepare-store-metadata.mjs` maps Apple and Play locales and prepares all five
languages for a public submission. Device-only lanes keep existing metadata.
Play release notes must fit 500 characters. Do not reuse an already released Apple version.

Both store build numbers are **100 + Release workflow run_number**, excluding
run_attempt. Store preflight rejects occupied or lower numbers unless a matching
ledger entry proves this is the same run, commit and artifact. If an out-of-band
upload overtakes the counter, increase `buildNumberOffset` in `ci/release.json`.

App identifiers differ intentionally:

| Platform | Identifier |
| --- | --- |
| Android | com.cgtygrss.neoglide |
| Apple | com.cgtygrssgame.neonglide |
| Apple team / app | 5NA3743WWP / 6755588297 |

Android starts on existing closed track **alpha**. After Google approves
production access, change `androidTrack` to `production` through Dev → main.
Production Android then requires real native and web ad IDs. Closed testing
uses demo inventory. iOS store packages require the existing live iOS inventory.
Fresh installs open directly in local family play. The simulator test opens
Pilot → Account → Enable online features before selecting Under 13 and verifies
that online services remain unavailable. Simulator binaries use an isolated
Xcode realm; physical-device environment verification is unchanged.

## Protected publishing configuration

Environment **store-release** accepts only the **main branch**. Neither Dev nor
pull-request jobs receive signing secrets. Actions are pinned to commit SHAs;
npm, Ruby and CI-tool dependency locks are committed. Signing material is created
in temporary runner storage, never uploaded as a diagnostic artifact, and removed
in cleanup steps. Signed AAB/IPA files and their source/hash manifests are retained
for 30 days; test reports for 14 days. This is a public source repository, so
never store credentials in source, release notes or workflow logs.

Environment secrets:

| Secret | Purpose |
| --- | --- |
| ANDROID_KEYSTORE_BASE64 | Existing upload-key.jks; never generate a replacement |
| ANDROID_KEYSTORE_PASSWORD / ANDROID_KEY_PASSWORD | Existing upload key passwords |
| NEO_GLIDE_PLAY_BILLING_PUBLIC_KEY | App's Play licensing public key |
| IOS_CERTIFICATE_BASE64 / IOS_CERTIFICATE_PASSWORD | Encrypted Apple Distribution PKCS#12 |
| IOS_PROFILE_BASE64 | App Store profile for the app/team permitting production App Attest and Game Center |
| ASC_KEY_ID / ASC_ISSUER_ID / ASC_PRIVATE_KEY_BASE64 | Existing App Store Connect API key with app release permission |
| FIREBASE_FUNCTIONS_ENV | Complete existing backend/.env.neo-glide-live configuration |

Run `bash scripts/ci/configure-signing.sh` **in your own Terminal** to configure
passwords and export only the Apple Distribution identity for team 5NA3743WWP.
Inspect and allow the macOS Keychain prompt yourself. The script uses random
temporary PKCS#12 encryption and deletes that file; passwords are read silently
and sent directly to GitHub encrypted secret storage.

Device mode pins `ci/release.json.appleInternalBetaGroupId` to the existing
internal Testing group, verifies its app/internal status through Apple, and never
submits an App Store version. A released internal TestFlight build is distinct
from an App Store release. Android device-mode review acknowledgements select
`channel=device-test`; public/alpha releases retain `channel=store`.

Environment variables: `ANDROID_KEY_ALIAS=upload`, `GCP_WORKLOAD_IDENTITY_PROVIDER`,
`PLAY_PUBLISH_SERVICE_ACCOUNT`, `FIREBASE_DEPLOY_SERVICE_ACCOUNT`,
`IOS_ADMOB_APP_ID` and `VITE_ADMOB_REWARDED_IOS`. Before Play production, also
configure `ANDROID_ADMOB_APP_ID` and `VITE_ADMOB_REWARDED_ANDROID`. Optional `NEO_GLIDE_PLAY_GAMES_APP_ID` defaults
to disabled; do not put an empty value into the Gradle property.

## Cloud identities and store access

`node scripts/ci/bootstrap-cloud.mjs` prints a read-only setup plan using the
owner's existing Firebase CLI login. `--apply` creates the dedicated accounts,
OIDC provider and additive IAM bindings, preserving existing policies/etags:

- `neo-glide-play-publisher@neo-glide-live.iam.gserviceaccount.com` has no project
  role. Play Console must give it app-only read, test release and production
  release access. Google's release permission also carries policy/deep-link
  capabilities. Do not grant administrator, financial, refund or pricing access.
- `neo-glide-firebase-deployer@neo-glide-live.iam.gserviceaccount.com` receives
  Cloud Functions Developer, Firebase Hosting Admin, Firebase Rules Admin,
  Datastore Index Admin, Service Usage Consumer and Firebase Viewer in this
  project. The custom `neoGlideFunctionAccessPublisher` role adds only
  `cloudfunctions.functions.setIamPolicy` and `run.services.setIamPolicy`,
  required to create public HTTPS functions. It permits changing access policies
  on this project's functions/Cloud Run services; no Cloud Functions Admin role
  is granted. Service Account User is bound separately to the existing compute
  runtime account and the App Engine default account required by the pinned
  Firebase CLI's preflight, never at project scope.
  As expected, ability to deploy server code also allows acting through that
  server's runtime identity; this account is restricted to trusted main jobs.
- Trust is bound to immutable GitHub repository/owner IDs, refs/heads/main and
  this repository's exact release.yml workflow. No downloadable Google key or
  long-lived FIREBASE_TOKEN is used. Runtime purchase-validation permissions
  remain on the existing compute account and are not expanded by this setup.

Apple must already have complete store metadata, screenshots, privacy/content
declarations and required agreements. The pipeline preserves existing review
submissions; it never rejects or cancels them. It only changes version/release
notes and sends the exact selected build for review with automatic release.
Google Managed publishing must be off for automatic availability after approval.
The workflow does not invent legal declarations or purchase-review information.

## Deployment, review and recovery

### Privacy processing activation gate

`backend/shared/privacy-release.json` records **pending** online and advertising
processing reviews. As of 29 November 2026, the owner has not confirmed the
applicable international-transfer safeguards. Neither a player checkbox nor
general Google terms certifies these safeguards. `release-mode.mjs` and
`firebase-deploy.mjs` reject public **and real-device/internal** distribution while
the online review is pending; signed dry runs remain available. This additional
gate applies even when `AUTO_PUBLISH_ENABLED=true` or `device_test=true`.

Complete provider/counterparty and transfer-mechanism review first, including any
required signature/notification. Keep contracts, signatures, addresses and
submission receipts outside git. Then update only the public status, valid review
date and non-sensitive private evidence reference through Dev → main. Advertising
has a separate review and consent-configuration reference; it cannot be enabled by
online-service agreement. Never mark a contract, notice filing, native refund test
or App Check device proof complete because a software fixture passed.

The client uses the same readiness state. It starts locally, keeps verified
online/test caches in separate local copies while online access is unavailable,
and records acceptance of the game and online service terms at entry. The startup
dialog presents the privacy/KVKK notices as information. Advertising privacy
choices use the provider and system forms for eligible players. Document-content hashes are
generated by `legal:build`, so changed text invalidates an old acknowledgement
even if its human date was accidentally left unchanged. Successful sync records
the client assertion and server receipt time once per approved document version;
these are not blanket consent or cryptographic proof that the person read it.
Existing-account deletion/rights access does not require accepting new game terms.

These source controls do not deploy themselves or resolve historical/live
provider processing. Existing store reviews, data-rights requests and the earlier
device/migration/notification gates still require their own checks. See
[the dated privacy/security review](PRIVACY_SECURITY_REVIEW_2026-11-29.md).

### Dependency installation and publisher secrets

All CI/Release npm installs use `--ignore-scripts`. The reviewed lifecycle package
versions and npm tarball integrities are listed in `ci/install-script-policy.json`;
unexpected additions/changes fail before installation. Only the existing pinned
Firebase CLI RE2 native dependency is explicitly rebuilt by
`scripts/ci/prepare-native-tools.mjs`. Do not enable all dependency hooks to fix a
build. esbuild and the runtime libraries were tested after fresh script-disabled
installs. Ruby/Gradle/compiler code remains trusted executable build tooling;
this is a reduced npm hook surface, not a claim that dependencies cannot execute.

Apple release credentials and the deployment-write token are scoped to the
specific publisher steps that need them, not dependency-install or Bundler steps.
Android upload-key passwords and Apple certificate material are scoped to
configuration validation and signing setup. Once prepared, the signing files or
keychain are necessarily accessible to the trusted platform build; step-scoped
environment variables are not a sandbox for that compiler process.
Preserve the existing main-only environment/OIDC boundary and pinned actions.

The order is checks → both signed artifacts → store/review preflight → changed
Firebase components → iOS/Android submissions (one at a time). Firebase component
hashes are compared against the last successful deployment, including on retries;
partial failure cannot cause a missed backend change on the next main merge.
Rules/indexes deploy before functions, indexes must become READY, then both
Hosting sites deploy. The workflow does not use `--force` to delete functions.

Store approval is asynchronous and either store may release first. The online
security migration deliberately changes compatibility: legacy sync is read-only
and economic writes return 426. The first protocol-1 sync preserves the previous
cloud save permanently, then starts a validated bank from server receipt records.
Do not merge this change into an automatic release until the owner has reviewed
that update requirement and outstanding store reviews. Keep automatic publishing
paused while merging for a signed dry run/device validation; complete real-device
checks before enabling a normal release.
See [ABUSE_PROTECTION.md](ABUSE_PROTECTION.md) for migration and activation gates.

`FIREBASE_FUNCTIONS_ENV` must explicitly contain `APP_CHECK_MODE=monitor` or
`enforce`. Deployment rejects emulator/debug-token settings and test receipt
configuration. Monitor allows missing tokens; it is a staging state, not enforced
attestation. Device-test deployment forces enforcement only on Sandbox functions.
Normal/public deployment requires `APP_CHECK_MODE=enforce`; switch the complete
production environment after real TestFlight/Play device proofs.
The signed iOS app must carry the production App Attest entitlement. A profile
may list both development and production; the signing preflight accepts that
Apple format but still rejects profiles that cannot sign production attestation.
The current replacement profile is **Neo Glide App Store App Attest 2026**.

Production/Sandbox notification functions and `apiSandbox` are additive endpoints.
The economy-operation refund index must be READY before deploying Functions.
Register Apple notification URLs and verify signed delivery separately; deploy
success does not configure App Store Connect's notification subscription.

GitHub deployment records retain run/commit/build/hash and submission state.
Apple's actual review state is queried. Play's API cannot reliably establish
final review completion; the owner acknowledgement closes that release record.
An interrupted upload keeps an unresolved record, so another commit cannot pass
it. The same run refreshes store state, verifies any existing Play bundle hash,
and resumes without re-uploading a successful submission.

Reports distinguish **submitted for review** from **confirmed live**. Build
success is not a legal-compliance or error-free-game guarantee. A partial store
submission cannot be rolled back atomically: preserve its successful submission,
fix the failing step and rerun failed jobs. For a released defect, prepare a new
version on Dev; do not reuse an old build number or automatically withdraw an app.

Reruns use the original workflow commit. If delivery code itself is broken, fix
it through Dev → main. An owner can recover the missing store submission using
the exact retained signed artifact after matching its SHA-256, source/main
identity, passing checks and review gates. Preserve the successful other-store
submission. Check the exact Play build's Console availability before acknowledging
it on the correct channel; a manual recovery does not turn the failed Actions run
green. Build 103 used this path for Android after Fastlane rejected an unsupported
option before any upload. The lane contract test now validates options against
the installed locked Fastlane schemas as well as executing distribution guards.

First activation: obtain a passing signed dry run and resolve outstanding review
gates, then set repository variable `AUTO_PUBLISH_ENABLED=true`. Until then every
main merge validates packages without deployment. To pause future automatic
submissions set it back to false; this does not undo a submission already made.
