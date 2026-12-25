# Security policy

AapniDukan is an educational local demonstration, not a production e-commerce or payment system. Use fictional test records; never enter real payment credentials. Non-development backend startup is deliberately disabled until verified OTP delivery, real payment integration and a deployment review are implemented. Do not expose the development server or database to the public internet.

Security protections include short-lived signed sessions, HTTP-only cookies, origin validation for cookie-authenticated writes, rate-limited verification codes, one-time reset grants, and demo session rotation/revocation. OTP and session state is in memory and is not suitable for distributed production use. No security audit guarantees the absence of vulnerabilities.

If you identify a security issue, use GitHub's private vulnerability reporting feature when available; do not publish sensitive details, credentials or real customer data in public issues.

Run local regression tests with Node.js 24:
    node --experimental-transform-types --test backend/tests/security.test.mjs

Use npm audit to review dependencies before deployment.
