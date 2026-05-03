// middlewares/optionalAuth.ts
import { NextFunction, Request, Response } from "express";
import { Role } from "../generated/prisma/enums.js";

let betterAuth: any;

const loadAuth = async () => {
    if (!betterAuth) {
        const authModule = await import("../lib/auth.js");
        betterAuth = await authModule.auth;
    }
    return betterAuth;
};

// This middleware attempts to authenticate but doesn't block unauthenticated users
const optionalAuth = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const authInstance = await loadAuth();
        
        const session = await authInstance.api.getSession({
            headers: req.headers as any
        });

        if (session && session.user) {
            req.user = {
                id: session.user.id,
                email: session.user.email,
                name: session.user.name,
                role: session.user.role as Role,
                emailVerified: session.user.emailVerified
            };
        }
        next();
    } catch (error) {
        // If authentication fails, just continue without user
        next();
    }
};

export default optionalAuth;