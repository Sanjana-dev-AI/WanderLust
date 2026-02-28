// const express = require("express");
// const app = express();
// const mongoose = require("mongoose");
// const path = require("path");
// const methodOverride = require("method-override");
// const ejsMate = require("ejs-mate");
// const session = require("express-session");
// const flash = require("connect-flash");
// const bcrypt = require("bcrypt");

// // Models
// const Listing = require("./models/listing");
// const User = require("./models/user");
// const Review = require("./models/review");

// // ================== DB CONNECTION ==================
// async function main() {
//   await mongoose.connect("mongodb://localhost:27017/wanderlust");
//   console.log("Connected to MongoDB");
// }
// main().catch((err) => console.log(err));

// // ================== APP CONFIG ==================
// app.engine("ejs", ejsMate);
// app.set("view engine", "ejs");
// app.set("views", path.join(__dirname, "views"));

// app.use(express.urlencoded({ extended: true }));
// app.use(express.json());
// app.use(methodOverride("_method"));
// app.use(express.static(path.join(__dirname, "public")));

// app.use(
//   session({
//     secret: "secretkey",
//     resave: false,
//     saveUninitialized: true,
//   })
// );

// app.use(flash());

// // Flash & User Middleware
// app.use(async (req, res, next) => {
//   res.locals.success = req.flash("success");
//   res.locals.error = req.flash("error");

//   if (req.session.user) {
//     const loggedInUser = await User.findById(req.session.user._id);
//     res.locals.user = loggedInUser;
//   } else {
//     res.locals.user = null;
//   }
//   next();
// });

// // ================== AUTH MIDDLEWARE ==================
// function isLoggedIn(req, res, next) {
//   if (req.session.user) {
//     return next();
//   } else {
//     req.flash("error", "You must be logged in first!");
//     res.redirect("/login");
//   }
// }

// // ================== ROUTES ==================

// // Welcome / Home
// app.get("/", (req, res) => {
//   res.render("welcome");
// });

// // Signup
// app.get("/signup", (req, res) => {
//   res.render("users/signup");
// });

// app.post("/signup", async (req, res) => {
//   const { username, email, password } = req.body;
//   const hashedPassword = await bcrypt.hash(password, 10);
//   const newUser = new User({ username, email, password: hashedPassword });
//   await newUser.save();
//   req.flash("success", "Account created! Please login.");
//   res.redirect("/login");
// });

// // Login
// app.get("/login", (req, res) => {
//   res.render("users/login");
// });

// app.post("/login", async (req, res) => {
//   const { email, password } = req.body;
//   const user = await User.findOne({ email });

//   if (!user) {
//     req.flash("error", "Invalid email or password");
//     return res.redirect("/login");
//   }

//   const validPassword = await bcrypt.compare(password, user.password);
//   if (!validPassword) {
//     req.flash("error", "Invalid email or password");
//     return res.redirect("/login");
//   }

//   req.session.user = user;

//   // Redirect to previous page if set
//   const redirectTo = req.query.redirect || "/listings";
//   res.redirect(redirectTo);
// });

// // Logout
// app.get("/logout", (req, res) => {
//   req.session.destroy();
//   res.redirect("/");
// });

// // ================== LISTINGS ==================

// // All listings page
// app.get("/listings", async (req, res) => {
//   const allListings = await Listing.find({});
//   res.render("listings/index", { allListings });
// });

// // New listing page (only for logged-in users)
// app.get("/listings/new", isLoggedIn, (req, res) => {
//   res.render("listings/new");
// });

// // Create listing
// app.post("/listings", isLoggedIn, async (req, res) => {
//   const { title, price, description, location, country, image } = req.body;
//   const newListing = new Listing({
//     title,
//     price,
//     description,
//     location,
//     country,
//     image,
//   });
//   await newListing.save();
//   res.redirect("/listings");
// });

// // Show listing
// app.get("/listings/:id", async (req, res) => {
//   const { id } = req.params;
//   const listing = await Listing.findById(id);
//   const reviews = await Review.find({ listing: id });
//   res.render("listings/show", { listing, reviews });
// });

// // Edit listing
// app.get("/listings/:id/edit", isLoggedIn, async (req, res) => {
//   const { id } = req.params;
//   const listing = await Listing.findById(id);
//   res.render("listings/edit", { listing });
// });

// // Update listing
// app.put("/listings/:id", isLoggedIn, async (req, res) => {
//   const { id } = req.params;
//   await Listing.findByIdAndUpdate(id, req.body.listing);
//   res.redirect("/listings");
// });

// // Delete listing
// app.delete("/listings/:id", isLoggedIn, async (req, res) => {
//   const { id } = req.params;
//   await Listing.findByIdAndDelete(id);
//   res.redirect("/listings");
// });

// // ================== START SERVER ==================
// const PORT = 8080;
// app.listen(PORT, () => {
//   console.log(`🚀 Server running at http://localhost:${PORT}`);
// });




// ============================
//        IMPORTS
// ============================
const express = require('express');
const app = express();
const mongoose = require('mongoose');
const path = require('path');
const methodOverride = require('method-override');
const ejsMate = require('ejs-mate');
const session = require('express-session');
const flash = require('connect-flash');
const bcrypt = require('bcrypt');

