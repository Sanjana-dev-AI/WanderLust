const express = require("express");
const app = express();
const mongoose = require("mongoose");
const path = require("path");
const methodOverride = require("method-override");
const ejsMate = require("ejs-mate");
const session = require("express-session");
const flash = require("connect-flash");
const bcrypt = require("bcrypt");

// Models
const Listing = require("./models/listing");
const User = require("./models/user");
const Review = require("./models/review");

// ================== DB CONNECTION ==================
async function main() {
  await mongoose.connect("mongodb://localhost:27017/wanderlust");
  console.log("Connected to MongoDB");
}
main().catch((err) => console.log(err));

// ================== APP CONFIG ==================
app.engine("ejs", ejsMate);
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(methodOverride("_method"));
app.use(express.static(path.join(__dirname, "public")));

app.use(
  session({
    secret: "secretkey",
    resave: false,
    saveUninitialized: true,
  })
);

app.use(flash());

// Flash & User Middleware
app.use(async (req, res, next) => {
  res.locals.success = req.flash("success");
  res.locals.error = req.flash("error");

  if (req.session.user) {
    const loggedInUser = await User.findById(req.session.user._id);
    res.locals.user = loggedInUser;
  } else {
    res.locals.user = null;
  }
  next();
});

// ================== AUTH MIDDLEWARE ==================
function isLoggedIn(req, res, next) {
  if (req.session.user) {
    return next();
  } else {
    req.flash("error", "You must be logged in first!");
    res.redirect("/login");
  }
}

// ================== ROUTES ==================

// Welcome / Home
app.get("/", (req, res) => {
  res.render("welcome");
});

// Signup
app.get("/signup", (req, res) => {
  res.render("users/signup");
});

app.post("/signup", async (req, res) => {
  const { username, email, password } = req.body;
  const hashedPassword = await bcrypt.hash(password, 10);
  const newUser = new User({ username, email, password: hashedPassword });
  await newUser.save();
  req.flash("success", "Account created! Please login.");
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
    req.flash("error", "Invalid email or password");
    return res.redirect("/login");
  }

  const validPassword = await bcrypt.compare(password, user.password);
  if (!validPassword) {
    req.flash("error", "Invalid email or password");
    return res.redirect("/login");
  }

  req.session.user = user;

  // Redirect to previous page if set
  const redirectTo = req.query.redirect || "/listings";
  res.redirect(redirectTo);
});

// Logout
app.get("/logout", (req, res) => {
  req.session.destroy();
  res.redirect("/");
});

// ================== LISTINGS ==================

// All listings page
app.get("/listings", async (req, res) => {
  const allListings = await Listing.find({});
  res.render("listings/index", { allListings });
});

// New listing page (only for logged-in users)
app.get("/listings/new", isLoggedIn, (req, res) => {
  res.render("listings/new");
});

// Create listing
app.post("/listings", isLoggedIn, async (req, res) => {
  const { title, price, description, location, country, image } = req.body;
  const newListing = new Listing({
    title,
    price,
    description,
    location,
    country,
    image,
  });
  await newListing.save();
  res.redirect("/listings");
});

// Show listing
app.get("/listings/:id", async (req, res) => {
  const { id } = req.params;
  const listing = await Listing.findById(id);
  const reviews = await Review.find({ listing: id });
  res.render("listings/show", { listing, reviews });
});

// Edit listing
app.get("/listings/:id/edit", isLoggedIn, async (req, res) => {
  const { id } = req.params;
  const listing = await Listing.findById(id);
  res.render("listings/edit", { listing });
});

// Update listing
app.put("/listings/:id", isLoggedIn, async (req, res) => {
  const { id } = req.params;
  await Listing.findByIdAndUpdate(id, req.body.listing);
  res.redirect("/listings");
});

// Delete listing
app.delete("/listings/:id", isLoggedIn, async (req, res) => {
  const { id } = req.params;
  await Listing.findByIdAndDelete(id);
  res.redirect("/listings");
});

// ================== START SERVER ==================
const PORT = 8080;
app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});