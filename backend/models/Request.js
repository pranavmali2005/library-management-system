const mongoose = require("mongoose");

const RequestSchema = new mongoose.Schema({
  userId: String,
  bookId: String,
  status: { type: String, default: "pending" }
});

module.exports = mongoose.model("Request", RequestSchema);