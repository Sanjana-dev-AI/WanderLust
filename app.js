const express=require('express');
const app=express();
const mongoose=require('mongoose');
const Listing = require('./models/listing.js');
const path=require('path');
const methodOverride=require('method-override');
const ejsMate=require('ejs-mate');
const Review = require("./models/review.js");
const bcrypt = require("bcrypt");
const session = require("express-session");
const flash = require("connect-flash");
const User = require("./models/user");



//view engine setup
app.set('view engine','ejs');
app.engine("ejs", ejsMate);
app.set('views',path.join(__dirname,'views'));
app.use(express.urlencoded({extended:true}));
app.use(express.json());
app.use(methodOverride('_method'));
app.engine('ejs',ejsMate);
app.use(express.static(path.join(__dirname,'public')));

// views path
app.set("views", path.join(__dirname, "views"));


// static folder
app.use(express.static(path.join(__dirname, "public")));






// ✅ PORT define karo (VERY IMPORTANT)
const PORT = 8080;




// Connect to MongoDB
main().then(() => {
    console.log("Database connection established");
}).catch(err => {
    console.error("Database connection error:", err);
});

// Function to connect to MongoDB
async function main (){
  await mongoose.connect('mongodb://localhost:27017/wanderlust');
  console.log("Connected to MongoDB");
}

// !================== MIDDLEWARE ==================
function isLoggedIn(req, res, next) {
    if (req.session.userId) {
        next();
    } else {
        res.redirect("/login");
    }
}


app.use(express.urlencoded({ extended: true }));
app.use(express.json()); 

app.use(session({
    secret: "secretkey",
    resave: false,
    saveUninitialized: true
}));

app.use(flash());

app.use((req, res, next) => {
    res.locals.success = req.flash("success");
    res.locals.error = req.flash("error");
    next();
});

//===== routes =====//


app.get('/', async (req, res) => {
    try {
        const allListings = await Listing.find({}); // Sab listings fetch karo
        res.render('listings/index', { allListings }); // pass karo EJS me
    } catch (err) {
        console.log(err);
        res.send("Error loading listings");
    }
});


app.get('/',(req,res)=>{
    res.send("Hello,i am root");
});

//listings route to fetch and display all listings
app.get('/listings',async(req,res)=>{ const allListings=await Listing.find({});
res.render("listings/index", { allListings }); 

});
//new route

app.get('/listings/new',(req,res)=>{
    res.render("listings/new");
});
app.get('/listings/:id', async (req, res) => {
    let { id } = req.params;

    const listing = await Listing.findById(id);
    const reviews = await Review.find({ listing: id });

    res.render("listings/show", { listing, reviews });
});

app.post("/listings/:id/reviews", async (req, res) => {
    try {
        const { id } = req.params;
        const { name, rating, review } = req.body;

        if (!name || !rating || !review) {
            return res.status(400).send("All fields required");
        }

        const newReview = new Review({
            listing: id,
            name,
            rating,
            review
        });

        await newReview.save();

        console.log("✅ Review Saved in DB");

        res.redirect(`/listings/${id}`);

    } catch (err) {
        console.log("❌ ERROR:", err);
        res.status(500).send("Error saving review");
    }
});
app.delete("/reviews/:reviewId", async (req, res) => {
    try {
        let { reviewId } = req.params;

        const review = await Review.findById(reviewId);
        if (!review) return res.redirect("/listings");

        const listingId = review.listing;

        await Review.findByIdAndDelete(reviewId);

        res.redirect(`/listings/${listingId}`);
    } catch (err) {
        console.log(err);
        res.send("Error deleting review");
    }
});





// ===== CREATE ROUTE =====
app.post("/listings", async (req, res) => {
  try {
    console.log("Incoming Data:", req.body);

    const { title, price, description, location, country, image } = req.body;

    // Basic Validation
    if (!title || !price || !description || !location || !country || !image) {
      return res.status(400).send("Please fill all information properly");
    }

    const newListing = new Listing({
      title,
      price,
      description,
      location,
      country,
      image
    });

    await newListing.save();

    console.log("✅ Listing Saved Successfully");

    res.redirect("/listings");

  } catch (err) {
    console.log("❌ Error:", err);
    res.status(500).send("Server Error");
  }
});



//edit route
app.get('/listings/:id/edit',async(req,res)=>{
     const id = req.params.id.trim(); // 👈 VERY IMPORTANT
const listing = await Listing.findById(id);

    res.render("listings/edit",{listing});
});
// update route
app.put('/listings/:id', async (req, res) => {
  let { id } = req.params;
  await Listing.findByIdAndUpdate(id, { ...req.body.listing });
  res.redirect('/listings');
});

// delete route
app.delete('/listings/:id', async (req, res) => {
  let { id } = req.params;
  await Listing.findByIdAndDelete(id);
  res.redirect('/listings');
});




//! ================== ROUTES ==================

// Welcome Page
app.get("/", (req, res) => {
    res.render("welcome");
});


// Signup Page
app.get("/signup", (req, res) => {
    res.render("users/signup");
});

// Signup POST
app.post("/signup", async (req, res) => {
    const { username, email, password } = req.body;

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = new User({
        username,
        email,
        password: hashedPassword
    });

    await newUser.save();

    res.redirect("/login");
});


// Login Page
app.get("/login", (req, res) => {
    res.render("users/login");
});

// Login POST
app.post('/login', async (req, res) => {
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

    // ✅ Save user in session
    req.session.user = user;
    req.flash('success', 'Logged in successfully!');
    res.redirect('/listings');  // Login hone ke baad yahan redirect
});


// Protected Page
app.get("/home", isLoggedIn, async (req, res) => {
    const user = await User.findById(req.session.userId);
    res.render("home", { user });
});


// Logout
app.get("/logout", (req, res) => {
    req.session.destroy();
    res.redirect("/");
});



app.listen(PORT,()=>{
    console.log(`🚀 Server running at http://localhost:${PORT}`);
});