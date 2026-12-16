# Catalog quote routing: no-send preview

This is a development-only preview for the existing order inquiry form. It is deliberately not a live cutover. HubSpot, form intake, customer pricing and the current item-specific safeguards stay as they are. No schema migration is needed for the preview.

## Run

Use a local checkout and the repository's configured **anon** catalog read access (not a service-role key). Pass these variables only to local development:

```sh
ITL_CATALOG_QUOTE_PREVIEW=1 ITL_CATALOG_QUOTE_PREVIEW_STANDARD_TYPES=knockin npm run dev -- --hostname 127.0.0.1
```

Open `/order-catalog-models/` on localhost. Use fictional contact fields: only the current catalog number is sent to the server. The form displays the decision instead of submitting to HubSpot or redirecting to the thank-you page. Site analytics are disabled in this local mode. The example allowlist is only for testing, not a pricing approval. An empty allowlist returns manual review for every item. This route returns 404 in production even if the flag is set.

The preview uses the server's exact catalog lookup (only catalog number, model type, category, stock status). It does not trust form model type or CRM contact history; it sends no pricing or notifications. Humanized, conflicting type/category, unknown, unavailable, duplicate and unapproved cases go to manual review. Only an explicitly allowed known type with catalog status exactly `Live` can be a standard-quote candidate. Candidate does not mean a confirmed price, stock guarantee, or quote approval.

## Cutover gates

1. Commercial owner approves eligible catalog categories, stock forms, any exceptions, and templates. Keep a separate versioned quote policy; existing catalog classification is not a price list. Decide which internal review alert handles unknown/unavailable items.
2. Wire the production form to a server-side intake that re-resolves the **current inquiry** from Supabase and persists an idempotent inquiry/event. Publish the approved routing output from that server-side path only. Do not trust a hidden browser value, stale contact properties, or a contact-wide flag that can survive another inquiry. Keep the publicly accessible legacy form from triggering price emails after cutover (including its share link); refactor workflows to use the verified per-inquiry event or server-only transport. Preserve the incoming inquiry and internal review if sending is unavailable; do not fall back to legacy pricing. Use a non-production CRM sink while testing; never submit test inquiries to the live form.
3. Replay known humanized and non-humanized cases, unknown, development-only, duplicates, permission/network failure, retries, and the same requester submitting two different catalog numbers. Verify workflow and email decisions in a no-send environment before enabling any send. Coordinate deployment and workflow changes and retain the item-specific safeguard until the new route is proven. If rolling back, disable the quote-producing route first; do not re-enable the faulty general rule by default.
