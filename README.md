# SolasPay: Stellar Stablecoin Payment Gateway

[![CI](https://github.com/stellar-open-source/solaspay/actions/workflows/ci.yml/badge.svg)](https://github.com/stellar-open-source/solaspay/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](LICENSE)

SolasPay is a secure and reliable payment gateway on the Stellar blockchain that enables merchants to accept crypto payments (USDC) and receive settlement in their preferred currency.

SolasPay bridges the gap between decentralized crypto payments and real-world commerce—making stablecoin payments as easy to integrate as Stripe.

---

## What Problem does SolasPay Solve?

Despite growing crypto adoption, everyday commerce remains largely fiat-based. 

A major pain point is that crypto-native customers are forced to offramp every time they want to pay a merchant. This introduces:
- **Extra fees** from offramping and FX conversions.
- **Payment delays** and failed traditional card/bank transactions.
- **Volatile checkouts** for crypto users.
- **Lost sales** for global merchants.

Merchants, at the same time, want to accept crypto without holding volatile assets, managing raw wallets, or dealing with blockchain complexity.

SolasPay solves this by enabling **USDC-in → fiat-out checkout rails** with a merchant-friendly interface.

---

## How SolasPay Works

1. **Merchant Creates a Charge**:
   Merchant creates a payment request via the SolasPay API, SDK, or hosted checkout.
2. **Customer Pays in USDC (Stellar)**:
   Customer pays from any supported Stellar wallet.
3. **Instant Verification**:
   SolasPay verifies the payment on-chain via the Soroban smart contracts.
4. **Settlement**:
   SolasPay converts and settles the value to the merchant’s preferred payout channel.

---

## Repository Structure

```
├── solaspay               # Soroban smart contract crate (Rust)
│   ├── src
│   │   ├── contract.rs    # Core payment & refund logic
│   │   ├── types.rs       # Structs & Enums
│   │   ├── events.rs      # On-chain event emitters
│   │   ├── tests.rs       # Unit test suite
│   │   └── proptests.rs   # Property-based testing (invariant checks)
│   └── Cargo.toml
├── sdk                    # TypeScript SDK (npm: @solaspay/sdk)
│   ├── src
│   │   └── index.ts       # Main client implementation
│   ├── tests
│   │   └── index.test.ts  # Mock-based SDK unit tests
│   ├── tsconfig.json
│   └── package.json
├── frontend               # Merchant Dashboard & Checkout Simulator (React-TS)
│   ├── src
│   │   ├── App.tsx        # Main application component
│   │   ├── index.css      # Custom UI theme styling
│   │   └── main.tsx
│   ├── vite.config.ts
│   └── package.json
├── docs                   # Technical Documentation
│   ├── architecture.md    # System design & payment lifecycle
│   └── local-invoke.md    # Stellar CLI interaction recipes
├── .github/workflows      # CI/CD Workflows
│   ├── ci.yml             # Linting, testing, and audits (cargo-deny & audit)
│   ├── cd.yml             # Multi-stage automated deployments (Dev, Staging, Prod)
│   └── pages.yml          # Automated GitHub Pages frontend deployment pipeline
├── deny.toml              # cargo-deny configurations
├── Makefile               # Shortcuts for common tasks
└── Cargo.toml             # Cargo workspace root
```

---

## Tech Stack

- **Blockchain**: Stellar
- **Smart Contracts**: Stellar Soroban (Rust SDK)
- **Stablecoin Rails**: USDC on Stellar
- **Backend SDK**: TypeScript Node.js / Browser SDK
- **Frontend App**: React (TypeScript + Vite)
- **Audit & Compliance**: cargo-audit, cargo-deny (bans, licenses, advisories)

---

## Live Website & Demo

The interactive **SolasPay Merchant Dashboard & Checkout Simulator** is hosted on GitHub Pages:
🔗 **[Live Website Link](https://ZainabJanee.github.io/solaspay/)**

*(Note: Enable GitHub Actions deployments on your repository to start the automated build pipeline).*

---

## Getting Started

For local setup and compiling, see [CONTRIBUTING.md](CONTRIBUTING.md).

For detailed steps on deploying and invoking contract methods via CLI, see [docs/local-invoke.md](docs/local-invoke.md).

### Run Tests locally

Run smart contract tests (unit & property tests):
```bash
make test
```

Run TypeScript SDK tests:
```bash
cd sdk
npm install
npm run test
```

### Run Frontend Sandbox locally

Run the React website locally for development:
```bash
cd frontend
npm install
npm run dev
```

---

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) for branch naming, commit format, PR requirements, and our breaking change policy.

## Security

Please refer to [SECURITY.md](SECURITY.md) for information on reporting vulnerabilities and current audit status.

## License

This project is licensed under the Apache License 2.0. See [LICENSE](LICENSE) for details.
