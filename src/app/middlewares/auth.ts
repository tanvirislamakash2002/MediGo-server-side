
import { NextFunction, Request, Response } from 'express';
import { fromNodeHeaders } from 'better-auth/node';
import { Role } from '../../generated/prisma/enums';

declare module 'express-serve-static-core' {
    interface Request {
        user?: {
            userId: string;
            email: string;
            name: string;
            role: Role;
            emailVerified: boolean;
        };
    }
}

let betterAuth: typeof import("../lib/auth.js").auth | undefined;
const loadAuth = async () => {
    if (!betterAuth) {
        const authModule = await import("../lib/auth.js");
        betterAuth = await authModule.auth;
    }
    return betterAuth;
};

const auth = (...roles: Role[]) => {
    return async (req: Request, res: Response, next: NextFunction) => {
        try {

            const authInstance = await loadAuth();
            // get user session
            const session = await authInstance.api.getSession({
                headers: fromNodeHeaders(req.headers)
            });
            if (!session) {
                return res.status(401).json({
                    success: false,
                    message: "You are not authorized!"
                })
            }
            // if (!session.user.emailVerified) {
            //     return res.status(403).json({
            //         success: false,
            //         message: "Email Verification required. Please verify your email!"
            //     })
            // }
            req.user = {
                userId: session.user.id,
                email: session.user.email,
                name: session.user.name,
                role: session.user.role as Role,
                emailVerified: session.user.emailVerified
            }
            if (roles.length && !roles.includes(req.user.role as Role)) {
                return res.status(403).json({
                    success: false,
                    message: "Forbidden! You don't have permission to access this resources"
                })
            }
            next()
        } catch (error) {
            next(error)
        }
    }
}

export default auth;