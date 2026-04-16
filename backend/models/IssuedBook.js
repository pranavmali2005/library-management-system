const mongoose = require("mongoose");

const issuedSchema = new mongoose.Schema({
  userId: String,
  bookId: String,
  issueDate: { type: Date, default: Date.now },
  returnDate: Date,
  status: { type: String, default: "issued" }
});

module.exports = mongoose.model("IssuedBook", issuedSchema);