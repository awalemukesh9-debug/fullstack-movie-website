// server.js
// Express backend for Fullstack Movie Website (fullmovie DB)
// Supports: CRUD + upload file OR image link

const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const multer = require("multer");

const db = require("./db");

const app = express();

// ---------------- MIDDLEWARE ----------------
app.use(cors()); // allow frontend (3000) to call backend (5000)
app.use(express.json()); // for JSON requests (we mainly use FormData here)

// ---------------- UPLOADS FOLDER ----------------
// make uploads folder automatically (so multer won't crash)
const uploadsFolder = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadsFolder)) {
  fs.mkdirSync(uploadsFolder);
}

// serve uploaded images
// example: http://localhost:5000/uploads/filename.jpg
app.use("/uploads", express.static(uploadsFolder));

// ---------------- MULTER (FILE UPLOAD) ----------------
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsFolder),
  filename: (req, file, cb) => {
    const unique = Date.now() + "-" + Math.round(Math.random() * 1000000);
    cb(null, unique + path.extname(file.originalname));
  }
});
const upload = multer({ storage });

// ---------------- ROUTES ----------------

// simple test route
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "Backend is running!" });
});

// GET all movies
app.get("/api/movies", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM movies ORDER BY id DESC");
    res.json(rows);
  } catch (err) {
    console.log("Fetch movies error:", err);
    res.status(500).json({ error: "Failed to fetch movies" });
  }
});

// POST add movie (file OR link)
app.post("/api/movies", upload.single("image"), async (req, res) => {
  try {
    // data from FormData (frontend)
    const title = req.body.title;
    const releaseDate = req.body.release_date;
    const rating = req.body.rating;
    const imageUrlLink = req.body.imageUrlLink;

    if (!title || title.trim() === "") {
      return res.status(400).json({ error: "Movie title is required" });
    }

    // decide final image url
    let finalImageUrl = null;
    if (req.file) {
      finalImageUrl = "/uploads/" + req.file.filename; // local uploaded file path
    } else if (imageUrlLink && imageUrlLink.trim() !== "") {
      finalImageUrl = imageUrlLink.trim(); // external link
    }

    const ratingNum =
      rating === undefined || rating === "" ? null : Number(rating);

    const [result] = await db.query(
      "INSERT INTO movies (title, release_date, rating, image_url) VALUES (?, ?, ?, ?)",
      [title, releaseDate || null, ratingNum, finalImageUrl]
    );

    const [rows] = await db.query("SELECT * FROM movies WHERE id = ?", [
      result.insertId
    ]);

    res.status(201).json(rows[0]);
  } catch (err) {
    console.log("Add movie error:", err);
    res.status(500).json({ error: "Failed to add movie" });
  }
});

// PUT update movie (file OR link OR keep old)
app.put("/api/movies/:id", upload.single("image"), async (req, res) => {
  try {
    const movieId = req.params.id;

    const title = req.body.title;
    const releaseDate = req.body.release_date;
    const rating = req.body.rating;
    const imageUrlLink = req.body.imageUrlLink;
    const currentImageUrl = req.body.currentImageUrl;

    if (!title || title.trim() === "") {
      return res.status(400).json({ error: "Movie title is required" });
    }

    // keep old image unless user changes it
    let finalImageUrl = currentImageUrl || null;

    if (req.file) {
      finalImageUrl = "/uploads/" + req.file.filename;
    } else if (imageUrlLink && imageUrlLink.trim() !== "") {
      finalImageUrl = imageUrlLink.trim();
    }

    const ratingNum =
      rating === undefined || rating === "" ? null : Number(rating);

    await db.query(
      "UPDATE movies SET title=?, release_date=?, rating=?, image_url=? WHERE id=?",
      [title, releaseDate || null, ratingNum, finalImageUrl, movieId]
    );

    const [rows] = await db.query("SELECT * FROM movies WHERE id = ?", [
      movieId
    ]);

    res.json(rows[0]);
  } catch (err) {
    console.log("Update movie error:", err);
    res.status(500).json({ error: "Failed to update movie" });
  }
});

// DELETE movie
app.delete("/api/movies/:id", async (req, res) => {
  try {
    const movieId = req.params.id;
    await db.query("DELETE FROM movies WHERE id = ?", [movieId]);
    res.json({ message: "Movie deleted successfully" });
  } catch (err) {
    console.log("Delete movie error:", err);
    res.status(500).json({ error: "Failed to delete movie" });
  }
});

// ---------------- START SERVER ----------------
const PORT = 5000;
app.listen(PORT, () => {
  console.log("Server running on http://localhost:" + PORT);
});
