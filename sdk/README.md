# @solaspay/sdk

Official TypeScript SDK for SolasPay – a payment gateway on the Stellar blockchain.

SolasPay bridges the gap between crypto stablecoin payments (Stellar USDC) and traditional commerce. This SDK allows developers to easily register merchants, process payments, and manage refunds programmatically.

## Installation

```bash
npm install @solaspay/sdk
```

## Quick Start

### 1. Initialize the SDK

```typescript
import { SolasPaySDK } from '@solaspay/sdk';

const sdk = new SolasPaySDK({
  rpcUrl: 'https://soroban-testnet.stellar.org',
  networkPassphrase: 'Test SDF Network ; September 2015',
  contractId: 'CD...', // Your SolasPay contract ID
});
```

### 2. Onboard a Merchant

```typescript
const txHash = await sdk.registerMerchant(
  'merchant_123',
  'GD3J7GYROIPR...', // Merchant payout address
  operatorSecretKey
);
console.log('Merchant registered, Tx Hash:', txHash);
```

### 3. Create a Payment (Escrow checkout)

```typescript
const txHash = await sdk.createPayment(
  'GD3J...', // Customer address
  'payment_abc123', // Payment ID
  'merchant_123', // Merchant ID
  1000000000n, // Amount (1,000.00 USDC, 7 decimal places)
  'CB...', // USDC token contract address
  customerSecretKey
);
console.log('Payment completed, Tx Hash:', txHash);
```

### 4. Create a Refund Request

```typescript
const refundId = await sdk.createRefund(
  'payment_abc123',
  500000000n, // Partial refund: 500.00 USDC
  'Customer requested return',
  'GD3J...', // Requester Address (Merchant, Admin or Operator)
  merchantSecretKey
);
console.log('Refund requested:', refundId);
```

### 5. Process a Refund (Operator execution)

```typescript
const txHash = await sdk.processRefund(
  refundId,
  operatorAddress,
  operatorSecretKey
);
console.log('Refund processed, Tx Hash:', txHash);
```

### 6. Query Payment Details

```typescript
const payment = await sdk.getPayment('payment_abc123', clientPublicKey);
console.log('Payment Status:', payment.status); // 'Confirmed' | 'Refunded'
console.log('Refunded Amount:', payment.refunded_amount);
```

## License

Apache-2.0
