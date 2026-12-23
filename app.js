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
const crypto = require("crypto");
const methodOverride = require("method-override");
const ejsMate = require("ejs-mate");
const session = require("express-session");
const flash = require("connect-flash");
const bcrypt = require("bcrypt");
const multer = require("multer");

const Listing = require("./models/listing");
const Review = require("./models/review");
const User = require("./models/user");

const imageExtensions = new Map([
  ["image/jpeg", ".jpg"],
  ["image/png", ".png"],
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, callback) => {
    if (!imageExtensions.has(file.mimetype)) {
      return callback(new multer.MulterError("LIMIT_UNEXPECTED_FILE", file.fieldname));
    }
    callback(null, true);
  },
});
const MAX_LISTINGS_PER_OWNER = 10;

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

async function checkListingLimit(req, res, next) {
  try {
    const listingCount = await Listing.countDocuments({ owner: req.session.userId });
    if (listingCount >= MAX_LISTINGS_PER_OWNER) {
      req.flash("error", `You can create up to ${MAX_LISTINGS_PER_OWNER} listings.`);
      return res.redirect("/listings");
    }
    next();
  } catch (error) {
    next(error);
  }
}

function uploadListingImage(req, res, next) {
  upload.single("image")(req, res, (error) => {
    if (!error) {
      return next();
    }

    const redirectPath = req.params.id
      ? `/listings/${req.params.id}/edit`
      : "/listings/new";
    if (error.code === "LIMIT_FILE_SIZE") {
      req.flash("error", "Image must be 5 MB or smaller.");
    } else if (error.code === "LIMIT_UNEXPECTED_FILE") {
      req.flash("error", "Choose a PNG or JPEG image.");
    } else {
      console.error("Listing image upload error:", error);
      req.flash("error", "Could not upload image.");
    }
    res.redirect(redirectPath);
  });
}


async function isOwner(req, res, next) {
  const listing = await Listing.findById(req.params.id);
  if (!listing || !listing.owner || !listing.owner.equals(req.session.userId)) {
    req.flash("error", "Not authorized!");
    return res.redirect("/listings");
  }
  next();
}

// ============================
//        DATABASE CONNECTION
// ============================
async function startServer() {
    try {
        if (!dburl) {
            throw new Error("ATLASDB_URL is not set!");
        }

        console.log("⏳ Connecting to MongoDB Atlas...");

        await mongoose.connect(dburl, {
            serverSelectionTimeoutMS: 15000
        });

        console.log("✅ MongoDB Atlas Connected");

        const PORT = process.env.PORT || 8080;

        app.listen(PORT, "0.0.0.0", () => {
            console.log(`🚀 Server running on port ${PORT}`);
        });

    } catch (err) {
        console.error("❌ MongoDB Connection Failed:", err.message);
        process.exit(1);
    }
}
startServer();



// ============================
//        HOME ROUTE
// ============================
app.get("/", async (req, res, next) => {
  try {
    const availableStays = await Listing.find({})
      .select("title location country category price image.url")
      .lean();
    res.render("welcome", { availableStays });
  } catch (error) {
    next(error);
  }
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
  const allListings = await Listing.find({})
    .populate("owner", "username")
    .sort({ _id: -1 });

  res.render("listings/index", { allListings });
});

// New listing
app.get("/listings/new", isLoggedIn, async (req, res, next) => {
  try {
    const listingCount = await Listing.countDocuments({ owner: req.session.userId });
    if (listingCount >= MAX_LISTINGS_PER_OWNER) {
      req.flash("error", `You can create up to ${MAX_LISTINGS_PER_OWNER} listings.`);
      return res.redirect("/listings");
    }
    res.render("listings/new", {
      listingCount,
      listingLimit: MAX_LISTINGS_PER_OWNER,
    });
  } catch (error) {
    next(error);
  }
});

