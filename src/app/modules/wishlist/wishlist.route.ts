import express, { Router } from "express";
import auth from "../../app/middlewares/auth";
import { Role } from "../../generated/prisma/enums";
import { wishlistController } from "./wishlist.controller";

const router = express.Router();

router.use(auth(Role.CUSTOMER));

router.post("/", wishlistController.addToWishlist);
router.delete("/:medicineId", wishlistController.removeFromWishlist);
router.get("/", wishlistController.getWishlist);
router.get("/check/:medicineId", wishlistController.checkInWishlist);

export const wishlistRouter: Router = router;