import express from 'express';
import cors from 'cors';
import path from 'path';
import { generate } from './utils/generate.js';
import { simpleGit } from 'simple-git';
import { fileURLToPath } from 'url';
import { getAllFiles } from './utils/file.js';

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
    
    res.json({
            success: true,
            id,
        });

});

app.listen(port, () => {
    console.log(`UploadService is running on port ${port}`);
});
