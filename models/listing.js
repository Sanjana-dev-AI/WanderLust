const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const listingSchema = new Schema({
  title: { type: String, required: true },
  description: String,
  price: Number,
  location: String,
  country: String,
  image: {
    type: String,
    default: "https://images.unsplash.com/photo-1552733407-5d5c46c3bb3b?auto=format&fit=crop&w=800&q=60"
  }, // 👈 COMMA ADDED HERE

  owner: { type: mongoose.Schema.Types.ObjectId, ref: "User" } // 👈 owner ka id
});

const Listing = mongoose.model('Listing', listingSchema);
module.exports = Listing;