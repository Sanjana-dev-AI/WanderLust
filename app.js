// ============================
//      ENV CONFIG
// ============================
require("dotenv").config();
const dburl = process.env.ATLASDB_URL;
const PORT = process.env.PORT || 8080;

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
const multer = require("multer");

const Listing = require("./models/listing");
const Review = require("./models/review");
const User = require("./models/user");

const { storage } = require("./CloudeConFig.js");
const upload = multer({ storage });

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
//        SESSION
// ============================
const sessionOptions = {
  secret: process.env.SESSION_SECRET || "mysupersecretcode",
  resave: false,
  saveUninitialized: true,
};
app.use(session(sessionOptions));
app.use(flash());

// ============================
//     GLOBAL VARIABLES
// ============================
app.use(async (req, res, next) => {
  res.locals.success = req.flash("success");
  res.locals.error = req.flash("error");
  res.locals.user = req.session.userId
    ? await User.findById(req.session.userId)
    : null;
  next();
});

// ============================
//      AUTH MIDDLEWARE
// ============================
function isLoggedIn(req, res, next) {
  if (!req.session.userId) {
    req.flash("error", "You must login first!");
    return res.redirect("/login");
  }
  next();
}


async function isOwner(req, res, next) {
  const listing = await Listing.findById(req.params.id);
  if (!listing || !listing.owner.equals(req.session.userId)) {
    req.flash("error", "Not authorized!");
    return res.redirect("/listings");
  }
  next();
}

// ============================
//        DATABASE CONNECTION
// ============================
if (dburl) {
  mongoose.connect(dburl)
    .then(() => console.log("✅ MongoDB Atlas Connected"))
    .catch(err => console.log("❌ MongoDB Connection Error:", err));
} else {
  console.log("⚠️ ATLASDB_URL is not set. Database routes are unavailable.");
}

// ============================
//        HOME ROUTE
// ============================
app.get("/", (req, res) => {
  res.render("welcome");
});

// ============================
//        AUTH ROUTES
// ============================

// Signup
app.get("/signup", (req, res) => res.render("users/signup"));

app.post("/signup", async (req, res) => {
  try {
    let { username, email, password } = req.body;
    email = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@gmail\.com$/;
    if (!emailRegex.test(email)) {
      req.flash("error", "Invalid Gmail format!");
      return res.redirect("/signup");
    }
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      req.flash("error", "Email already registered!");
      return res.redirect("/signup");
    }
    const hashed = await bcrypt.hash(password, 10);
    const newUser = new User({ username, email, password: hashed });
    await newUser.save();
    req.flash("success", "Signup successful! Please login.");
    res.redirect("/login");
  } catch (err) {
    console.log(err);
    req.flash("error", "Something went wrong!");
    res.redirect("/signup");
  }
});

// Login
app.get("/login", (req, res) => res.render("users/login"));

app.post("/login", async (req, res) => {
  try {
    let { email, password } = req.body;
    email = email.trim().toLowerCase();
    const user = await User.findOne({ email });
    if (!user) {
      req.flash("error", "Email not registered!");
      return res.redirect("/login");
    }
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      req.flash("error", "Wrong password!");
      return res.redirect("/login");
    }
    req.session.userId = user._id;
    req.flash("success", "Logged in successfully!");
    res.redirect("/listings");
  } catch (err) {
    console.log(err);
    req.flash("error", "Something went wrong!");
    res.redirect("/login");
  }
});

// Logout
app.get("/logout", (req, res) => {
  req.session.destroy(() => res.redirect("/login"));
});

// ============================
//      LISTINGS ROUTES
// ============================

// Show all listings
app.get("/listings", async (req, res) => {
  if (mongoose.connection.readyState !== 1) {
    req.flash("error", "Database unavailable. Set ATLASDB_URL in .env.");
    return res.render("listings/index", { allListings: [] });
  }
  const allListings = await Listing.find({}).populate("owner", "username");
  res.render("listings/index", { allListings });
});

// New listing
app.get("/listings/new", isLoggedIn, (req, res) =>
  res.render("listings/new")
);

// Create listing
app.post("/listings", isLoggedIn, upload.single("image"), async (req, res) => {
  const { title, price, description, location, country } = req.body.listing;
  if (!req.file) {
    req.flash("error", "Image required!");
    return res.redirect("/listings/new");
  }
  const listing = new Listing({
    title,
    price,
    description,
    location,
    country,
    image: { url: req.file.path, filename: req.file.filename },
    owner: req.session.userId,
  });
  await listing.save();
  req.flash("success", "Listing created successfully!");
  res.redirect("/listings");
});

