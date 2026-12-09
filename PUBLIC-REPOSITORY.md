# Public repository configuration

This repository intentionally excludes deployed Firebase configuration and payment keys. The company repository keeps its existing configuration.

For web notifications, fill the NEXT_PUBLIC_FIREBASE_* variables documented in web/.env.example in your deployment environment and rebuild. Public Firebase client values are delivered to browsers at runtime; environment variables keep them out of the Git repository.

For Android builds, supply the matching android/app/google-services.json locally or through CI. It is ignored by Git here.

Do not push the private company branch directly into this repository. Port code changes separately and check for embedded configuration before pushing.
