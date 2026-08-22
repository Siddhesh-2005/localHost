import fs from "fs";
import path from "path";
import { pipeline } from "stream/promises";
import { Readable } from "stream";
import {
    S3Client,
    ListObjectsV2Command,
    GetObjectCommand,
    PutObjectCommand,

} from "@aws-sdk/client-s3";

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

export async function downloadS3Folder(prefix: string) {
    const { Contents } = await s3.send(
        new ListObjectsV2Command({
            Bucket: "localhost",
            Prefix: prefix,
        })
    );

    const allPromises =
        Contents?.map(async ({ Key }) => {
            if (!Key) return;

            const finalOutputPath = path.join(__dirname, Key);
            const dirName = path.dirname(finalOutputPath);

            if (!fs.existsSync(dirName)) {
                fs.mkdirSync(dirName, { recursive: true });
            }

            const { Body } = await s3.send(
                new GetObjectCommand({
                    Bucket: "vercel",
                    Key,
                })
            );

            if (!Body) return;

            await pipeline(
                Body as Readable,
                fs.createWriteStream(finalOutputPath)
            );
        }) ?? [];

    console.log("Awaiting downloads...");

    await Promise.all(allPromises);

    console.log("All files downloaded.");
}

export function copyFinalDist(id: string) {
    const folderPath = path.join(__dirname, `output/${id}/dist`);
    const allFiles = getAllFiles(folderPath);
    allFiles.forEach(file => {
        uploadFile(`dist/${id}/` + file.slice(folderPath.length + 1), file);
    })
}

const getAllFiles = (folderPath: string) => {
    let response: string[] = [];

    const allFilesAndFolders = fs.readdirSync(folderPath);allFilesAndFolders.forEach(file => {
        const fullFilePath = path.join(folderPath, file);
        if (fs.statSync(fullFilePath).isDirectory()) {
            response = response.concat(getAllFiles(fullFilePath))
        } else {
            response.push(fullFilePath);
        }
    });
    return response;
}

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