require('dotenv').config();
const mongoose = require('mongoose');
const Listing = require('../models/listing.js');
const User = require('../models/user.js');
const initData = require('./data.js'); // contains { data: [...] }
const MONGO_URL = process.env.ATLASDB_URL || 'mongodb://127.0.0.1:27017/hotelDB';

const categories = [
  "Trending",
  "Rooms",
  "Iconic Cities",
  "Mountains",
  "Castles",
  "Amazing Pool",
  "Camping",
  "Farms",
  "Arctic",
  "Domes",
  "Boats"
];

mongoose.connect(MONGO_URL)
  .then(() => {
    console.log("Database connection established");
    return initDB();
  })
  .catch(err => console.log("DB Connection Error:", err));

const initDB = async () => {
  try {
    const owner = await User.findOne({});
    await Listing.deleteMany({}); // delete old data

    const formattedData = initData.data.map((listing, index) => ({
      title: listing.title,
      description: listing.description,
      price: listing.price,
      location: listing.location,
      country: listing.country,
      category: categories[index % categories.length],
      image: {
        url: listing.image.url,
        filename: listing.image.filename || "listingimage"
      },
      owner: owner ? owner._id : undefined,
      likes: 0,
      shares: 0
    }));

    await Listing.insertMany(formattedData);
    console.log("Data imported successfully");
  } catch (err) {
    console.log("Error importing data:", err);
  } finally {
    mongoose.connection.close();
  }
};
