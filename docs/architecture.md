# SolasPay Architecture

SolasPay is an open-source payment gateway on the Stellar blockchain that enables merchants to accept crypto payments (USDC) and receive payouts.

This document details the contract structure, roles, cross-contract interactions, and payment lifecycle.

---

## 1. Roles and Permissions

SolasPay implements a three-tier permission model to ensure secure payment and refund operations:

| Role | Authorizations | Key Responsibilities |
|---|---|---|
| **Admin** | Initialized once. Can update the Operator. | Upgrades and core security configurations. |
| **Operator** | Appointed by Admin. Can register merchants, payments, and process refunds. | The gateway backend. Confirms payments and processes payouts/fees. |
| **Merchant** | Registered by Operator. Can submit refunds. | Creates charges and processes customer returns. |
| **Customer** | Direct user. Authorizes the contract to escrow USDC. | Executes checkout transactions on-chain. |

---

## 2. Payment Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Confirmed : create_payment / register_payment
    Confirmed --> PendingRefund : create_refund
    PendingRefund --> Confirmed : reject_refund / cancel_refund
    PendingRefund --> Refunded : process_refund (Full)
    PendingRefund --> Confirmed : process_refund (Partial)
    Refunded --> [*]
```

1. **Payment Creation (`Confirmed`)**:
   - A payment is confirmed either by direct escrow transfer from customer via `create_payment`, or registered by the operator via `register_payment`.
   - The status is set to `Confirmed`, indicating funds are locked in the contract escrow.

2. **Refund Creation (`Pending`)**:
   - The merchant requests a partial or full refund by calling `create_refund`.
   - The refund is stored in `Pending` status.
   - Active refunds (Pending + Completed) are capped at `100%` of the original payment amount.

3. **Refund Processed (`Completed` / `Refunded`)**:
   - The Operator calls `process_refund` after off-chain reconciliation.
   - A 1% operator fee is deducted from the refund and transferred to the operator address.
   - The remaining 99% is sent to the merchant/requester.
   - If total refunded amount reaches the payment amount, the payment shifts to `Refunded`.

---

## 3. Cross-Contract Interaction (USDC Escrow)

SolasPay interacts directly with the standard Stellar Asset Contract (SAC) representing USDC on Stellar.

```mermaid
sequenceDiagram
    autonumber
    actor Customer
    participant SolasPay as SolasPay Contract
    participant USDC as Stellar USDC (SAC)
    actor Merchant
    actor Operator

    Customer->>SolasPay: create_payment(payment_id, merchant_id, amount)
    SolasPay->>USDC: transfer(Customer, SolasPay, amount)
    Note over SolasPay: Payment marked Confirmed
    
    Merchant->>SolasPay: create_refund(payment_id, refund_amount)
    Note over SolasPay: Refund created as Pending
    
    Operator->>SolasPay: process_refund(refund_id)
    SolasPay->>USDC: transfer(SolasPay, Merchant, 99% of refund)
    SolasPay->>USDC: transfer(SolasPay, Operator, 1% fee)
    Note over SolasPay: Refund marked Completed
```
