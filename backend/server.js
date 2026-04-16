const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const IssuedBook = require("./models/IssuedBook");

const app = express();
app.use(express.json());
app.use(cors());

/* ================= DATABASE ================= */
mongoose.connect("mongodb://admin:admin%40123@ac-lgo88h9-shard-00-00.67jzc4x.mongodb.net:27017,ac-lgo88h9-shard-00-01.67jzc4x.mongodb.net:27017,ac-lgo88h9-shard-00-02.67jzc4x.mongodb.net:27017/library?ssl=true&replicaSet=atlas-3yqh45-shard-0&authSource=admin&retryWrites=true&w=majority");
mongoose.connection.once("open", () => {
  console.log("MongoDB Connected");
});

/* ================= MODELS ================= */

// User
const User = mongoose.model("User", {
  name: String,
  email: String,
  password: String,
  role: String
});

// Book
const Book = mongoose.model("Book", {
  title: String,
  author: String,
  quantity: Number
});

// Request
const Request = mongoose.model("Request", {
  userId: String,
  bookId: String,
  status: { type: String, default: "pending" }
});


/* ================= AUTH ================= */

// Register
app.post("/register", async (req, res) => {
  await User.create(req.body);
  res.send({ message: "User Registered" });
});

// Login
app.post("/login", async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email, password });

  if (user) {
    res.send({ message: "Login Success", user });
  } else {
    res.send({ message: "Invalid Credentials" });
  }
});


/* ================= BOOK APIs ================= */

// Add Book
app.post("/add-book", async (req, res) => {
  await Book.create(req.body);
  res.send("Book Added");
});

// Get Books
app.get("/books", async (req, res) => {
  const books = await Book.find();
  res.send(books);
});

// Delete Book
app.delete("/delete-book/:id", async (req, res) => {
  await Book.findByIdAndDelete(req.params.id);
  res.send("Deleted");
});

// Update Book
app.put("/update-book/:id", async (req, res) => {
  await Book.findByIdAndUpdate(req.params.id, req.body);
  res.send("Updated");
});


/* ================= REQUEST SYSTEM ================= */

// Request Book
app.post("/request-book", async (req, res) => {
  const { userId, bookId } = req.body;

  await Request.create({
    userId,
    bookId,
    status: "pending"
  });

  res.send("Request Sent");
});

// Get All Requests (Admin)
app.get("/requests", async (req, res) => {
  const requests = await Request.find();

  const result = await Promise.all(
    requests.map(async (r) => {
      const book = await Book.findById(r.bookId);
      const user = await User.findById(r.userId);

      return {
        _id: r._id,
        bookName: book ? book.title : "Unknown",
        userName: user ? user.name : "Unknown",
        status: r.status
      };
    })
  );

  res.send(result);
});
// Approve Request
app.post("/approve/:id", async (req, res) => {
  try {
    const request = await Request.findById(req.params.id);
    if (!request) return res.send("Request not found");

    const book = await Book.findById(request.bookId);
    if (!book) return res.send("Book not found");

    if (book.quantity <= 0) {
      return res.send("Out of Stock");
    }

    // Reduce quantity
    book.quantity -= 1;
    await book.save();

    // 🔥 CREATE ISSUED BOOK ENTRY
    await IssuedBook.create({
      userId: request.userId,
      bookId: request.bookId
    });

    // 🔥 DELETE REQUEST
    await Request.findByIdAndDelete(req.params.id);

    res.send("Approved & Issued");

  } catch (err) {
    console.log(err);
    res.send("Error");
  }
});

// Reject Request (DELETE)
app.post("/reject/:id", async (req, res) => {
  // 🔥 DELETE request
  await Request.findByIdAndDelete(req.params.id);

  res.send("Rejected & Removed");
});

// Get User Requests
app.get("/my-requests/:userId", async (req, res) => {
  const data = await Request.find({ userId: req.params.userId });
  res.send(data);
});

//my book user
app.get("/my-books/:userId", async (req, res) => {
  try {
    const issued = await IssuedBook.find({
      userId: req.params.userId
    });

    const result = await Promise.all(
      issued.map(async (i) => {
        const book = await Book.findById(i.bookId);

        return {
          _id: i._id,
          title: book ? book.title : "Unknown",
          author: book ? book.author : "Unknown"
        };
      })
    );

    res.send(result);

  } catch (err) {
    console.log(err);
    res.send("Error");
  }
});
/* ================= RETURN SYSTEM ================= */

//RETURN BOOK
app.post("/return/:id", async (req, res) => {
  try {
    const issued = await IssuedBook.findById(req.params.id);

    const book = await Book.findById(issued.bookId);

    // Increase quantity
    book.quantity += 1;
    await book.save();

    // Remove issued record
    await IssuedBook.findByIdAndDelete(req.params.id);

    res.send("Book Returned");

  } catch (err) {
    console.log(err);
    res.send("Error");
  }
});

// Return Book
app.post("/return-book", async (req, res) => {
  const { bookId } = req.body;

  const book = await Book.findById(bookId);

  if (book) {
    book.quantity += 1;
    await book.save();
  }

  res.send("Returned");
});

//issued book
app.get("/issued-books", async (req, res) => {
  try {
    const issued = await IssuedBook.find();

    const result = await Promise.all(
      issued.map(async (i) => {
        const user = await User.findById(i.userId);
        const book = await Book.findById(i.bookId);

        return {
          _id: i._id,
          userName: user ? user.name : "Unknown",
          bookName: book ? book.title : "Unknown",
          issueDate: i.issueDate
        };
      })
    );

    res.send(result);

  } catch (err) {
    console.log(err);
    res.send("Error");
  }
});

app.post("/admin-return/:id", async (req, res) => {
  try {
    const issued = await IssuedBook.findById(req.params.id);

    const book = await Book.findById(issued.bookId);

    book.quantity += 1;
    await book.save();

    await IssuedBook.findByIdAndDelete(req.params.id);

    res.send("Returned by admin");

  } catch (err) {
    console.log(err);
    res.send("Error");
  }
});

/* ================= TEST ================= */
app.get("/", (req, res) => {
  res.send("Library API Running...");
});


/* ================= SERVER ================= */
app.listen(5000, () => {
  console.log("Server running on port 5000");
});

