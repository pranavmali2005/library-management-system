const mongoose = require("mongoose");

const BookSchema = new mongoose.Schema({
  title: String,
  author: String,
  quantity: Number,
  available: Number
});

module.exports = mongoose.model("Book", BookSchema);