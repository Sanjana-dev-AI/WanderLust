// ============================
//        IMPORTS
// ============================
const express = require("express");
const app = express();
const mongoose = require("mongoose");
const path = require("path");
const methodOverride = require("method-override");
const ejsMate = require("ejs-mate");
const session = require("express-session");
const flash = require("connect-flash");
const bcrypt = require("bcrypt");

const Listing = require("./models/listing");
const Review = require("./models/review");
const User = require("./models/user");

// ============================
//        VIEW ENGINE
// ============================
app.engine("ejs", ejsMate);
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// ============================
//        MIDDLEWARE
// ============================
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(methodOverride("_method"));
app.use(express.static(path.join(__dirname, "public")));

// ============================
//        SESSION + FLASH
// ============================
app.use(session({
  secret: "supersecretkey",
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true }
}));

app.use(flash());

// Global flash + user middleware
app.use(async (req, res, next) => {
  res.locals.success = req.flash("success");
  res.locals.error = req.flash("error");

  if (req.session.userId) {
    res.locals.user = await User.findById(req.session.userId);
  } else {
    res.locals.user = null;
  }

  next();
});

// ============================
//        AUTH MIDDLEWARE
// ============================
function isLoggedIn(req, res, next) {
  if (!req.session.userId) {
    req.flash("error", "You must be logged in!");
    return res.redirect("/login");
  }
  next();
}

async function isOwner(req, res, next) {
  const listing = await Listing.findById(req.params.id);
  if (!listing) {
    req.flash("error", "Listing not found!");
    return res.redirect("/listings");
  }

  if (!listing.owner.equals(req.session.userId)) {
    req.flash("error", "You are not authorized!");
    return res.redirect("/listings");
  }

  next();
}

// ============================
//        DATABASE
// ============================
mongoose.connect("mongodb://127.0.0.1:27017/wanderlust")
  .then(() => console.log("MongoDB Connected"))
  .catch(err => console.log(err));

// ============================
//        ROUTES
// ============================

// Home
app.get("/", (req, res) => res.render("welcome"));


// ============================
//        AUTH ROUTES
// ============================

// Signup
app.get("/signup", (req, res) => res.render("users/signup"));

app.post("/signup", async (req, res) => {
  try {
    let { username, email, password } = req.body;

    email = email.trim().toLowerCase();

    // ✅ Check proper email format
    const emailRegex = /^[^\s@]+@gmail\.com$/;

    if (!emailRegex.test(email)) {
      req.flash("error", "Gmail does not exist or invalid Gmail format!");
      return res.redirect("/signup");
    }

    // ✅ Check duplicate email
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      req.flash("error", "Email already registered!");
      return res.redirect("/signup");
    }

    // ✅ Hash password
    const hashed = await bcrypt.hash(password, 10);

    const newUser = new User({
      username,
      email,
      password: hashed
    });

    await newUser.save();

    req.flash("success", "Signup successful! Please login.");
    res.redirect("/login");

  } catch (err) {
    console.log(err);
    req.flash("error", "Something went wrong!");
    res.redirect("/signup");
  }
});




// ============================
//           LOGIN
// ============================
app.get("/login", (req, res) => {
  res.render("users/login");
});

app.post("/login", async (req, res) => {
  try {
    let { email, password } = req.body;

    // Clean email
    email = email.trim().toLowerCase();

    // Check if email exists in DB
    const user = await User.findOne({ email: email });

    if (!user) {
      req.flash("error", "This Gmail is not registered. Please sign up first!");
      return res.redirect("/login");
    }

    // Check password
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      req.flash("error", "Password wrong, try again!");
      return res.redirect("/login");
    }

    // Login success
    req.session.userId = user._id;
    req.flash("success", "Logged in successfully!");
    return res.redirect("/listings");

  } catch (err) {
    console.log(err);
    req.flash("error", "Something went wrong!");
    return res.redirect("/login");
  }
});
//logout

