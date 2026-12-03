# Eventora client

## Local development

1. In `server`, run `npm install` and `npm start`.
2. In `client`, run `npm install` and `npm run dev`.

The Vite development server proxies `/api` requests to `http://localhost:5000`.

## Deploying to Render

The repository includes a root-level `render.yaml` Blueprint for both services.
In Render, choose **New + > Blueprint** and select this repository. During setup,
provide the private `MONGO_URI`, `EMAIL_USER`, and `EMAIL_PASS` values requested
for the API service. Render will connect the frontend to the API service host and
apply the SPA rewrite needed for React Router.

If deploying the frontend separately, create a Static Site with root directory
`client`, build command `npm install && npm run build`, and publish directory
`dist`. Set `VITE_API_URL` to the backend host (or full URL ending in `/api`)
before building. The client adds `https://` and `/api` when only a hostname is
provided.
