import express from 'express';
import { ReviewController } from './doctorReviews.controller';
import { ReviewValidation } from './doctorReviews.validation';
import { Role } from '../../../../generated/prisma/enums';
import { checkAuth } from '../../../middlewares/checkAuth';
import { validateRequest } from '../../../middlewares/validateRequest';

const router = express.Router();

router.get('/', ReviewController.getAllReviews);

router.post(
    '/',
    checkAuth(Role.CUSTOMER),
    validateRequest(ReviewValidation.createReviewZodSchema),
    ReviewController.giveReview
);

router.get('/my-reviews', checkAuth(Role.CUSTOMER, Role.DOCTOR), ReviewController.myReviews);

router.patch('/:id', checkAuth(Role.CUSTOMER), validateRequest(ReviewValidation.updateReviewZodSchema), ReviewController.updateReview);

router.delete('/:id', checkAuth(Role.CUSTOMER), ReviewController.deleteReview);




export const DoctorReviewsRoutes = router;