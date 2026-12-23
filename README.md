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
- Cloudinary-backed image uploads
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
- **Image uploads:** Multer and Cloudinary
- **Frontend:** HTML, CSS, and JavaScript

## Prerequisites

- Node.js 22 or newer
- npm
- A MongoDB Atlas database or other MongoDB connection
- A Cloudinary account for image uploads

## Environment Variables

Create a `.env` file in the project root:

```env
ATLASDB_URL=your_mongodb_connection_string
SESSION_SECRET=your_session_secret
CLOUD_NAME=your_cloudinary_cloud_name
CLOUD_API_KEY=your_cloudinary_api_key
CLOUD_API_SECRET=your_cloudinary_api_secret
```

`SESSION_SECRET` is optional in development because the app has a fallback
secret. `ATLASDB_URL` and the Cloudinary variables are required for database
access and image uploads.

## Installation

```bash
npm install
```

## Running the Application

```bash
node app.js
```

The app listens on `http://localhost:8080`.

## Main Routes

| Route | Description |
| --- | --- |
| `/` | Welcome page |
| `/signup` | Create a user account |
| `/login` | Log in |
| `/logout` | End the current session |
| `/listings` | Browse all listings |
| `/listings/search?q=...` | Search listings |
| `/listings/new` | Create a listing (login required) |
| `/listings/:id` | View a listing |
| `/listings/:id/edit` | Edit a listing (owner only) |
| `/listings/:id/reviews` | Add a review (login required) |

## Project Structure

```text
.
├── app.js                 # Express application and routes
├── CloudeConFig.js        # Cloudinary configuration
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
- Listing creation and editing require a valid Cloudinary configuration.
- MongoDB connection errors are logged by the application, but the server may
  continue to listen for requests.
