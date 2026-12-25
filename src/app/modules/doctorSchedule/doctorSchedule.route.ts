import { Router } from "express";
import { Role } from "../../../generated/prisma/enums";
import { checkAuth } from "../../middlewares/checkAuth";
import { validateRequest } from "../../middlewares/validateRequest";
import { DoctorScheduleController } from "./doctorSchedule.controller";
import { DoctorScheduleValidation } from "./doctorSchedule.validation";

const router = Router();

router.post(
    "/create-my-doctor-schedule",
    checkAuth(Role.DOCTOR),
    validateRequest(DoctorScheduleValidation.createDoctorScheduleZodSchema),
    DoctorScheduleController.createMyDoctorSchedule
);

router.get(
    "/my-doctor-schedules",
    checkAuth(Role.DOCTOR),
    DoctorScheduleController.getMyDoctorSchedules
);

router.get(
    "/available/:doctorId",
    DoctorScheduleController.getAvailableDoctorSchedules
);

router.get(
    "/",
    checkAuth(Role.ADMIN, Role.SUPER_ADMIN),
    DoctorScheduleController.getAllDoctorSchedules
);

router.get(
    "/:id",
    checkAuth(Role.ADMIN, Role.SUPER_ADMIN, Role.DOCTOR, Role.CUSTOMER),
    DoctorScheduleController.getDoctorScheduleById
);

router.patch(
    "/update-my-doctor-schedule/:id",
    checkAuth(Role.DOCTOR),
    validateRequest(DoctorScheduleValidation.updateDoctorScheduleZodSchema),
    DoctorScheduleController.updateMyDoctorSchedule
);

router.delete(
    "/delete-my-doctor-schedule/:id",
    checkAuth(Role.DOCTOR),
    DoctorScheduleController.deleteMyDoctorSchedule
);

export const DoctorScheduleRoutes = router;
