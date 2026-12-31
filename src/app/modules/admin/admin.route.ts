import { Router } from "express";
import { Role } from "../../../generated/prisma/enums";
import { checkAuth } from "../../middlewares/checkAuth";
import { validateRequest } from "../../middlewares/validateRequest";
import { AdminController } from "./admin.controller";
import {
    changeUserRoleZodSchema,
    changeUserStatusZodSchema,
    updateAdminZodSchema,
} from "./admin.validation";

const router = Router();

router.get("/", checkAuth(Role.ADMIN, Role.SUPER_ADMIN), AdminController.getAllAdmins);

// Static PATCH routes must be registered before "/:id" to avoid route shadowing
router.patch(
    "/change-user-status",
    checkAuth(Role.SUPER_ADMIN, Role.ADMIN),
    validateRequest(changeUserStatusZodSchema),
    AdminController.changeUserStatus
);

router.patch(
    "/change-user-role",
    checkAuth(Role.SUPER_ADMIN),
    validateRequest(changeUserRoleZodSchema),
    AdminController.changeUserRole
);

router.get("/:id", checkAuth(Role.ADMIN, Role.SUPER_ADMIN), AdminController.getAdminById);

router.patch(
    "/:id",
    checkAuth(Role.SUPER_ADMIN),
    validateRequest(updateAdminZodSchema),
    AdminController.updateAdmin
);

router.delete("/:id", checkAuth(Role.SUPER_ADMIN), AdminController.deleteAdmin);

export const AdminRoutes = router;
