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
    res.locals.success = req.flash("success");
    res.locals.error = req.flash("error");

    if (req.session.userId) {
        const loggedInUser = await User.findById(req.session.userId);
        res.locals.user = loggedInUser;
    } else {
        res.locals.user = null;
    }
    next();
});

// ============================
//      AUTH MIDDLEWARE
// ============================

function isLoggedIn(req, res, next) {
    if (req.session.userId) return next();
    req.flash('error', 'You must be logged in first!');
    res.redirect('/login');
}

// Only owner of listing can modify/delete
async function isOwner(req, res, next) {
    const { id } = req.params;
    const listing = await Listing.findById(id);
    if (!listing) {
        req.flash('error', 'Listing not found!');
        return res.redirect('/listings');
    }
    if (listing.owner && listing.owner.equals(req.session.userId)) {
        return next();
    }
    req.flash('error', 'You do not have permission to do that!');
    return res.redirect('/listings');
}

// ============================
//      DATABASE CONNECTION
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
app.get("/", (req, res) => res.render("welcome"));

// ============================
//        AUTH ROUTES
// ============================

// Signup
app.get("/signup", (req, res) => res.render("users/signup"));
app.post("/signup", async (req, res) => {
    const { username, email, password } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = new User({ username, email, password: hashedPassword });
    await newUser.save();
    req.flash('success', 'Signup successful! Please login.');
    res.redirect("/listings");
});

// Login
app.get("/login", (req, res) => res.render("users/login"));
app.post("/login", async (req, res) => {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user || !(await bcrypt.compare(password, user.password))) {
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
// Show all listings
app.get('/listings', async (req, res) => {
    // owner field ko populate karo taaki username aa jaye
    const allListings = await Listing.find({}).populate('owner', 'username');
    res.render('listings/index', { allListings });
});
// New listing form
app.get('/listings/new', isLoggedIn, (req, res) => res.render("listings/new"));

// Create new listing
app.post("/listings", isLoggedIn, async (req, res) => {
    const { title, price, description, location, country, image } = req.body;
    if (!title || !price || !description || !location || !country || !image) {
        req.flash('error', 'Please fill all fields');
        return res.redirect('/listings/new');
    }
    const newListing = new Listing({
        title, price, description, location, country, image,
        owner: req.session.userId // 👈 owner set
    });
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

// Edit listing
app.get('/listings/:id/edit', isLoggedIn, isOwner, async (req, res) => {
    const { id } = req.params;
    const listing = await Listing.findById(id);
    res.render('listings/edit', { listing });
});

// Update listing
app.put('/listings/:id', isLoggedIn, isOwner, async (req, res) => {
    const { id } = req.params;
    await Listing.findByIdAndUpdate(id, { ...req.body.listing });
    req.flash('success', 'Listing updated successfully!');
    res.redirect('/listings');
});

// Delete listing
app.delete('/listings/:id', isLoggedIn, isOwner, async (req, res) => {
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