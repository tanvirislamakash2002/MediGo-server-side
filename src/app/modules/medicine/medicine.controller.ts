import { NextFunction, Request, Response } from "express";
import { medicineService } from "./medicine.service";
import paginationSortingHelper from "../../app/helpers/paginationSortingHelper";

const createMedicine = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user = req.user
        if (!user) {
            return res.status(400).json({
                error: "Unauthorized"
            })
        }

        const result = await medicineService.createMedicine(req.body, user.id as string)
        res.status(201).json(result)
    } catch (error) {
        next(error)
    }
}

const getAllMedicine = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { search } = req.query;
        const searchString = typeof search === 'string' ? search : undefined;

        const categoryId = req.query.categoryId as string | undefined;
        const categoryName = req.query.categoryName as string | undefined;
        const categoryIds = req.query.categoryIds
            ? (req.query.categoryIds as string).split(',')
            : undefined;

        const minPrice = req.query.minPrice ? Number(req.query.minPrice) : undefined;
        const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : undefined;

        const manufacturer = req.query.manufacturer as string | undefined;
        const manufacturerList = req.query.manufacturerList
            ? (req.query.manufacturerList as string).split(',')
            : undefined;

        const requiresPrescription = req.query.requiresPrescription
            ? req.query.requiresPrescription === 'true'
                ? true
                : req.query.requiresPrescription === 'false'
                    ? false
                    : undefined
            : undefined;

        const inStock = req.query.inStock === 'true';

        const sellerId = req.query.sellerId as string | undefined;

        const {
            page,
            limit,
            skip,
            sortBy,
            sortOrder
        } = paginationSortingHelper(req.query);

        const result = await medicineService.getAllMedicine({
            search: searchString,
            categoryId,
            categoryName,
            categoryIds,
            minPrice,
            maxPrice,
            manufacturer,
            manufacturerList,
            requiresPrescription,
            inStock,
            sellerId,
            page,
            limit,
            skip,
            sortBy,
            sortOrder
        });

        res.status(200).json(result);
    } catch (error) {
        next(error);
    }
};

const getMedicineById = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { medicineId } = req.params;
        const user = req.user; // Get authenticated user from auth middleware

        if (!medicineId) {
            return res.status(400).json({
                success: false,
                message: "Medicine ID is required"
            });
        }

        // Pass userId if authenticated, otherwise undefined
        const result = await medicineService.getMedicineById(medicineId as string, user?.id);

        if (result.success) {
            return res.status(200).json(result);
        } else {
            return res.status(404).json(result);
        }
    } catch (error) {
        next(error);
    }
};

const getMyMedicine = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user = req.user;
        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized"
            });
        }

        // Extract query parameters
        const {
            search,
            categoryId,
            minPrice,
            maxPrice,
            inStock,
            requiresPrescription,
            sortBy,
            sortOrder,
            page,
            limit
        } = req.query;

        // Build params object conditionally (only include defined values)
        const params: {
            search?: string;
            categoryId?: string;
            minPrice?: number;
            maxPrice?: number;
            inStock?: boolean;
            requiresPrescription?: boolean;
            sortBy?: string;
            sortOrder?: "asc" | "desc";
            page?: number;
            limit?: number;
        } = {};

        if (search) params.search = search as string;
        if (categoryId) params.categoryId = categoryId as string;
        if (minPrice) params.minPrice = parseFloat(minPrice as string);
        if (maxPrice) params.maxPrice = parseFloat(maxPrice as string);
        if (inStock === "true") params.inStock = true;
        if (inStock === "false") params.inStock = false;
        if (requiresPrescription === "true") params.requiresPrescription = true;
        if (requiresPrescription === "false") params.requiresPrescription = false;
        if (sortBy) params.sortBy = sortBy as string;
        if (sortOrder) params.sortOrder = sortOrder as "asc" | "desc";
        if (page) params.page = parseInt(page as string);
        if (limit) params.limit = parseInt(limit as string);

        const result = await medicineService.getMyMedicine(user.id, params);

        if (result.success) {
            return res.status(200).json(result);
        } else {
            return res.status(400).json(result);
        }
    } catch (error) {
        next(error);
    }
};

const deleteMedicine = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user = req.user;
        const { medicineId } = req.params;

        // Check if user is authenticated
        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized"
            });
        }

        // Check if medicineId is provided
        if (!medicineId) {
            return res.status(400).json({
                success: false,
                message: "Medicine ID is required"
            });
        }

        const result = await medicineService.deleteMedicine(medicineId as string, user.id as string);

        if (result.success) {
            return res.status(200).json(result);
        } else {
            return res.status(400).json(result);
        }
    } catch (error) {
        next(error);
    }
};

const updateMedicine = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user = req.user;
        const { medicineId } = req.params;
        const payload = req.body;

        // Check if user is authenticated
        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized"
            });
        }

        // Check if medicineId is provided
        if (!medicineId) {
            return res.status(400).json({
                success: false,
                message: "Medicine ID is required"
            });
        }

        // Check if there's at least one field to update
        if (Object.keys(payload).length === 0) {
            return res.status(400).json({
                success: false,
                message: "At least one field is required to update"
            });
        }

        const result = await medicineService.updateMedicine(
            medicineId as string,
            user.id as string,
            payload
        );

        if (result.success) {
            return res.status(200).json(result);
        } else {
            return res.status(400).json(result);
        }
    } catch (error) {
        next(error);
    }
};

const getPriceRange = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const result = await medicineService.getPriceRange();

        res.status(200).json({
            success: true,
            data: result
        });
    } catch (error) {
        next(error);
    }
};

const getManufacturers = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const result = await medicineService.getManufacturers();

        res.status(200).json({
            success: true,
            data: result
        });
    } catch (error) {
        next(error);
    }
};

export const medicineController = {
    createMedicine,
    getAllMedicine,
    getMedicineById,
    getMyMedicine,
    deleteMedicine,
    updateMedicine,
    getPriceRange,
    getManufacturers
}