const express = require("express");
const router = express.Router();
const chatController = require("../controllers/chatController");
const upload = require("../middlewares/upload");
const { S3Client, GetObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');

const s3 = new S3Client({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
  }
});

// ✅ Existing routes
router.post("/send", chatController.sendMessage);
router.get("/all", chatController.getMessages);
router.post("/upload", upload.single("file"), chatController.uploadFileMessage);

// ✅ NEW: Get Signed URL for Private S3 File
router.get("/signed-url", async (req, res) => {
  try {
    const fileUrl = req.query.fileUrl;
    if (!fileUrl) return res.status(400).json({ message: "fileUrl is required" });

    // Extract object key from URL
    const key = decodeURIComponent(fileUrl.split("/").pop());

    const command = new GetObjectCommand({
      Bucket: process.env.AWS_BUCKET_NAME,
      Key: key
    });

    // Generate a signed URL valid for 1 hour
    const signedUrl = await getSignedUrl(s3, command, { expiresIn: 3600 });

    res.json({ signedUrl });
  } catch (err) {
    console.error("Signed URL Error:", err);
    res.status(500).json({ message: "Failed to generate signed URL" });
  }
});

module.exports = router;
