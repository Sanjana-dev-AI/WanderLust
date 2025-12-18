const mongoose = require('mongoose');
const Listing = require('../models/listing.js');
const initData = require('./data.js'); // contains { data: [...] }
const MONGO_URL = 'mongodb://localhost:27017/wanderlust';

mongoose.connect(MONGO_URL)
  .then(() => {
    console.log("Database connection established");
    return initDB();
  })
  .catch(err => console.log("DB Connection Error:", err));

const initDB = async () => {
  try {
    await Listing.deleteMany({}); // delete old data

    // Map each listing's image object to a string URL
    const formattedData = initData.data.map(listing => ({
      title: listing.title,
      description: listing.description,
      price: listing.price,
      location: listing.location,
      country: listing.country,
      image: listing.image.url // <-- important: extract URL
    }));

    await Listing.insertMany(formattedData);
    console.log("Data imported successfully");
  } catch (err) {
    console.log("Error importing data:", err);
  } finally {
    mongoose.connection.close();
  }
};
