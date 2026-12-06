import express, { Router } from "express";
import { UserController } from "./user.controller";
import auth from "../../middlewares/auth";
import { Role } from "../../../generated/prisma/enums";
import { validateRequest } from "../../middlewares/validateRequest";
import { createDoctorZodSchema } from "./user.validation";

const router = express.Router();

// All user management routes require admin authentication
// router.use(auth(Role.ADMIN));
router.post("/create-doctor",
    validateRequest(createDoctorZodSchema),
    UserController.createDoctor);


router.post("/create-admin",
    // checkAuth(Role.SUPER_ADMIN, Role.ADMIN),
    UserController.createAdmin);

router.get("/", UserController.getAllUsers);
router.get("/:userId", UserController.getUserById);
router.post("/:userId/ban", UserController.banUser);
router.post("/:userId/unban", UserController.unbanUser);
router.patch("/:userId/role", UserController.changeUserRole);
router.post("/:userId/verify", UserController.verifyUserEmail);
router.delete("/:userId", UserController.deleteUser);

export const UserRoutes: Router = router;