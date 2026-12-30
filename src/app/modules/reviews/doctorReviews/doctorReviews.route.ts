import express from 'express';
import { DoctorReviewController } from './doctorReviews.controller';
import { DoctorReviewValidation } from './doctorReviews.validation';
import { Role } from '../../../../generated/prisma/enums';
import { checkAuth } from '../../../middlewares/checkAuth';
import { validateRequest } from '../../../middlewares/validateRequest';

const router = express.Router();

router.get('/', DoctorReviewController.getAllDoctorReviews);

router.post(
    '/',
    checkAuth(Role.CUSTOMER),
    validateRequest(DoctorReviewValidation.createReviewZodSchema),
    DoctorReviewController.giveDoctorReview
);

router.get('/my-reviews', checkAuth(Role.CUSTOMER, Role.DOCTOR), DoctorReviewController.myDoctorReviews);

router.patch('/:id', checkAuth(Role.CUSTOMER), validateRequest(DoctorReviewValidation.updateReviewZodSchema), DoctorReviewController.updateDoctorReview);

router.delete('/:id', checkAuth(Role.CUSTOMER), DoctorReviewController.deleteDoctorReview);




export const DoctorReviewsRoutes = router;