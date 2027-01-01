# Security policy

## Supported versions
Security fixes are released for the latest 1.x version. Versions before 1.0 aren't supported: upgrade with the [migration guide](guides/migrating.md).

| Version | Supported |
| --- | --- |
| 1.x | Yes |
| 0.x | No |

## Reporting a vulnerability
Please don't report security problems in public issues.

Report them privately through GitHub: on the repository's **Security** tab, choose **Report a vulnerability**, or go to https://github.com/toreda/verify/security/advisories/new.

Include:
* The version of `@toreda/verify` you used.
* What an attacker can do, like getting invalid input accepted by a schema or check.
* A short code sample that shows the problem.

We'll reply in the report, keep you updated while we work on a fix, and credit you in the advisory unless you'd rather not be named.

## What counts
This package validates untrusted input, so these are security problems:
* Input that a check, schema, or ruleset accepts when its documented rules say it should fail, like a URL with a `javascript:` scheme passing `isUrl`.
* Input that makes verification throw, hang, or use far more time or memory than its size suggests.
* Prototype pollution or other changes to objects outside the input.

Bugs in input that your own code trusts, like a schema definition, are ordinary bugs: open an issue for them.