app.get("/logout", (req, res) => {
  req.session.userId = null;   // Just remove user
  req.flash("success", "Logged out successfully!");
  res.redirect("/login");      // Redirect to login
});
app.post("/signup", async (req, res) => {
  let { email, password } = req.body;

  email = email.trim().toLowerCase();

  const existingUser = await User.findOne({ email });

  if (existingUser) {
    req.flash("error", "This Gmail is already registered!");
    return res.redirect("/signup");
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const newUser = new User({
    email,
    password: hashedPassword
  });

  await newUser.save();

  req.flash("success", "Account created successfully!");
  res.redirect("/login");
});




// ============================
//      LISTING ROUTES
// ============================

// Show all
app.get("/listings", async (req, res) => {
  const allListings = await Listing.find({}).populate("owner", "username");
  res.render("listings/index", { allListings });
});

// New form
app.get("/listings/new", isLoggedIn, (req, res) => {
  res.render("listings/new");
});

// Create
app.post("/listings", isLoggedIn, async (req, res) => {
  const { title, price, description, location, country, image } = req.body;

  if (!title || !price || !description || !location || !country || !image) {
    req.flash("error", "All fields required!");
    return res.redirect("/listings/new");
  }

  const listing = new Listing({
    title, price, description, location, country, image,
    owner: req.session.userId
  });

  await listing.save();

  req.flash("success", "Listing created successfully!");
  res.redirect("/listings");
});

// Show
app.get("/listings/:id", async (req, res) => {
    const listing = await Listing.findById(req.params.id)
        .populate("owner", "username");

    const reviews = await Review.find({ listing: req.params.id })
        .populate("author", "username");   // 🔥 IMPORTANT

    res.render("listings/show", { listing, reviews });
});

// Edit
app.get("/listings/:id/edit", isLoggedIn, isOwner, async (req, res) => {
  const listing = await Listing.findById(req.params.id);
  res.render("listings/edit", { listing });
});

// Update
app.put("/listings/:id", isLoggedIn, isOwner, async (req, res) => {
  await Listing.findByIdAndUpdate(req.params.id, req.body.listing);
  req.flash("success", "Listing updated successfully!");
  res.redirect("/listings");
});

// Delete
app.delete("/listings/:id", isLoggedIn, isOwner, async (req, res) => {
  await Listing.findByIdAndDelete(req.params.id);
  req.flash("success", "Listing deleted successfully!");
  res.redirect("/listings");
});


// ============================
//        REVIEW ROUTES
// ============================

// Create review
app.post("/listings/:id/reviews", isLoggedIn, async (req, res) => {
    const { rating, review } = req.body;

    if (!rating || !review) {
        req.flash("error", "All fields required!");
        return res.redirect(`/listings/${req.params.id}`);
    }

    const newReview = new Review({
        listing: req.params.id,
        rating,
        review,
        author: req.session.userId   // 🔥 logged in user
    });

    await newReview.save();

    req.flash("success", "Review added successfully!");
    res.redirect(`/listings/${req.params.id}`);
});


// Delete review (Only Review Author)
app.delete("/reviews/:reviewId", isLoggedIn, async (req, res) => {
  const review = await Review.findById(req.params.reviewId);

  if (!review) {
    req.flash("error", "Review not found!");
    return res.redirect("/listings");
  }

  // ✅ Check if logged-in user is the review author
  if (!review.author.equals(req.session.userId)) {
    req.flash("error", "You can delete only your own review!");
    return res.redirect(`/listings/${review.listing}`);
  }

  // Remove review reference from listing also (important)
  await Listing.findByIdAndUpdate(review.listing, {
    $pull: { reviews: review._id }
  });

  await Review.findByIdAndDelete(req.params.reviewId);

  req.flash("success", "Review deleted successfully!");
  res.redirect(`/listings/${review.listing}`);
});

// ============================
//        SERVER
// ============================
app.listen(8080, () => {
  console.log("🚀 Server running at http://localhost:8080");
});