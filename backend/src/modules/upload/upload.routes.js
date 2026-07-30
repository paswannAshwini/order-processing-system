const express = require("express");
const multer = require("multer");

const {
  uploadInventory,
  uploadOrders,
} = require("./upload.controller");

const router = express.Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },

  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname);
  },
});

const upload = multer({
  storage,
});

router.post(
  "/inventory",
  upload.single("file"),
  uploadInventory
);

router.post(
  "/orders",
  upload.single("file"),
  uploadOrders
);

module.exports = router;