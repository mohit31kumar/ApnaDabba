# Security remediation

The original public branches contain tracked server/.env and dependency trees. Removing the current branch copies does NOT remove Git history or copies elsewhere.

- Treat previously committed database passwords and JWT signing secrets as potentially exposed; rotate/revoke active credentials at their providers and update deployment configuration through secure channels.
- Review any other credentials in historical environment files, scripts, logs and configs; rotate active ones. Do not paste credentials into issues, logs or commits.
- Review database access logs and administrator accounts for unexpected activity; invalidate affected sessions after signing-key rotation.
- Check GitHub secret scanning and all branches/history; restrict repository visibility if appropriate, but do not assume that makes past exposure disappear.
- History rewrite, original branch changes and deployment credential changes require a separate approved plan. Coordinate any rewrite with collaborators.
- Never commit actual environment files; use examples with placeholders.

Status: removal from refactor only. No credential rotation, history rewrite or provider changes performed. Production use is not recommended until remediation and verification are complete.
