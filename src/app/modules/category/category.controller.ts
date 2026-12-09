import { NextFunction, Request, Response } from "express";
import { categoryService } from "./category.service";
import { catchAsync } from "../../shared/catchAsync";
import { sendResponse } from "../../shared/sendResponse";

const createCategory = catchAsync(
    async (req: Request, res: Response) => {
        const payload = {
            ...req.body,
            // icon : req.file?.path
        };
        const result = await categoryService.createCategory(payload);
        sendResponse(res, {
            httpStatusCode: 201,
            success: true,
            message: 'Category created successfully',
            data: result
        });
    }
)

const getAllCategories = catchAsync(
    async (req: Request, res: Response) => {
        const search = req.query.search as string;
        const sort = req.query.sort as string;
        const page = req.query.page ? parseInt(req.query.page as string) : 1;
        const limit = req.query.limit ? parseInt(req.query.limit as string) : 10;

        const result = await categoryService.getAllCategories({
            search,
            sort,
            page,
            limit
        });

        sendResponse(res, {
            httpStatusCode: 200,
            success: true,
            message: 'All Category fetched successfully',
            data: result
        });
    }
)

const getCategoryById = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { categoryId } = req.params;
        if (!categoryId) {
            return res.status(400).json({
                success: false,
                message: "Category ID is required"
            });
        }
        const result = await categoryService.getCategoryById(categoryId as string);
        res.status(200).json(result);
    } catch (error) {
        next(error);
    }
};

const updateCategory = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { categoryId } = req.params;
        if (!categoryId) {
            return res.status(400).json({
                success: false,
                message: "Category ID is required"
            });
        }
        const result = await categoryService.updateCategory(categoryId as string, req.body);
        res.status(200).json(result);
    } catch (error) {
        next(error);
    }
};

const deleteCategory = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { categoryId } = req.params;

        if (!categoryId) {
            return res.status(400).json({
                success: false,
                message: "Category ID is required"
            });
        }

        const result = await categoryService.deleteCategory(categoryId as string);

        if (result.success) {
            return res.status(200).json(result);
        } else {
            return res.status(400).json(result);
        }
    } catch (error) {
        next(error);
    }
};

// Add to exports
export const categoryController = {
    createCategory,
    getAllCategories,
    getCategoryById,
    updateCategory,
    deleteCategory
};