import multer, { StorageEngine } from "multer";
import { cloudinaryUpload } from "./cloudinary.config";

const buildUploadParams = (originalName: string) => {
    const extension = originalName.split(".").pop()?.toLowerCase();

    const fileNameWithoutExtension = originalName
        .split(".")
        .slice(0, -1)
        .join(".")
        .toLowerCase()
        .replace(/\s+/g, "-")
        // eslint-disable-next-line no-useless-escape
        .replace(/[^a-z0-9\-]/g, "");

    const uniqueName =
        Math.random().toString(36).substring(2) +
        "-" +
        Date.now() +
        "-" +
        fileNameWithoutExtension;

    const folder = extension === "pdf" ? "pdfs" : "images";

    return {
        folder: `MediGo/${folder}`,
        public_id: uniqueName,
        resource_type: "auto" as const,
    };
};

const storage: StorageEngine = {
    _handleFile(_req, file, callback) {
        const uploadStream = cloudinaryUpload.uploader.upload_stream(
            buildUploadParams(file.originalname),
            (error, result) => {
                if (error || !result) {
                    return callback(error || new Error("Failed to upload file to Cloudinary"));
                }

                callback(null, {
                    path: result.secure_url,
                    filename: result.public_id,
                    size: result.bytes,
                });
            }
        );

        file.stream.on("error", callback);
        file.stream.pipe(uploadStream);
    },

    _removeFile(_req, file, callback) {
        if (!file.filename) {
            return callback(null);
        }

        cloudinaryUpload.uploader.destroy(file.filename, (error) => {
            callback(error || null);
        });
    },
};

export const multerUpload = multer({ storage });
