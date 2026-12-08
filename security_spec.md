# MIPS STORE Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Orders (`/orders/{orderId}`)**:
   - Document ID must be `^[a-zA-Z0-9_\-]+$` and `<= 128` characters.
   - New orders MUST start with `status == "pending"`, `paymentMethod == "COD"`, `currency == "MAD"`, `items.size() >= 1 && items.size() <= 20`, `totalMad >= 1 && totalMad <= 500000`, and server timestamps `createdAt == request.time && updatedAt == request.time`.
   - Customer PII (`customerName`, `customerPhone`, `customerEmail`, `address`, `note`) MUST NEVER be readable or listable by unauthenticated visitors or non-admin signed-in users; ONLY `isAdmin()` may `get` or `list` `/orders`.
   - Only `isAdmin()` may update or delete orders, and `createdAt` must remain immutable.
2. **Storefront Config (`/storefront/public`)**:
   - Public `get` only on document ID `public`; `list` is forbidden.
   - Only `isAdmin()` may `create` or `update` `storefront/public`, with valid `priceMad`, `compareAtMad`, `storeName`, and `updatedAt == request.time`.
3. **Admins (`/admins/{adminId}`)**:
   - Only verified `elhassaneelmouden@gmail.com` (`email_verified == true`) or existing `/admins/{uid}` holders qualify as `isAdmin()`.
   - Users cannot self-assign admin roles (`create`, `update`, `delete` restricted strictly to `isAdmin()`).

## 2. "Dirty Dozen" Adversarial Payloads
1. Unauthenticated `list` on `/orders` -> `PERMISSION_DENIED`
2. Non-admin signed-in `get` on `/orders/{orderId}` (PII leak attempt) -> `PERMISSION_DENIED`
3. Guest `create` on `/orders/{orderId}` with `status: "delivered"` (State shortcutting) -> `PERMISSION_DENIED`
4. Guest `create` on `/orders/{orderId}` with shadow field `isVerified: true` -> `PERMISSION_DENIED`
5. Guest `create` on `/orders/{orderId}` with client-forged `createdAt` (`!= request.time`) -> `PERMISSION_DENIED`
6. Guest `create` on `/orders/{orderId}` with `1500`-char `orderId` (ID poisoning) -> `PERMISSION_DENIED`
7. Guest `create` on `/orders/{orderId}` with `items: []` or `25` items -> `PERMISSION_DENIED`
8. Guest `create` on `/orders/{orderId}` with `totalMad: -50` or `currency: "USD"` -> `PERMISSION_DENIED`
9. Non-admin `update` on `/orders/{orderId}` changing `status` -> `PERMISSION_DENIED`
10. Unverified email spoofing `email: "elhassaneelmouden@gmail.com"` (`email_verified: false`) reading `/orders` -> `PERMISSION_DENIED`
11. Non-admin `create` on `/admins/{myUid}` (privilege escalation) -> `PERMISSION_DENIED`
12. Non-admin `update` on `/storefront/public` changing `priceMad: 1` -> `PERMISSION_DENIED`
