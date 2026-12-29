/* eslint-disable @typescript-eslint/no-unused-vars */
import { NextFunction, Request, Response } from "express";
import z from "zod";
import { Prisma } from "../../generated/prisma/client";
import { envVars } from "../config/env";
import AppError from "../errorHelpers/AppError";
import { handlePrismaClientKnownRequestError, handlePrismaClientUnknownError, handlePrismaClientValidationError, handlerPrismaClientInitializationError, handlerPrismaClientRustPanicError } from "../errorHelpers/handlePrismaErrors";
import { handleZodError } from "../errorHelpers/handleZodError";
import { TErrorResponse, TErrorSources } from "../interfaces/error.interface";
import { deleteUploadedFilesFromGlobalErrorHandler } from "../utils/deleteUploadedFilesFromGlobalErrorHandler";
import { StatusCodes } from "http-status-codes";



// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const globalErrorHandler = async (err: any, req: Request, res: Response, next: NextFunction) => {
    if (envVars.NODE_ENV === 'development') {
        console.log("Error from Global Error Handler", err);
    }

    // if(req.file){
    //     await deleteFileFromCloudinary(req.file.path)
    // }

    // if(req.files && Array.isArray(req.files) && req.files.length > 0){
    //     const imageUrls = req.files.map((file) => file.path);
    //     await Promise.all(imageUrls.map(url => deleteFileFromCloudinary(url))); 
    // }
    await deleteUploadedFilesFromGlobalErrorHandler(req);

    let errorSources: TErrorSources[] = []
    let statusCode: number = StatusCodes.INTERNAL_SERVER_ERROR;
    let message: string = 'Internal Server Error';
    let stack: string | undefined = undefined;

    //Zod Error Pattern
    /*
     error.issues; 
    /* [
      {
        expected: 'string',
        code: 'invalid_type',
        path: [ 'username' , 'password' ], => username password
        message: 'Invalid input: expected string'
      },
      {
        expected: 'number',
        code: 'invalid_type',
        path: [ 'xp' ],
        message: 'Invalid input: expected number'
      }
    ] 
    */
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
        const simplifiedError = handlePrismaClientKnownRequestError(err);
        statusCode = simplifiedError.statusCode as number
        message = simplifiedError.message
        errorSources = [...simplifiedError.errorSources]
        stack = err.stack;
    } else if (err instanceof Prisma.PrismaClientUnknownRequestError) {
        const simplifiedError = handlePrismaClientUnknownError(err);
        statusCode = simplifiedError.statusCode as number
        message = simplifiedError.message
        errorSources = [...simplifiedError.errorSources]
        stack = err.stack;
    } else if (err instanceof Prisma.PrismaClientValidationError) {
        const simplifiedError = handlePrismaClientValidationError(err)
        statusCode = simplifiedError.statusCode as number
        message = simplifiedError.message
        errorSources = [...simplifiedError.errorSources]
        stack = err.stack;
    } else if (err instanceof Prisma.PrismaClientRustPanicError) {
        const simplifiedError = handlerPrismaClientRustPanicError();
        statusCode = simplifiedError.statusCode as number
        message = simplifiedError.message
        errorSources = [...simplifiedError.errorSources]
        stack = err.stack;
    } else if (err instanceof Prisma.PrismaClientInitializationError) {
        const simplifiedError = handlerPrismaClientInitializationError(err);
        statusCode = simplifiedError.statusCode as number
        message = simplifiedError.message
        errorSources = [...simplifiedError.errorSources]
        stack = err.stack;
    } else if (err instanceof z.ZodError) {
        const simplifiedError = handleZodError(err);
        statusCode = simplifiedError.statusCode as number
        message = simplifiedError.message
        errorSources = [...simplifiedError.errorSources]
        stack = err.stack;

    } else if (err instanceof AppError) {
        statusCode = err.statusCode;
        message = err.message;
        stack = err.stack;
        errorSources = [
            {
                path: '',
                message: err.message
            }
        ]
    }
    else if (err instanceof Error) {
        statusCode = StatusCodes.INTERNAL_SERVER_ERROR;
        message = err.message
        stack = err.stack;
        errorSources = [
            {
                path: '',
                message: err.message
            }
        ]
    }


    const errorResponse: TErrorResponse = {
        success: false,
        message: message,
        errorSources,
        error: envVars.NODE_ENV === 'development' ? err : undefined,
        stack: envVars.NODE_ENV === 'development' ? stack : undefined,
    }

    res.status(statusCode).json(errorResponse);
}

// function errorHandler(
//     err: unknown,
//     req: Request,
//     res: Response,
//     next: NextFunction
// ) {
//     void next;

//     let statusCode = 500;
//     let errorMessage = "Internal Server Error";
//     const errorDetails = err;

//     // PrismaClientValidationError
//     if (err instanceof Prisma.PrismaClientValidationError) {
//         statusCode = 400;
//         errorMessage = "You provide incorrect field type or missing fields!"
//     }
//     // PrismaClientKnownRequestError
//     else if (err instanceof Prisma.PrismaClientKnownRequestError) {
//         if (err.code === "P2025") {
//             statusCode = 400;
//             errorMessage = "An operation failed because it depends on one or more records that were required but not found."
//         }
//         else if (err.code === "P2002") {
//             statusCode = 400;
//             errorMessage = "Duplicate key error"
//         }
//         else if (err.code === "P2003") {
//             statusCode = 400;
//             errorMessage = "Foreign key constraint failed"
//         }
//     }
//     // PrismaClientUnknownRequestError
//     else if (err instanceof Prisma.PrismaClientUnknownRequestError) {
//         statusCode = 500;
//         errorMessage = "Error occurred during query execution"
//     }
//     // PrismaClientRustPanicError
//     else if (err instanceof Prisma.PrismaClientRustPanicError) {
//         statusCode = 500;
//         errorMessage = "Prisma internal issue"
//     }
//     // PrismaClientInitializationError
//     else if (err instanceof Prisma.PrismaClientInitializationError) {
//         if (err.errorCode === "P1000") {
//             statusCode = 401;
//             errorMessage = "Authentication failed. Please check your credential!"
//         }
//         if (err.errorCode === "P1001") {
//             statusCode = 400;
//             errorMessage = "Can't reach database server!"
//         }
//     }

//     res.status(statusCode)
//     res.json({
//         message: errorMessage,
//         error: errorDetails
//     })
// }

// export default errorHandler;