const Listing = require('./models/listing.js');
const Review = require('./models/review.js');
const User = require('./models/user.js');

// ============================
//      MIDDLEWARE & CONFIG
// ============================

// view engine
app.engine('ejs', ejsMate);
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// body parser
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// method override
app.use(methodOverride('_method'));

// static files
app.use(express.static(path.join(__dirname, 'public')));

// session & flash
app.use(session({
    secret: "secretkey",
    resave: false,
    saveUninitialized: true
}));
app.use(flash());

// flash & user middleware
app.use(async (req, res, next) => {
    // flash messages
    res.locals.success = req.flash("success");
    res.locals.error = req.flash("error");

    // logged in user
    if (req.session.userId) {
        const loggedInUser = await User.findById(req.session.userId);
        res.locals.user = loggedInUser;
    } else {
        res.locals.user = null;
    }
    next();
});

// isLoggedIn middleware
function isLoggedIn(req, res, next) {
    if (req.session.userId) {
        next();
    } else {
        req.flash('error', 'Please login first!');
        res.redirect('/login');
    }
}

// ============================
//       DATABASE CONNECTION
// ============================
async function main() {
    await mongoose.connect('mongodb://localhost:27017/wanderlust');
    console.log("Connected to MongoDB");
}
main().catch(err => console.log("Database connection error:", err));

// ============================
//           ROUTES
// ============================

// Welcome page
app.get("/", (req, res) => {
    res.render("welcome");
});

// ============================
//        AUTH ROUTES
// ============================

// Signup
app.get("/signup", (req, res) => {
    res.render("users/signup");
});

app.post("/signup", async (req, res) => {
    const { username, email, password } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = new User({ username, email, password: hashedPassword });
    await newUser.save();

    req.flash('success', 'Signup successful! Please login.');
    res.redirect("/login");
});

// Login
app.get("/login", (req, res) => {
    res.render("users/login");
});

app.post("/login", async (req, res) => {
    const { email, password } = req.body;
    const user = await User.findOne({ email });

    if (!user) {
        req.flash('error', 'Invalid email or password');
        return res.redirect('/login');
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
        req.flash('error', 'Invalid email or password');
        return res.redirect('/login');
    }

    req.session.userId = user._id;
    req.flash('success', 'Logged in successfully!');
    res.redirect('/listings');
});

// Logout
app.get("/logout", (req, res) => {
    req.session.destroy();
    res.redirect("/");
});

// ============================
//       LISTINGS ROUTES
// ============================

// Show all listings
app.get('/listings', async (req, res) => {
    const allListings = await Listing.find({});
    res.render('listings/index', { allListings });
});

// New listing form (protected)
app.get('/listings/new', isLoggedIn, (req, res) => {
    res.render("listings/new");
});

// Create new listing
app.post("/listings", isLoggedIn, async (req, res) => {
    const { title, price, description, location, country, image } = req.body;

    if (!title || !price || !description || !location || !country || !image) {
        req.flash('error', 'Please fill all fields');
        return res.redirect('/listings/new');
    }

    const newListing = new Listing({ title, price, description, location, country, image });
    await newListing.save();
    req.flash('success', 'Listing created successfully!');
    res.redirect("/listings");
});

// Show listing details
app.get('/listings/:id', async (req, res) => {
    const { id } = req.params;
    const listing = await Listing.findById(id);
    const reviews = await Review.find({ listing: id });
    res.render("listings/show", { listing, reviews });
});

// Edit listing form
app.get('/listings/:id/edit', isLoggedIn, async (req, res) => {
    const { id } = req.params;
    const listing = await Listing.findById(id);
    res.render("listings/edit", { listing });
});

// Update listing
app.put('/listings/:id', isLoggedIn, async (req, res) => {
    const { id } = req.params;
    await Listing.findByIdAndUpdate(id, { ...req.body.listing });
    req.flash('success', 'Listing updated successfully!');
    res.redirect('/listings');
});

// Delete listing
app.delete('/listings/:id', isLoggedIn, async (req, res) => {
    const { id } = req.params;
    await Listing.findByIdAndDelete(id);
    req.flash('success', 'Listing deleted successfully!');
    res.redirect('/listings');
});

// ============================
//        REVIEWS ROUTES
// ============================

// Create review
app.post("/listings/:id/reviews", isLoggedIn, async (req, res) => {
    const { id } = req.params;
    const { name, rating, review } = req.body;

    if (!name || !rating || !review) {
        req.flash('error', 'All fields required');
        return res.redirect(`/listings/${id}`);
    }

    const newReview = new Review({ listing: id, name, rating, review });
    await newReview.save();
    req.flash('success', 'Review added successfully!');
    res.redirect(`/listings/${id}`);
});

// Delete review
app.delete("/reviews/:reviewId", isLoggedIn, async (req, res) => {
    const { reviewId } = req.params;
    const review = await Review.findById(reviewId);
    if (!review) return res.redirect("/listings");

    const listingId = review.listing;
    await Review.findByIdAndDelete(reviewId);
    req.flash('success', 'Review deleted successfully!');
    res.redirect(`/listings/${listingId}`);
});

// ============================
//        START SERVER
// ============================
const PORT = 8080;
app.listen(PORT, () => {
    console.log(`🚀 Server running at http://localhost:${PORT}`);
});