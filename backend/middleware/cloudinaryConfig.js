/* A middleware method for intercepting image files sent from a frontend form, and a method for uploading
    them to Cloudinary. The upload is done by the route function handler after it validates the request, so
    invalid requests never store an image. */

// GENERAL IMPORTS
const cloudinary = require("cloudinary").v2; // Cloudinary's official SDK (Allow destination access)
const multer = require("multer"); // For capturing the file stream from the incoming request

// CREATING CLOUDINARY CONFIG FILE FOR ACCESSING THIS APP's CLOUDINARY SERVER
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// THE "upload" MIDDLEWARE METHOD, THAT EXTRACTS THE IMAGE USING "multer" AND KEEPS IT IN MEMORY
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1, fieldSize: 5 * 1024 }, // One image (2 MB), 5 KB per text field
  fileFilter: (_, file, callback) =>
    callback(null, ["image/jpeg", "image/png"].includes(file.mimetype)), // The allowed image formats
});

// THE METHOD FOR UPLOADING THE IMAGE TO CLOUDINARY, IT RETURNS THE IMAGE'S URL
const uploadLogo = (file) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "constellation_logos", // The destination Cloudinary folder
        allowed_formats: ["jpg", "png", "jpeg"],
        transformation: { width: 600, height: 600, crop: "limit" }, // Shrink big images to save storage
      },
      (error, result) => {
        if (!error) return resolve(result.secure_url);

        console.error("Cloudinary error:", error.message);
        const uploadError = new Error("The logo could not be uploaded.");
        uploadError.statusCode = 502; // Return 502 (Bad gateway) status code
        reject(uploadError);
      },
    );
    stream.end(file.buffer);
  });

module.exports = { upload, uploadLogo };
