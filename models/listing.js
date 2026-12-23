const mongoose = require("mongoose");
const listingSchema = new mongoose.Schema({
  title: String,
  description: String,
  price: Number,
  location: String,
  country: String,
  category: {
    type: String,
    enum: [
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
    ],
    default: "Trending"
  },

  image: {
    url: String,
    filename: String,
    contentType: String,
    data: {
      type: Buffer,
      select: false
    }
  },

  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  },
  reviews: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: "Review"
  }],
  likes: {
    type: Number,
    default: 0
  },
  shares: {
    type: Number,
    default: 0
  }
});
module.exports = mongoose.model("Listing", listingSchema);