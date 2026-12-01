# Security Policy

We appreciate responsible disclosure of security issues in **LocalShare**.

---

## Supported Versions

Security fixes are applied to the latest `1.0.x` release line.

| Version | Supported |
| :--- | :--- |
| `1.0.x` | Yes |
| `< 1.0.0` | No |

---

## Reporting a Vulnerability

**Do not open public GitHub issues for security vulnerabilities.**

Send a report to **[contact@localshare.app](mailto:contact@localshare.app)** with the subject line:

```text
[SECURITY] Vulnerability Report: <Short Summary>
```

Include:
- Description of the vulnerability (e.g., path/symlink traversal in `resolveSafePath`, authentication bypass, IPC privilege escalation) and impact.
- Reproduction steps or a minimal proof of concept.
- Host OS, Node.js version, and LocalShare version.
- Suggested fix or patch, if any.

### Response Timeline
- **Acknowledgement**: Within 48 hours of report receipt.
- **Triage & Fix**: Maintainers verify the issue, develop a patch, and prepare a release.
- **Disclosure**: Coordinated after a fixed release is published, with credit in release notes unless anonymity is requested.
