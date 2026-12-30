import { Router } from "express";
import { Role } from "../../../../generated/prisma/enums";
import { checkAuth } from "../../../middlewares/checkAuth";
import { validateRequest } from "../../../middlewares/validateRequest";
import { DoctorProfileController } from "./doctor-profile.controller";
import { DoctorProfileValidation } from "./doctor-profile.validation";

const router = Router();

router.use(checkAuth(Role.DOCTOR));

router.get("/", DoctorProfileController.getProfile);
router.patch(
    "/",
    validateRequest(DoctorProfileValidation.updateDoctorProfileZodSchema),
    DoctorProfileController.updateProfile
);

router.get("/sessions", DoctorProfileController.getActiveSessions);
router.delete("/sessions/:sessionId", DoctorProfileController.terminateSession);
router.post("/sessions/logout-all", DoctorProfileController.logoutOtherSessions);

export const DoctorProfileRoutes: Router = router;
