import { Router } from "express";
import { Role } from "../../../generated/prisma/enums";
import { multerUpload } from "../../config/multer.config";
import { CustomerController } from "./customer.controller";
import { updateMyCustomerProfileMiddleware } from "./customer.middlewares";
import { CustomerValidation } from "./customer.validation";
import { checkAuth } from "../../middlewares/checkAuth";
import { validateRequest } from "../../middlewares/validateRequest";

const router = Router();

router.patch("/update-my-profile",
    checkAuth(Role.CUSTOMER),
    multerUpload.fields([
        { name: "profilePhoto", maxCount: 1 },
        { name: "medicalReports", maxCount: 5 }
    ]),
    updateMyCustomerProfileMiddleware,
    validateRequest(CustomerValidation.updateCustomerProfileZodSchema),
    CustomerController.updateMyProfile
)

export const CustomerRoutes = router;