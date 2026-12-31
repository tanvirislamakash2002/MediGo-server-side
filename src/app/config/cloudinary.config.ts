import { v2 as cloudinary, UploadApiResponse } from "cloudinary";
import { envVars } from "./env";
import AppError from "../errorHelpers/AppError";
import { StatusCodes } from "http-status-codes";

cloudinary.config({
    cloud_name: envVars.CLOUDINARY.CLOUDINARY_CLOUD_NAME,
    api_key: envVars.CLOUDINARY.CLOUDINARY_API_KEY,
    api_secret: envVars.CLOUDINARY.CLOUDINARY_API_SECRET,
    timeout: 20_000,
});

export const uploadFileToCloudinary = async (
    buffer: Buffer,
    fileName: string,
    timeoutMs = 20_000
): Promise<UploadApiResponse> => {
    if (!buffer || !fileName) {
        throw new AppError(StatusCodes.BAD_REQUEST, "File buffer and file name are required for upload");
    }

    const extension = fileName.split(".").pop()?.toLowerCase();
    const fileNameWithoutExtension = fileName
        .split(".")
        .slice(0, -1)
        .join(".")
        .toLowerCase()
        .replace(/\s+/g, "-")
        // eslint-disable-next-line no-useless-escape
        .replace(/[^a-z0-9\-]/g, "");

    const uniqueName =
        Math.random().toString(36).substring(2) + "-" + Date.now() + "-" + fileNameWithoutExtension;

    const folder = extension === "pdf" ? "pdfs" : "images";

    return new Promise((resolve, reject) => {
        let settled = false;

        const stream = cloudinary.uploader.upload_stream(
            {
                resource_type: "auto",
                public_id: `MediGo/${folder}/${uniqueName}`,
            },
            (error, result) => {
                if (settled) return;
                settled = true;
                clearTimeout(timer);

                if (error) {
                    console.error("Cloudinary upload error:", error);
                    return reject(
                        new AppError(StatusCodes.INTERNAL_SERVER_ERROR, "Failed to upload file to Cloudinary")
                    );
                }
                resolve(result as UploadApiResponse);
            }
        );

        const timer = setTimeout(() => {
            if (settled) return;
            settled = true;
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (stream as any)?.abort?.();
            reject(new AppError(StatusCodes.GATEWAY_TIMEOUT, "Cloudinary upload timed out"));
        }, timeoutMs);

        stream.on("error", (err) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            console.error("Cloudinary stream error:", err);
            reject(
                new AppError(StatusCodes.INTERNAL_SERVER_ERROR, "Failed to upload file to Cloudinary")
            );
        });

        stream.end(buffer);
    });
};

export const deleteFileFromCloudinary = async (url: string) => {
    try {
        const regex = /\/v\d+\/(.+?)(?:\.[a-zA-Z0-9]+)+$/;
        const match = url.match(regex);

        if (match && match[1]) {
            const publicId = match[1];
            const isPdf = /\.pdf(\?|$)/i.test(url);

            await cloudinary.uploader.destroy(publicId, {
                resource_type: isPdf ? "raw" : "image",
            });

            console.log(`File ${publicId} deleted from cloudinary`);
        }
    } catch (error) {
        console.error("Error deleting file from cloudinary:", error);
        throw new AppError(StatusCodes.INTERNAL_SERVER_ERROR, "Failed to delete file from Cloudinary");
    }
};

export const cloudinaryUpload = cloudinary;