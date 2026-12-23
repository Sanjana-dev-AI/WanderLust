# Hotel Listing Project

A full-stack hotel and property listing application built with Node.js, Express,
MongoDB, and EJS. Users can create accounts, browse listings, publish property
details with images, leave reviews, and interact with listings through likes and
shares.

## Screenshots

### Welcome Page

![Wanderlust welcome page](README-images/welcome-page.png)

### Login Page

![Wanderlust login page](README-images/login-page.png)

## Features

- User signup, login, logout, and bcrypt password hashing
- Session-based authentication with flash messages
- Create, view, edit, and delete property listings
- Owner-only listing editing and deletion
- Upload listing images directly from your device
- Search listings by title, location, or country
- Add and delete reviews
- Like and share counters
- Responsive EJS views and custom CSS

## Tech Stack

- **Runtime:** Node.js
- **Server:** Express
- **Database:** MongoDB with Mongoose
- **Templates:** EJS and EJS-Mate
- **Authentication:** bcrypt and express-session
- **Image uploads:** Multer with local storage in `public/uploads`
- **Frontend:** HTML, CSS, and JavaScript

## Prerequisites

- Node.js 22 or newer
- npm
- A MongoDB Atlas database or other MongoDB connection

## Environment Variables

Create a `.env` file in the project root:

```env
ATLASDB_URL=your_mongodb_connection_string
SESSION_SECRET=your_session_secret
```

`SESSION_SECRET` is optional in development because the app has a fallback
secret. `ATLASDB_URL` is required for database access. Image uploads are stored
locally in `public/uploads`; Cloudinary credentials are not required.

## Installation

```bash
npm install
```

## Running the Application

```bash
node app.js
```

The app listens on `http://localhost:8080`.

## CI and Render Deployment

The GitHub Actions workflow at `.github/workflows/ci.yml` runs on pushes and
pull requests. It installs dependencies, checks JavaScript syntax, and compiles
the EJS templates. A push to `main` triggers a Render deployment only after
these checks pass.

To enable deployment, copy the service's deploy hook URL from Render and add it
to the repository's **Settings > Secrets and variables > Actions** as the
`RENDER_DEPLOY_HOOK_URL` secret. Do not commit or share the hook URL. If the
secret is missing, CI warns and skips deployment.

If Render returns HTTP 400, verify the secret is the deploy hook for the correct
service and does not include invalid `ref` or `imgURL` query parameters.

## Main Routes

| Route | Description |
| --- | --- |
| `/` | Welcome page |
| `/signup` | Create a user account |
| `/login` | Log in |
| `/logout` | End the current session |
| `/listings` | Browse all listings |
| `/listings/search?q=...` | Search listings |
| `/listings/new` | Create a listing (login required; up to 10 per account) |
| `/listings/:id` | View a listing |
| `/listings/:id/edit` | Edit a listing (owner only) |
| `/listings/:id/reviews` | Add a review (login required) |

## Project Structure

```text
.
├── app.js                 # Express application and routes
├── init/                  # Database seed utilities
├── middleware/            # Middleware examples and error helper
├── models/                # Mongoose models
├── public/                # Static CSS, JavaScript, and images
├── views/                 # EJS templates and layouts
├── package.json
└── README.md
```

## Notes

- The server currently uses port `8080` directly.
- Listing images are stored on the server in `public/uploads` and accept PNG/JPEG
  files up to 5 MB.
- Local image files may not persist across restarts on hosts with ephemeral
  filesystems; use persistent storage if deploying there.
- MongoDB connection errors are logged by the application, but the server may
  continue to listen for requests.
