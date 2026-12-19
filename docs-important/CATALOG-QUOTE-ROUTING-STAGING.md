# Catalog quote routing: staging, decisions, rollout and rollback

Status: **staging only**. Production behaviour is unchanged. The HubSpot-side guard for HU 254159 stays active.

## What was wrong

The order form posts from the browser straight to HubSpot. HubSpot workflows read the visitor-selected `model_type`. For HU 254159 the catalog says Humanized / Target-Humanized / In Development, but the submission said "Knockin", so the standard pricing sequence started. A narrow HubSpot guard for that one catalog number is live and must stay until this replacement is approved and verified end to end.

## What this branch adds

- `src/lib/catalog/quoteRouting.ts`: decides the route from the **catalog row only**. It normalizes the submitted number (`hu254159`, `HU-254159`, `hu 254159`, en dash and so on all become `HU 254159`) and does an exact, read-only Supabase lookup on the server. Rules:
  - Humanized in the model type or in any category item → manual review, always.
  - Unknown, not found, ambiguous (0 or 2+ rows, or a number mismatch), lookup failure or timeout, missing or malformed number → manual review.
  - Standard only if model type, **every** category item and availability are on the approved allowlist.
  - Empty allowlist → everything goes to manual review.
- `src/lib/catalog/quoteRoutingPolicy.ts`:
  - `APPROVED_QUOTE_POLICY` is empty (unapproved).
  - `STAGING_EXAMPLE_POLICY` is a fictional example used only in staging.
  - `quoteRoutingMode()` is hard-wired to `off` on production. Previews are `staging`. Local development is `staging` only with `ITL_QUOTE_ROUTING_STAGING=1`.
- `src/lib/catalog/catalogInquiry.ts`:
  - One inquiry, one decision, one hand-off.
  - The HubSpot mapping is explicit: `standard` → `catalog_standard_quote`, `manual_review` → `catalog_manual_review`.
  - `model_type` sent to HubSpot is the **catalog** classification. The visitor's pick is kept as `visitor_model_type`. Also sent: `catalog_number_submitted`, `catalog_category`, `catalog_availability`, `quote_route`, `quote_route_reason` and `quote_policy_version`.
  - Retries with the same `inquiryId` return the first result and never hand off again.
  - If the hand-off fails the inquiry is reported **not recorded**. The visitor sees an error, not success, and can retry. It never falls back to the standard path.
- `src/app/api/catalog/inquiry/route.ts`:
  - Returns 404 when routing is off, which includes production.
  - A strict schema allows only the form's own fields, so a browser cannot send a route, policy or "approved" flag.
  - Supabase credentials stay on the server.
  - The staging sink stands in for HubSpot. It logs the decision without contact details and sends nothing.
- The order form (`/order-catalog-models/`) uses that route only in staging. Analytics and HubSpot tracking (including HubSpot collected forms) are off in staging, so fictional contacts never reach live systems.

## Staging test results

Tests: `npx vitest run src/lib/catalog src/app/api/catalog/inquiry`. These are unit and route tests with a mocked catalog and sink, using the real catalog values for HU 254159 and KI 242813.

| Case | Expected | Result |
|---|---|---|
| Eligible regular knock-in (KI 242813: Knockin / Point Mutation, Immunodeficient / Live) | standard → `catalog_standard_quote` | pass |
| HU 254159 with visitor selection "Knockin" | manual review (`humanized`); `model_type`=Humanized, `visitor_model_type`=Knockin | pass |
| HU 254159 even if a policy approved humanized | manual review | pass |
| Knock-in row with a Target-Humanized category | manual review | pass |
| Formatting variants (`hu254159`, `HU-254159`, `hu 254159`, `HU_254159`, en dash, `Hu.254159`) | all resolve to `HU 254159` | pass |
| Mismatched form value (eligible KI with visitor "Humanized") | catalog decides: standard | pass |
| Unavailable stock (In Development, Sperm/Embryo Cryopreserved, F0 Live, F1 Live, F0 Embryo Cryopreserved, empty) | manual review (`not_ready`) | pass |
| Category item not on the allowlist / empty category | manual review | pass |
| Approved production policy (empty) | everything manual review | pass |
| Lookup error, timeout, not found, two rows, number mismatch | manual review, never standard | pass |
| Malformed, wildcard, overlong, blank number | manual review, no database call | pass |
| Duplicate request (same `inquiryId`) | one hand-off, second returns first result | pass |
| Concurrent duplicate | one hand-off, second gets 409 pending | pass |
| HubSpot hand-off fails | 503, `recorded:false`, retry with same id records once, never standard | pass |
| Browser-supplied `route` / `quote_route` / `approved` | 400, no lookup | pass |
| Production (`VERCEL_ENV=production`), even with the flag set | 404, no lookup | pass |
| Database error text | not leaked | pass |

On the Vercel preview for this branch, the same route runs against the real catalog, read-only, through the fake sink (see the PR for live results).

## Decisions Greg needs to make before rollout

1. **Eligible model types** for the existing standard quote path (for example, is it only `Knockin`? What about `Knockout` and `Conditional Knockout`?).
2. **Eligible category items.** The catalog stores a comma-separated list. Every item on a row must be approved. Values seen include: KO, CKO, Other, Overexpression, Point Mutation, Fluorescent Model, Cre/Dre Toolbox, Disease Model, Immunodeficient, Random Transgenic, and "Other Toolbox (non-Cre, non-Fluorescent)". Humanized is always excluded.
3. **Eligible stock statuses.** Values seen: `Live`, `F0 Live`, `F1 Live`, `Sperm Cryopreserved`, `Embryo Cryopreserved`, `F0 Embryo Cryopreserved`, `In Development`.
4. **The HubSpot side:**
   - which form or destination receives each route (`catalog_standard_quote`, `catalog_manual_review`);
   - that the pricing workflow enrolls **only** on the standard destination and reads the catalog-sourced `model_type`, never `visitor_model_type`;
   - who is alerted for manual review.
5. **A durable idempotency store** for production. Staging uses per-instance memory. Options are a Supabase table with a unique `inquiry_id`, or a KV store.
6. **Whether to retire or lock down the legacy direct-to-HubSpot path**, including the public share link of the HubSpot form, so it cannot trigger pricing after cutover.

Nothing here sets or implies a price. The catalog classifies items; the policy says only which classifications may use the existing standard path.

## Rollout

1. Greg approves 1–4. Record the policy in `APPROVED_QUOTE_POLICY` with a new `version`, in a reviewed PR.
2. Add the durable idempotency store (5) and a real server-side HubSpot sink. Send to a **sandbox** HubSpot portal or test destination first.
3. Make the HubSpot changes (4) in a sandbox and test there: an eligible knock-in, HU 254159 with "Knockin", an unknown number, a failed lookup, a duplicate and a retry. Confirm that no pricing email is sent outside the standard path.
4. Change `quoteRoutingMode()` to allow production, behind an explicit env switch, in a reviewed PR. Deploy with the switch **off**.
5. Turn the switch on. Watch the first inquiries end to end.
6. **Keep the HU 254159 HubSpot guard active** throughout. Remove it only after the new route is verified end to end, in a separate approved change.

## Rollback

- Turn the production switch off, or revert the PR that enabled it. The form goes straight back to the existing direct-to-HubSpot path, and the HU 254159 guard is still there.
- Revert any HubSpot workflow changes. Do **not** re-enable a general rule that prices from the visitor's `model_type`.
- Inquiries already routed to manual review stay with staff. Nothing needs replaying.
