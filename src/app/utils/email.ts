/* eslint-disable @typescript-eslint/no-explicit-any */
import ejs from "ejs";
import nodemailer from "nodemailer";
import path from "path";
import { envVars } from "../config/env";
import AppError from "../errorHelpers/AppError";
import { StatusCodes } from "http-status-codes";

const smtpPort = Number(envVars.EMAIL_SENDER.SMTP_PORT);

const transporter = nodemailer.createTransport({
    host: envVars.EMAIL_SENDER.SMTP_HOST,
    secure: smtpPort === 465,
    auth: {
        user: envVars.EMAIL_SENDER.SMTP_USER,
        pass: envVars.EMAIL_SENDER.SMTP_PASS
    },
    port: smtpPort
})

interface SendEmailOptions {
    to: string;
    subject: string;
    templateName: string;
    templateData: Record<string, any>;
    from?: string | { name: string; address: string };
    text?: string;
    attachments?: {
        filename: string;
        content: Buffer | string;
        contentType: string;
    }[]
}

const formatFromAddress = (rawFrom: string) => {
    const trimmed = rawFrom.trim();
    if (trimmed.includes("<") && trimmed.includes(">")) {
        return trimmed;
    }
    return {
        name: "MediGo",
        address: trimmed,
    };
};

const stripHtmlToText = (html: string): string => {
    return html
        .replace(/<style[\s\S]*?<\/style>/gi, " ")
        .replace(/<script[\s\S]*?<\/script>/gi, " ")
        .replace(/<\/(p|div|tr|h[1-6]|li)>/gi, "\n")
        .replace(/<br\s*\/?>/gi, "\n")
        .replace(/<[^>]+>/g, " ")
        .replace(/&copy;/gi, "(c)")
        .replace(/&nbsp;/gi, " ")
        .replace(/[ \t]+/g, " ")
        .replace(/\n\s+/g, "\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
};

export const sendEmail = async ({ subject, templateData, templateName, to, from, text, attachments }: SendEmailOptions) => {


    try {
        const templatePath = path.resolve(process.cwd(), `src/app/templates/${templateName}.ejs`);

        const html = await ejs.renderFile(templatePath, templateData);
        const plainText = text || stripHtmlToText(html);
        const senderFrom = from ?? formatFromAddress(envVars.EMAIL_SENDER.SMTP_FROM);

        const info = await transporter.sendMail({
            from: senderFrom,
            to: to,
            subject: subject,
            text: plainText,
            html: html,
            attachments: attachments?.map((attachment) => ({
                filename: attachment.filename,
                content: attachment.content,
                contentType: attachment.contentType,
            }))
        })

        console.log(`Email sent to ${to} : ${info.messageId}`);
    } catch (error: any) {
        console.log("Email Sending Error", error.message);
        throw new AppError(StatusCodes.INTERNAL_SERVER_ERROR, "Failed to send email");
    }
}