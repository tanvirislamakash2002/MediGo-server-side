import { Router } from "express";
import { Role } from "../../../generated/prisma/enums";
import { checkAuth } from "../../middlewares/checkAuth";
import { validateRequest } from "../../middlewares/validateRequest";
import { AppointmentController } from "./appointment.controller";
import { AppointmentValidation } from "./appointment.validation";

const router = Router();

router.post(
    "/book-appointment",
    checkAuth(Role.CUSTOMER),
    validateRequest(AppointmentValidation.bookAppointmentZodSchema),
    AppointmentController.bookAppointment
);

router.post(
    "/book-appointment-with-pay-later",
    checkAuth(Role.CUSTOMER),
    validateRequest(AppointmentValidation.bookAppointmentZodSchema),
    AppointmentController.bookAppointmentWithPayLater
);

router.get(
    "/my-appointments",
    checkAuth(Role.CUSTOMER, Role.DOCTOR),
    AppointmentController.getMyAppointments
);

router.get(
    "/my-single-appointment/:id",
    checkAuth(Role.CUSTOMER, Role.DOCTOR),
    AppointmentController.getMySingleAppointment
);

router.get(
    "/all-appointments",
    checkAuth(Role.ADMIN, Role.SUPER_ADMIN),
    AppointmentController.getAllAppointments
);

router.patch(
    "/change-appointment-status/:id",
    checkAuth(Role.CUSTOMER, Role.DOCTOR, Role.ADMIN, Role.SUPER_ADMIN),
    validateRequest(AppointmentValidation.changeAppointmentStatusZodSchema),
    AppointmentController.changeAppointmentStatus
);

router.post(
    "/initiate-payment/:id",
    checkAuth(Role.CUSTOMER),
    AppointmentController.initiatePayment
);

export const AppointmentRoutes = router;
