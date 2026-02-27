const express=require('express');
const app=express();
const mongoose=require('mongoose');
const Listing = require('./models/listing.js');
const path=require('path');
const methodOverride=require('method-override');
const ejsMate=require('ejs-mate');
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
//show route
app.get('/listings/:id',async(req,res)=>{
    let {id}=req.params;
    const listing=await Listing.findById(id);
    res.render("listings/show",{listing});
})
//create route;
// app.post('/listings',async(req,res)=>{ const newListing=new Listing(req.body.listing);
//     await newListing.save();
//     res.redirect("/listings");
// });


app.post("/listings", async (req, res) => {
  try {
    const { title, price, description, location, country, image } = req.body;

    if(!title || title.trim() === "") {
      return res.status(400).send("fill the all information");
    }

    const newListing = new Listing({ title, price, description, location, country, image });
    await newListing.save();
    res.redirect("/listings");
  } catch (e) {
    console.log(e);
    res.status(500).send(e.message);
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

/*
app.get('/testlistings',async(req,res)=>{
    let sampleListing=new Listing({
        title:"Sample Listing",
        description:"This is a sample listing description.",
        price:100,
        location:"Sample Location",
        country:"Sample Country"
    });
    await sampleListing.save();
    console.log("Sample listing saved to database.");
    res.send("Sample listing created and saved to database.");
});
*/
app.listen(PORT,()=>{
    console.log(`🚀 Server running at http://localhost:${PORT}`);
});