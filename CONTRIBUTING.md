# Contributing to SolasPay

Thank you for your interest in contributing to SolasPay! We welcome all contributions, including bug reports, feature suggestions, documentation updates, and pull requests.

---

## Local Development Setup

1. **Clone the Repository**:
   ```bash
   git clone https://github.com/stellar-open-source/solaspay.git
   cd solaspay
   ```

2. **Setup the Rust Toolchain**:
   Install the Rust toolchain and add the WebAssembly compilation target:
   ```bash
   rustup target add wasm32-unknown-unknown
   ```

3. **Setup Node.js & npm**:
   Required for working with the TypeScript SDK:
   ```bash
   node --version # Ensure version is >= 20
   npm --version
   ```

---

## Build and Test Commands

We use a root `Makefile` to simplify local development commands:

### Smart Contracts (Rust)

- **Format Code**:
   ```bash
   make fmt
   ```
- **Lint and Run Cargo Clippy**:
   ```bash
   make lint
   ```
- **Run Standard Unit Tests**:
   ```bash
   make test
   ```
- **Run Bounded Property Tests**:
   ```bash
   PROPTEST_CASES=64 cargo test -p solaspay proptests:: --all-features -- --test-threads=1
   ```
- **Security & Dependency Auditing**:
   ```bash
   # Deny warning on vulnerable dependencies
   cargo audit --deny warnings
   # Check licenses, dependency duplicates and advisories
   cargo deny check bans licenses advisories
   ```

### SDK (TypeScript)

- **Install Dependencies**:
   ```bash
   cd sdk && npm install
   ```
- **Build TypeScript Code**:
   ```bash
   npm run build
   ```
- **Run Jest Unit Tests**:
   ```bash
   npm run test
   ```

---

## Development Workflow

### Branch Naming Conventions
- `feature/description` (for new features)
- `bugfix/description` (for bug fixes)
- `docs/description` (for documentation)
- `ci/description` (for pipeline adjustments)

### Commit Message Format
We follow conventional commit format:
`type(scope): subject`

Examples:
- `feat(contract): implement refund threshold validations`
- `fix(sdk): parse bigints correctly during serialization`
- `docs(api): update refund webhook examples`

### Pull Request Requirements
- All checks (lint, format, test, audit, and deny) must pass successfully.
- PRs must have at least one code review and approval.
- Code changes must be covered by unit tests (or property tests for contract invariants).

---

## Breaking Change Policy

To ensure the stability of integrations built on SolasPay, we follow a strict deprecation policy:
1. **Versioning Strategy**: We adhere strictly to Semantic Versioning (SemVer). Public API changes require a major version bump.
2. **Deprecation Phase**: Breaking changes to functions must first be marked as `@deprecated` in the SDK and supported for at least one minor version cycle before removal.
3. **Communication**: All breaking updates must be announced in Github Releases and developer channels with clear upgrade instructions.
