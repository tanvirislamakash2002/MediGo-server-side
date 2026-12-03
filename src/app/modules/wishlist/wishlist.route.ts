import express, { Router } from "express";
import { wishlistController } from "./wishlist.controller";
import auth from "../../middlewares/auth";
import { Role } from "../../../generated/prisma/enums";

const router = express.Router();

router.use(auth(Role.CUSTOMER));

router.post("/", wishlistController.addToWishlist);
router.delete("/:medicineId", wishlistController.removeFromWishlist);
router.get("/", wishlistController.getWishlist);
router.get("/check/:medicineId", wishlistController.checkInWishlist);

export const wishlistRouter: Router = router;