const mongoose = require("mongoose");
const listingSchema = new mongoose.Schema({
  title: String,
  description: String,
  price: Number,
  location: String,
  country: String,

  image: {
    url: String,
    filename: String
  },

  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  },
  shares: {
    type: Number,
    default: 0
  }
});
module.exports = mongoose.model("Listing", listingSchema);