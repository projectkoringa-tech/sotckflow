# Security Specification - StockFlow

## Data Invariants
1. **Products**: Must have a non-negative price and stock. Stock updates must be reflected in `stockHistory`.
2. **Orders**: Must reference an existing customer. Status transitions should only be PENDING -> DELIVERED or PENDING -> CANCELLED.
3. **Identity**: All operations require an authenticated user. (For simplicity in this app, we'll assume a shared dashboard for verified users or a single-owner model).

## The Dirty Dozen Payloads

1. **Self-Assigned Admin**: Attempting to create a document in an `/admins` collection or setting an `isAdmin` field in a profile.
2. **Negative Price**: Creating a product with `price: -100`.
3. **Poison Document ID**: Using a 2KB string for `{productId}`.
4. **Unauthorized Read**: Reading a customer's PII without being authenticated.
5. **Phantom Product Update**: Updating `stock` directly without creating a `stockHistory` record (if business logic required it, but in rules we'll validate keys).
6. **Delivery Date in Past**: Setting `deliveryDate` to a date before `orderDate`.
7. **Status Injection**: Setting status to `DELETED_FOREVER` when only `PENDING`, `DELIVERED`, `CANCELLED` are allowed.
8. **Owner Spoofing**: Setting `ownerId` to another user's UID.
9. **Bulk Delete**: Attempting to delete the entire `products` collection via a wildcard.
10. **Huge Metadata**: Adding a `notes` field with 1MB of junk text.
11. **Relational Orphan**: Creating an order with a non-existent `customerId`.
12. **Future Timestamp**: Setting `createdAt` to 2050.

## Test Runner (Mock)
The tests will ensure `PERMISSION_DENIED` for all above cases.
