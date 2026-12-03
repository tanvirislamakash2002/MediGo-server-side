import { prisma } from "../../app/lib/prisma";
import { Category, Prisma } from "../../generated/prisma/client";

const createCategory = async (data: Omit<Category, "id" | "createdAt" | "updatedAt">) => {
    const result = await prisma.category.create({
        data
    });
    return result;
};

const getAllCategories = async (params?: {
    search?: string;
    sort?: string;
    page?: number;
    limit?: number;
}) => {
    const page = params?.page || 1;
    const limit = params?.limit || 10;
    const skip = (page - 1) * limit;

    // Build where conditions for search
    const where: Prisma.CategoryWhereInput = {};
    if (params?.search) {
        where.OR = [
            { name: { contains: params.search, mode: "insensitive" } },
            { description: { contains: params.search, mode: "insensitive" } }
        ];
    }

    // Build orderBy for sorting
    let orderBy: Prisma.CategoryOrderByWithRelationInput = {};
    const sort = params?.sort || "newest";

    switch (sort) {
        case "name":
            orderBy = { name: "asc" };
            break;
        case "name_desc":
            orderBy = { name: "desc" };
            break;
        case "newest":
            orderBy = { createdAt: "desc" };
            break;
        case "oldest":
            orderBy = { createdAt: "asc" };
            break;
        case "products":
            // Will handle after fetching
            break;
        default:
            orderBy = { name: "asc" };
    }

    // Get categories with pagination
    const categories = await prisma.category.findMany({
        where,
        orderBy: sort === "products" ? undefined : orderBy,
        skip,
        take: limit,
    });

    // Get product counts for each category
    const categoriesWithCount = await Promise.all(
        categories.map(async (category) => {
            const productCount = await prisma.medicine.count({
                where: { categoryId: category.id }
            });
            return {
                ...category,
                productCount
            };
        })
    );

    // Sort by product count if needed
    let sortedCategories = categoriesWithCount;
    if (sort === "products") {
        sortedCategories = categoriesWithCount.sort((a, b) => b.productCount - a.productCount);
    }

    // Get total count for pagination
    const total = await prisma.category.count({ where });

    return {
        success: true,
        data: {
            categories: sortedCategories,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit)
            }
        }
    };
};

const getCategoryById = async (id: string) => {
    const result = await prisma.category.findUnique({
        where: { id }
    });
    return result;
};

const updateCategory = async (id: string, data: { name?: string; description?: string }) => {
    const result = await prisma.category.update({
        where: { id },
        data
    });
    return result;
};

const deleteCategory = async (id: string) => {
    try {
        // Check if category has products
        const productCount = await prisma.medicine.count({
            where: { categoryId: id }
        });

        if (productCount > 0) {
            return {
                success: false,
                message: `Cannot delete category with ${productCount} products. Reassign products first.`
            };
        }

        const deletedCategory = await prisma.category.delete({
            where: { id }
        });

        return {
            success: true,
            message: "Category deleted successfully",
            data: deletedCategory
        };
    } catch (error) {
        console.error("Delete category error:", error);
        return {
            success: false,
            message: "Failed to delete category. Please try again."
        };
    }
};

// Add to exports
export const categoryService = {
    createCategory,
    getAllCategories,
    getCategoryById,
    updateCategory,
    deleteCategory
};