# Setup needed for live sign-in and shared data

## GitHub OAuth

1. Register a GitHub OAuth App in GitHub Settings → Developer settings → OAuth Apps. Set the homepage to `https://riftaway7-code.github.io/` and its single callback URL to `https://riftaway7-code.github.io/`.
2. Put the public Client ID in `config.js` as `githubClientId`. Keep the OAuth client secret out of GitHub Pages and configure it on the backend as the secret environment variable `GITHUB_CLIENT_SECRET` (the matching public variable is `GITHUB_CLIENT_ID`).
3. Browser sign-in redirects to GitHub and returns to the page. The page uses OAuth state and PKCE; the backend exchanges the authorization code and verifies the GitHub account. Device Flow is not used by this browser login.
4. GitHub authentication verifies the account but does not automatically make a participant an owner or collaborator. Assign room permissions on the backend by numeric GitHub user ID before treating those labels as authorization.

## Backend still required

GitHub Pages serves static files. To make messages, screenshots and files visible across accounts and CLI sessions, connect a backend with a persistent database and object storage, enable CORS for this origin, and expose secure authenticated APIs. The current browser-local message display is a layout prototype and is not shared with other users or tabs.

Use resumable multipart uploads and set a clear size and storage limit. A true unlimited upload/storage promise is not technically sustainable.
