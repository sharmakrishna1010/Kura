import {
    DeleteObjectCommand,
    GetObjectCommand,
    PutObjectCommand,
    S3Client,
} from "@aws-sdk/client-s3";
import { randomUUID } from "node:crypto";

function requiredEnv(name: string, value: string | undefined): string {
    if (!value) {
        throw new Error(`${name} is missing from environment variables`);
    }

    return value;
}

let r2Client: S3Client | undefined;

function getR2Client(): S3Client {
    if (!r2Client) {
        r2Client = new S3Client({
            region: requiredEnv("R2_REGION", process.env.R2_REGION),
            endpoint: requiredEnv("R2_ENDPOINT", process.env.R2_ENDPOINT),
            credentials: {
                accessKeyId: requiredEnv(
                    "R2_ACCESS_KEY_ID",
                    process.env.R2_ACCESS_KEY_ID
                ),
                secretAccessKey: requiredEnv(
                    "R2_SECRET_ACCESS_KEY",
                    process.env.R2_SECRET_ACCESS_KEY
                ),
            },
        });
    }

    return r2Client;
}

function getBucketName(): string {
    return requiredEnv("R2_BUCKET", process.env.R2_BUCKET);
}

export async function uploadPdfToR2(
    userId: string,
    fileBytes: Uint8Array
): Promise<string> {
    const r2Key = `${userId}/${randomUUID()}.pdf`;

    await getR2Client().send(
        new PutObjectCommand({
            Bucket: getBucketName(),
            Key: r2Key,
            Body: fileBytes,
            ContentType: "application/pdf",
        })
    );

    return r2Key;
}

export async function deleteR2Object(r2Key: string): Promise<void> {
    await getR2Client().send(
        new DeleteObjectCommand({
            Bucket: getBucketName(),
            Key: r2Key,
        })
    );
}

export async function getPdfFromR2(
    r2Key: string,
    range?: string
) {
    return getR2Client().send(
        new GetObjectCommand({
            Bucket: getBucketName(),
            Key: r2Key,
            ...(range ? { Range: range } : {}),
        })
    );
}
