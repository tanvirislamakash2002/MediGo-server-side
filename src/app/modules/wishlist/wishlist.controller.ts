import { NextFunction, Request, Response } from "express";
import { wishlistService } from "./wishlist.service";

const addToWishlist = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user = req.user;
        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized"
            });
        }

        const { medicineId } = req.body;
        if (!medicineId) {
            return res.status(400).json({
                success: false,
                message: "Medicine ID is required"
            });
        }

        const result = await wishlistService.addToWishlist(user.id, medicineId);

        if (result.success) {
            return res.status(200).json(result);
        } else {
            return res.status(400).json(result);
        }
    } catch (error) {
        next(error);
    }
};

const removeFromWishlist = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user = req.user;
        const { medicineId } = req.params;

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized"
            });
        }

        if (!medicineId) {
            return res.status(400).json({
                success: false,
                message: "Medicine ID is required"
            });
        }

        const result = await wishlistService.removeFromWishlist(user.id, medicineId as string);

        if (result.success) {
            return res.status(200).json(result);
        } else {
            return res.status(404).json(result);
        }
    } catch (error) {
        next(error);
    }
};

const getWishlist = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user = req.user;
        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized"
            });
        }

        const page = req.query.page ? parseInt(req.query.page as string) : 1;
        const limit = req.query.limit ? parseInt(req.query.limit as string) : 10;

        const result = await wishlistService.getWishlist(user.id, page, limit);
        res.status(200).json(result);
    } catch (error) {
        next(error);
    }
};

const checkInWishlist = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user = req.user;
        const { medicineId } = req.params;

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized"
            });
        }

        if (!medicineId) {
            return res.status(400).json({
                success: false,
                message: "Medicine ID is required"
            });
        }

        const result = await wishlistService.checkInWishlist(user.id, medicineId as string);
        res.status(200).json(result);
    } catch (error) {
        next(error);
    }
};

export const wishlistController = {
    addToWishlist,
    removeFromWishlist,
    getWishlist,
    checkInWishlist
};