// Create listing
app.post(
  "/listings",
  isLoggedIn,
  checkListingLimit,
  uploadListingImage,
  async (req, res) => {
    try {
      const listingData = req.body.listing;
      if (!listingData) {
        req.flash("error", "Listing details are required!");
        return res.redirect("/listings/new");
      }

      const { title, price, description, location, country, category } = listingData;
      if (!req.file) {
        req.flash("error", "Choose a PNG or JPEG image (maximum 5 MB).");
        return res.redirect("/listings/new");
      }

      const listing = new Listing({
        title,
        price,
        description,
        location,
        country,
        category,
        image: {
          filename: `${crypto.randomUUID()}${imageExtensions.get(req.file.mimetype)}`,
          contentType: req.file.mimetype,
          data: req.file.buffer,
        },
        owner: req.session.userId,
      });
      listing.image.url = `/listings/${listing._id}/image`;
      await listing.save();
      req.flash("success", "Listing created successfully!");
      res.redirect("/listings");
    } catch (err) {
      console.error("Listing creation error:", err);
      req.flash("error", "Could not create listing!");
      res.redirect("/listings/new");
    }
  }
);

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

// Dedicated category collection page
app.get("/listings/category/:category", async (req, res, next) => {
  try {
    const categoryMap = {
      all: "All",
      trending: "Trending",
      rooms: "Rooms",
      "iconic-cities": "Iconic Cities",
      mountains: "Mountains",
      castles: "Castles",
      "amazing-pool": "Amazing Pool",
      camping: "Camping",
      farms: "Farms",
      arctic: "Arctic",
      domes: "Domes",
      boats: "Boats"
    };
    const slug = req.params.category.toLowerCase();
    const category = categoryMap[slug];
    if (!category) {
      return res.redirect("/listings");
    }
    if (category === "All") {
      return res.redirect("/listings");
    }

    const allListings = category === "All"
      ? await Listing.find({}).populate("owner", "username").sort({ _id: -1 })
      : await Listing.find({ category }).populate("owner", "username").sort({ _id: -1 });

    res.render("listings/category", { category, allListings, categoryMap });
  } catch (error) {
    next(error);
  }
});

app.get("/listings/:id/image", async (req, res, next) => {
  try {
    const listing = await Listing.findById(req.params.id).select("+image.data");
    if (!listing || !listing.image) {
      return res.sendStatus(404);
    }

    if (listing.image.data && listing.image.contentType) {
      res.type(listing.image.contentType);
      res.set("Cache-Control", "no-store");
      return res.send(listing.image.data);
    }

    if (listing.image.url && listing.image.url !== `/listings/${listing.id}/image`) {
      return res.redirect(listing.image.url);
    }
    res.sendStatus(404);
  } catch (error) {
    next(error);
  }
});

// Show listing

app.get("/listings/:id", async (req, res) => {
  const { id } = req.params;
  const listing = await Listing.findById(id).populate("owner", "username");
  if (!listing) {
    req.flash("error", "Listing not found!");
    return res.redirect("/listings");
  }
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
app.put("/listings/:id",isLoggedIn,isOwner,uploadListingImage,async(req,res)=>{
  try {
    const {id} = req.params;
    const updatedData = req.body.listing;

    if(!updatedData){
      req.flash("error","Listing details are required!");
      return res.redirect(`/listings/${id}/edit`);
    }

    if(req.file){
      updatedData.image = {
        url:`/listings/${id}/image`,
        filename:`${crypto.randomUUID()}${imageExtensions.get(req.file.mimetype)}`,
        contentType:req.file.mimetype,
        data:req.file.buffer
      };
    }

    await Listing.findByIdAndUpdate(id,updatedData);
    req.flash("success","Listing updated!");
    res.redirect(`/listings/${id}`);
  } catch(err){
    console.error("Listing update error:",err);
    req.flash("error","Could not update listing!");
    res.redirect(`/listings/${req.params.id}/edit`);
  }

});

// Delete listing
app.delete("/listings/:id",isLoggedIn,isOwner,async(req,res)=>{

  await Listing.findByIdAndDelete(req.params.id);

  req.flash("success","Listing deleted!");

  res.redirect("/listings");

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
        if(!listing.reviews) listing.reviews = [];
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

    listing.likes = (listing.likes || 0) + 1;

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
// app.listen(8080,()=>{
//   console.log("🚀 Server running at http://localhost:8080");
// });