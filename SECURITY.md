# Security Policy

## Supported Versions

Breeze Design is under active development. Security updates are applied only to the latest released version.

| Version | Supported          |
|---------|--------------------|
| 0.0.x   | :white_check_mark: |
| < 0.0   | :x:                |

## Reporting a Vulnerability

If you discover a security vulnerability in Breeze Design, please report it responsibly.

**Do NOT open a public GitHub issue for security vulnerabilities.**

Instead, please email: **breeze@ifdian.net** (or send a private security advisory via GitHub's "Security" tab → "Report a vulnerability").

Please include the following in your report:

- A description of the vulnerability and its potential impact
- Steps to reproduce the issue (proof of concept, if possible)
- The affected version(s)
- Any suggested mitigations or fixes

### Response Timeline

- **Acknowledgement**: within 48 hours
- **Initial assessment**: within 7 days
- **Fix or mitigation**: depends on severity, typically within 30 days for high-severity issues

We will credit reporters in the release notes once the fix is published (unless you prefer to remain anonymous).

## Scope

This policy applies to the `@breeze-design/react` npm package and the source code in this repository.

The following are **out of scope**:

- Vulnerabilities in third-party dependencies (report to the respective upstream project)
- Issues that require social engineering or physical access to a user's device
- Self-XSS or issues that can only be triggered by the user themselves
