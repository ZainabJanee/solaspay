# Security Policy

SolasPay takes the security of our smart contracts, SDK, and payment pipelines extremely seriously. This document outlines how to report vulnerabilities and our current security auditing status.

---

## Reporting a Vulnerability

If you discover a potential security vulnerability in SolasPay, please **do not** open a public GitHub issue. Instead, report it privately to our security team:

- **Email**: security@solaspay.org
- **PGP Public Key**: (available upon request)

Please include as much detail as possible in your report, including:
- A clear description of the vulnerability.
- Step-by-step instructions or a proof-of-concept (PoC) to reproduce the issue.
- The potential impact and exploit vectors.

We will acknowledge receipt of your report within 48 hours and work to deploy a patch. We ask that you coordinate disclosure responsibly and refrain from publishing details until a fix is released.

---

## Security Audit Status

- **Audit Status**: SolasPay contracts are currently undergoing audits by external blockchain security firms. Audit reports will be published in this directory once finalized.
- **Local Checks**: We enforce security locally and in CI/CD using automated auditing tools:
  - `cargo audit` for known crate vulnerabilities.
  - `cargo deny` for license compliance and dependency duplicate verification.
