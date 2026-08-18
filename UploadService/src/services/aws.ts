import {
    S3Client,
    PutObjectCommand,
    GetObjectCommand,
    ListObjectsV2Command,
} from '@aws-sdk/client-s3';
import fs from 'fs';

const s3 = new S3Client({
    region: 'auto', // Required by AWS SDK, not used by R2
    // Provide your R2 endpoint: https://<ACCOUNT_ID>.r2.cloudflarestorage.com
    endpoint: 'https://<ACCOUNT_ID>.r2.cloudflarestorage.com',
    credentials: {
        // Provide your R2 Access Key ID and Secret Access Key
        accessKeyId: '<ACCESS_KEY_ID>',
        secretAccessKey: '<SECRET_ACCESS_KEY>',
    },
});

// fileName => output/12312/src/App.jsx
// filePath => /Users/harkiratsingh/vercel/dist/output/12312/src/App.jsx
export const uploadFile = async (fileName: string, localFilePath: string) => {
    const fileContent = fs.readFileSync(localFilePath);
    const response = await s3.send(
        new PutObjectCommand({
            Bucket: 'localhost',
            Key: fileName,
            Body: fileContent,
        }),
    );
    console.log(response);
};
