# Project architecture

- App authentication uses the generated Lovable Cloud client for email/password accounts and session lifecycle, not the legacy Express auth endpoints, so sign-in works in preview and publication.