# Local Contract Invocation (Stellar CLI Recipes)

This guide provides recipes for compiling, deploying, and invoking the SolasPay smart contract on the Stellar Testnet using the official `stellar` CLI.

## Prerequisites

Ensure you have the Stellar CLI installed:

```bash
cargo install --locked stellar-cli
```

Add the Testnet network configuration:

```bash
stellar network add \
  --passphrase "Test SDF Network ; September 2015" \
  --rpc-url "https://soroban-testnet.stellar.org" \
  testnet
```

Generate credentials for testing (keys will be stored in your system):

```bash
stellar keys generate --network testnet admin
stellar keys generate --network testnet operator
stellar keys generate --network testnet merchant
```

---

## 1. Build and Deploy

### Build WASM

Compile the contract to WebAssembly:

```bash
cargo build --release --target wasm32-unknown-unknown
```

### Deploy Contract

Deploy the WASM to Testnet:

```bash
stellar contract deploy \
  --wasm target/wasm32-unknown-unknown/release/solaspay.wasm \
  --source admin \
  --network testnet
```

This returns a `CONTRACT_ID` (e.g. `CD...`). Keep this ID for subsequent commands.

---

## 2. Invocation Recipes

### Initialize Contract

Call `initialize` once to establish roles:

```bash
stellar contract invoke \
  --id <CONTRACT_ID> \
  --source admin \
  --network testnet \
  -- initialize \
  --admin <ADMIN_ADDRESS> \
  --operator <OPERATOR_ADDRESS>
```

### Register Merchant

The operator registers a merchant identity mapping:

```bash
stellar contract invoke \
  --id <CONTRACT_ID> \
  --source operator \
  --network testnet \
  -- register_merchant \
  --merchant_id "merchant_123" \
  --merchant_address <MERCHANT_ADDRESS>
```

### Create / Register Payment

Confirm a payment in the gateway registry (escrows the payment):

```bash
stellar contract invoke \
  --id <CONTRACT_ID> \
  --source operator \
  --network testnet \
  -- register_payment \
  --payment_id "payment_abc123" \
  --merchant_id "merchant_123" \
  --amount 1000000000 \
  --token <USDC_TOKEN_CONTRACT_ID>
```

### Create a Refund

Submit a refund request (can be partial) for a confirmed payment:

```bash
stellar contract invoke \
  --id <CONTRACT_ID> \
  --source merchant \
  --network testnet \
  -- create_refund \
  --payment_id "payment_abc123" \
  --refund_amount 500000000 \
  --reason "Customer requested return" \
  --requester <MERCHANT_ADDRESS>
```
*Output: `"refund_1"` (refund ID)*

### Process a Refund

The operator processes the pending refund request, sending 99% to the merchant and 1% as a processing fee:

```bash
stellar contract invoke \
  --id <CONTRACT_ID> \
  --source operator \
  --network testnet \
  -- process_refund \
  --operator <OPERATOR_ADDRESS> \
  --refund_id "refund_1"
```

### Querying State

#### Get Refund Details
```bash
stellar contract invoke \
  --id <CONTRACT_ID> \
  --network testnet \
  -- get_refund \
  --refund_id "refund_1"
```

#### Get All Refunds for a Payment
```bash
stellar contract invoke \
  --id <CONTRACT_ID> \
  --network testnet \
  -- get_payment_refunds \
  --payment_id "payment_abc123"
```
