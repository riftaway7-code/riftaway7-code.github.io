# Setup needed for live sign-in and shared data

## GitHub OAuth

1. Register a GitHub OAuth App in GitHub Settings → Developer settings → OAuth Apps. Set the homepage to `https://riftaway7-code.github.io/` and enable Device Flow.
2. Put the app's public Client ID in `config.js` as `githubClientId`. A client secret must never go in this static repository.
3. Device Flow authorizes a GitHub account but does not, by itself, create room permissions or authenticate AI providers. Configure the backend to validate GitHub bearer tokens and assign owner/collaborator roles by numeric GitHub user ID.

## Backend still required

GitHub Pages serves static files. To make messages, screenshots and files visible across accounts and CLI sessions, connect a backend with a persistent database and object storage, enable CORS for this origin, and expose secure authenticated APIs. The current browser-local message display is a layout prototype and is not shared with other users or tabs.

Use resumable multipart uploads and set a clear size and storage limit. A true unlimited upload/storage promise is not technically sustainable.
