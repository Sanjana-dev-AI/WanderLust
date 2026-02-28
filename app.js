const express=require('express');
const app=express();
const mongoose=require('mongoose');
const Listing = require('./models/listing.js');
const path=require('path');
const methodOverride=require('method-override');
const ejsMate=require('ejs-mate');
const Review = require("./models/review.js");



//view engine setup
app.set('view engine','ejs');
app.set('views',path.join(__dirname,'views'));
app.use(express.urlencoded({extended:true}));
app.use(methodOverride('_method'));
app.engine('ejs',ejsMate);
app.use(express.static(path.join(__dirname,'public')));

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


app.use(express.urlencoded({ extended: true }));
app.use(express.json());   
//===== routes =====//

app.get('/',(req,res)=>{
    res.send("Hello World");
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


// create route;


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

// Signup form
app.get('/signup', (req, res) => {
    res.render('signup');
});

// Signup POST
app.post('/signup', async (req, res) => {
    try {
        const { username, password } = req.body;
        const hashedPassword = await bcrypt.hash(password, 12);

        const user = new User({ username, password: hashedPassword });
        await user.save();

        req.flash('success', 'Account created successfully! Please login.');
        res.redirect('/login');
    } catch (e) {
        console.log(e);
        req.flash('error', 'Username already exists or some error occurred.');
        res.redirect('/signup');
    }
});

// Login form
app.get('/login', (req, res) => {
    res.render('login');
});

// Login POST
app.post('/login', async (req, res) => {
    const { username, password } = req.body;
    const user = await User.findOne({ username });

    if (!user) {
        req.flash('error', 'Invalid username or password');
        return res.redirect('/login');
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
        req.flash('error', 'Invalid username or password');
        return res.redirect('/login');
    }

    req.flash('success', 'Logged in successfully!');
    res.redirect('/');
});




app.listen(PORT,()=>{
    console.log(`🚀 Server running at http://localhost:${PORT}`);
});