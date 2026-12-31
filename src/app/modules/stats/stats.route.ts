import express from "express";
import { Role } from "../../../generated/prisma/enums";
import { checkAuth } from "../../middlewares/checkAuth";
import { StatsController } from "./stats.controller";

const router = express.Router();

router.get(
    "/",
    checkAuth(Role.SUPER_ADMIN, Role.ADMIN, Role.DOCTOR, Role.CUSTOMER, Role.SELLER),
    StatsController.getDashboardStatsData
);

export const StatsRoutes = router;