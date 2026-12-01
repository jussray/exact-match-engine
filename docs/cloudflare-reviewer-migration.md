# Exact Match Cloudflare migration foundation

This branch stages the D1 reviewer API, not the complete migration. Production remains unchanged.

1. Confirm a dedicated D1 database and an approved data migration or explicitly authorized empty-workspace initialization. Never silently replace or discard an existing workspace.
2. Establish a production Access application for the admin and reviewer API paths, preserving the public homepage. Use a human identity policy, not the preview-only non-identity application. Confirm the exact issuer and audience.
3. Apply the D1 schema only to the dedicated database. Provision authorized reviewer subjects and verified emails through an approved administrator process; no public signup. Set EXACT_MATCH_DB, ACCESS_ISSUER, ACCESS_AUD and PUBLIC_ORIGIN on the server only.
4. Integrate handleReviewerApi into the deployed Worker entrypoint before the framework handler. Replace the Supabase auth provider, sign-in route and persistence client with same-origin session/workspace requests. Preserve save ordering and handle 409 conflicts without overwriting evidence. Do not mark reviewer access active until runtime proof.
5. Run node --test tests/cloudflare-reviewer-api.test.mjs, bun run typecheck, bun run test, bun run build and browser tests. Verify signed-out denial, unauthorized identities, real Access login/logout, D1 reload persistence, concurrent edits and public entrance availability.
6. Confirm protected review, exact release identity and rollback before deployment. Preserve any legacy data and configuration until migration and rollback are verified.

No infrastructure creation, secret installation, permission edits, data movement, activation or deployment is authorized by this document.

Client migration staged: same-origin reviewer-status, session, enter, workspace endpoints; no password collection. Access login must protect the enter/session/workspace paths with one approved audience. Public status must remain outside the Access redirect. Worker entrypoint and actual build pipeline still require integration, and tests must run on the exact candidate. Legacy Supabase files remain retained.
