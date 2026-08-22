import express from "express";
import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";

const app = express();

const s3 = new S3Client({
  region: "auto",
  endpoint: "",
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY!,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
  },
});

app.get("/*", async (req, res) => {
  try {
  

    const host = req.hostname;
    const id = host.split(".")[0];

    let filePath = req.path;

    // Serve index.html for "/"
    if (filePath === "/") {
      filePath = "/index.html";
    }

    const command = new GetObjectCommand({
      Bucket: "vercel",
      Key: `dist/${id}${filePath}`,
    });

    const response = await s3.send(command);

    if (!response.Body) {
      return res.status(404).send("File not found");
    }

    // Set content type
    if (filePath.endsWith(".html")) {
      res.setHeader("Content-Type", "text/html");
    } else if (filePath.endsWith(".css")) {
      res.setHeader("Content-Type", "text/css");
    } else if (filePath.endsWith(".js")) {
      res.setHeader("Content-Type", "application/javascript");
    } else if (filePath.endsWith(".json")) {
      res.setHeader("Content-Type", "application/json");
    } else if (filePath.endsWith(".png")) {
      res.setHeader("Content-Type", "image/png");
    } else if (
      filePath.endsWith(".jpg") ||
      filePath.endsWith(".jpeg")
    ) {
      res.setHeader("Content-Type", "image/jpeg");
    } else if (filePath.endsWith(".svg")) {
      res.setHeader("Content-Type", "image/svg+xml");
    } else if (filePath.endsWith(".ico")) {
      res.setHeader("Content-Type", "image/x-icon");
    }

    // Send the file
    const body = await response.Body.transformToByteArray();
    res.send(Buffer.from(body));
  } catch (error) {
    console.error(error);
    res.status(404).send("File not found");
  }
});

app.listen(3001, () => {
  console.log("Server running on port 3001");
});