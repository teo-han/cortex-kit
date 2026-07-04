---
id: TC-010
title: Shopper places an order end-to-end and all postconditions hold
feature: order-placement
priority: P0
type: smoke
status: ready
tags: [orders, checkout, payments, email]
generated_at_commit: a1b2c3d
---

# TC-010 — Shopper places an order end-to-end and all postconditions hold

> Example test case for e-commerce order placement. Illustrates the
> `test-case.md` template applied to a multi-subsystem flow where
> postconditions span inventory, payments, email, webhooks, and audit logs.

## Objective

Verify the complete order flow — browse catalog, add to cart, checkout, pay,
and receive confirmation — and that every backend postcondition (order record,
email, inventory decrement, payment charge, webhook, audit log) holds.

## Preconditions

- Test shopper is logged in with a saved test card (Stripe test token).
- Product "Widget" has stock ≥ 5.
- The cart is empty.
- The webhook receiver is reachable and its log is accessible.

## Steps

| # | Action | Expected Result |
|---|---|---|
| 1 | Navigate to the catalog and open "Widget". | Product detail page shows price and stock status. |
| 2 | Set quantity to 2 and click "Add to cart". | Cart badge updates to 2; cart line shows Widget x2 with the correct subtotal. |
| 3 | Open the cart and click "Checkout". | Checkout page renders with the saved card selected. |
| 4 | Confirm the shipping address and click "Place order". | Page redirects to an order confirmation screen; `POST /api/orders` returns 201 with an order id. |
| 5 | Inspect the test mailbox. | Order confirmation email arrives within 30s, addressed to the shopper, with the order id and totals. |

## Postconditions

- An order record exists in `orders` with status `created` and the correct line
  items and totals.
- Inventory for "Widget" is decremented by 2.
- A payment charge is recorded (Stripe test charge) and linked to the order.
- An `order.created` webhook was dispatched to the receiver and logged.
- An audit log entry records order creation with the shopper's id.

## Edge Cases

- **Quantity limit:** attempt to set quantity above available stock; verify the
  UI blocks and `POST /api/orders` rejects with a 409.
- **Last item in stock:** set stock to 1 and order quantity 1; verify inventory
  reaches 0 and the product shows "out of stock" afterward.
- **Payment timeout:** simulate a Stripe timeout; verify the order is not
  created (or is rolled back) and no inventory is decremented.
- **Back-button after checkout:** press the browser back button after the
  confirmation screen; verify the cart is empty and re-submitting does not
  create a duplicate order.
- **Coupon applied:** apply a valid coupon at checkout; verify totals reflect
  the discount and the order record stores the coupon code.

## Notes

- Test data: `tester@acme.test`, Stripe test card `4242 4242 4242 4242`,
  product "Widget" seeded with stock 5.
- Webhook receiver endpoint: `https://hooks.acme.test/order-events` (test
  fixture).
- See `_meta.md` for the inventory/payment/email subsystem dependencies.