// Search route FIRST
app.get("/listings/search", async (req,res)=>{
  let {q} = req.query;
  let listings = await Listing.find({
    $or:[
      {location:{$regex:q,$options:"i"}},
      {country:{$regex:q,$options:"i"}},
      {title:{$regex:q,$options:"i"}}
    ]
  });
  res.render("listings/index",{allListings:listings});
});

// Show listing

app.get("/listings/:id", async (req, res) => {
  const { id } = req.params;

  
  const listing = await Listing.findById(id).populate("owner", "username");


  const reviews = await Review.find({ listing: id }).populate("author", "username");

  // Logged-in user
  const currentUser = req.session.userId ? await User.findById(req.session.userId) : null;

  res.render("listings/show", {
    listing,
    reviews,
    user: currentUser 
  });
});

// Edit listing
app.get("/listings/:id/edit",isLoggedIn,isOwner,async(req,res)=>{

  const listing = await Listing.findById(req.params.id);

  res.render("listings/edit",{listing});

});

// Update listing
app.put("/listings/:id",upload.single("image"),async(req,res)=>{

  let {id} = req.params;
  let updatedData = req.body.listing;

  if(req.file){
    updatedData.image = {
      url:req.file.path,
      filename:req.file.filename
    };
  }

  await Listing.findByIdAndUpdate(id,updatedData);

  res.redirect(`/listings/${id}`);

});

// Delete listing
app.delete("/listings/:id",isLoggedIn,isOwner,async(req,res)=>{

  await Listing.findByIdAndDelete(req.params.id);

  req.flash("success","Listing deleted!");

  res.redirect("/listings");

});

// ============================
//        REVIEW ROUTES
// ============================


// ============================
//        REVIEW ROUTES
// ============================
// GET Listing Page
app.get("/listings/:id", async (req,res)=>{
    const listing = await Listing.findById(req.params.id)
        .populate({
            path: "reviews",
            populate: { path: "author", select: "username" } // populate author username
        })
        .populate("owner", "username"); // optional, if you show owner info

    res.render("listings/show", { listing, currentUser: req.session.userId });
});
// Add review
// Add Review
app.post("/listings/:id/reviews", isLoggedIn, async (req,res)=>{
    const { rating, review } = req.body;

    try {
        const newReview = new Review({
            listing: req.params.id,
            rating,
            review,
            author: req.session.userId
        });
        await newReview.save();

        // push to Listing reviews array
        const listing = await Listing.findById(req.params.id);
        listing.reviews.push(newReview);
        await listing.save();

        req.flash("success","Review added!");
        res.redirect(`/listings/${req.params.id}`);
    } catch(err){
        console.log(err);
        req.flash("error","Something went wrong!");
        res.redirect(`/listings/${req.params.id}`);
    }
});


// Delete Review
app.delete("/reviews/:reviewId", isLoggedIn, async(req,res)=>{
    try{
        const review = await Review.findById(req.params.reviewId);
        if(!review.author.equals(req.session.userId)){
            req.flash("error","You can delete only your review!");
            return res.redirect(`/listings/${review.listing}`);
        }

        await Review.findByIdAndDelete(req.params.reviewId);

        // remove reference from listing
        await Listing.findByIdAndUpdate(review.listing, {$pull: {reviews: review._id}});

        req.flash("success","Review deleted!");
        res.redirect(`/listings/${review.listing}`);
    } catch(err){
        console.log(err);
        req.flash("error","Something went wrong!");
        res.redirect("/");
    }
});



// Like a listing
app.post("/listings/:id/like", async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id);

    if (!listing) {
      return res.json({ success: false });
    }

    listing.likes += 1; // increase count

    await listing.save();

    res.json({
      success: true,
      likes: listing.likes
    });

  } catch (err) {
    console.log(err);
    res.json({ success: false });
  }
});

// Share a listing
app.post("/listings/:id/share", async (req, res) => {
  const listing = await Listing.findById(req.params.id);

  if (!listing) {
    return res.json({ success: false });
  }

  listing.shares += 1;
  await listing.save();

  res.json({ success: true, shares: listing.shares });
});

// ============================
//        SERVER
// ============================
app.listen(8080,()=>{
  console.log("🚀 Server running at http://localhost:8080");
});