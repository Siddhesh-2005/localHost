import express from 'express';
import cors from 'cors';
import path from 'path';
import { generate } from './utils/generate.js';
import { simpleGit } from 'simple-git';
import { fileURLToPath } from 'url';
import { getAllFiles } from './utils/file.js';
import { uploadFile } from "./services/aws.js";
import { createClient } from "redis";
const publisher = createClient();
publisher.connect();

const subscriber = createClient();
subscriber.connect();

const app = express();
const port = 3000;

//path creation from root
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

//middlewares
app.use(cors());
app.use(express.json());

//routes


app.post('/deploy', async (req, res) => {
    const repoURL = req.body.repoURL;
    
    const id = generate();   //random id is generated

    //cloning the repo in output folder
    const git = simpleGit();
    try {
        await git.clone(repoURL, path.join(__dirname, 'output', id));

        
    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: 'Failed to clone repository',
        });
    }

    //in js aws-sdk there is no direct function to upload a complete folder in s3 
    //so all the files are manually stored in files and after that each file is uploaded separately
    const files=getAllFiles(path.join(__dirname, 'output', id))
    console.log(files);
    files.forEach(async file => {
        await uploadFile(file.slice(__dirname.length + 1), file);
    })


    await new Promise((resolve) => setTimeout(resolve, 5000))
    publisher.lPush("build-queue", id);
    // INSERT => SQL
    // .create => 
    publisher.hSet("status", id, "uploaded");

    
    res.json({
            success: true,
            id,
        });

});

app.listen(port, () => {
    console.log(`UploadService is running on port ${port}`);
});
