import { StatusCodes } from "http-status-codes";
import { Prisma } from "../../../generated/prisma/client";
import { Role } from "../../../generated/prisma/enums";
import { deleteFileFromCloudinary, uploadFileToCloudinary } from "../../config/cloudinary.config";
import AppError from "../../errorHelpers/AppError";
import { IRequestUser } from "../../interfaces/requestUser.interface";
import { prisma } from "../../lib/prisma";
import { sendEmail } from "../../utils/email";
import {
    ICreatePrescriptionPayload,
    IPrescriptionItemPayload,
    IUpdatePrescriptionPayload,
} from "./prescription.interface";
import { generatePrescriptionPDF } from "./prescription.utils";

const getDoctorByUser = async (user: IRequestUser) => {
    const doctor = await prisma.doctor.findFirst({
        where: {
            userId: user.userId,
            isDeleted: false,
        },
    });

    if (!doctor) {
        throw new AppError(StatusCodes.NOT_FOUND, "Doctor profile not found");
    }

    return doctor;
};

const getCustomerByUser = async (user: IRequestUser) => {
    const customer = await prisma.customer.findFirst({
        where: {
            userId: user.userId,
            isDeleted: false,
        },
    });

    if (!customer) {
        throw new AppError(StatusCodes.NOT_FOUND, "Customer profile not found");
    }

    return customer;
};

const formatItemsForPrisma = (items: IPrescriptionItemPayload[]) =>
    items.map((item) => ({
        medicineName: item.medicineName,
        dosage: item.dosage,
        frequency: item.frequency,
        duration: item.duration,
        ...(item.medicineId !== undefined ? { medicineId: item.medicineId } : {}),
        ...(item.instructions !== undefined ? { instructions: item.instructions } : {}),
    }));

const givePrescription = async (user: IRequestUser, payload: ICreatePrescriptionPayload) => {
    const doctorData = await getDoctorByUser(user);

    const appointmentData = await prisma.appointment.findUnique({
        where: { id: payload.appointmentId },
        include: {
            customer: true,
            doctor: {
                include: {
                    specialties: {
                        include: {
                            specialty: true,
                        },
                    },
                },
            },
            doctorSchedule: true,
        },
    });

    if (!appointmentData) {
        throw new AppError(StatusCodes.NOT_FOUND, "Appointment not found");
    }

    if (appointmentData.doctorId !== doctorData.id) {
        throw new AppError(
            StatusCodes.FORBIDDEN,
            "You can only give prescription for your own appointments"
        );
    }

    const isAlreadyPrescribed = await prisma.doctorPrescription.findUnique({
        where: { appointmentId: payload.appointmentId },
    });

    if (isAlreadyPrescribed) {
        throw new AppError(
            StatusCodes.CONFLICT,
            "You have already given a prescription for this appointment. You can update it instead."
        );
    }

    const followUpDate = payload.followUpDate ? new Date(payload.followUpDate) : null;

    const createData: Prisma.DoctorPrescriptionUncheckedCreateInput = {
        appointmentId: appointmentData.id,
        doctorId: appointmentData.doctorId,
        customerId: appointmentData.customerId,
        instructions: payload.instructions,
        followUpDate,
        ...(payload.diagnosis !== undefined ? { diagnosis: payload.diagnosis } : {}),
        ...(payload.notes !== undefined ? { notes: payload.notes } : {}),
        ...(payload.items && payload.items.length > 0
            ? { items: { create: formatItemsForPrisma(payload.items) } }
            : {}),
    };

    const createdPrescription = await prisma.doctorPrescription.create({
        data: createData,
        include: {
            customer: true,
            doctor: true,
            appointment: {
                include: {
                    doctorSchedule: true,
                },
            },
            items: true,
        },
    });

    const pdfItems: IPrescriptionItemPayload[] = createdPrescription.items.map((item) => ({
        medicineName: item.medicineName,
        dosage: item.dosage,
        frequency: item.frequency,
        duration: item.duration,
        ...(item.medicineId ? { medicineId: item.medicineId } : {}),
        ...(item.instructions ? { instructions: item.instructions } : {}),
    }));

    const fileName = `Prescription-${Date.now()}.pdf`;
    let pdfBuffer: Buffer | null = null;
    let pdfUrl: string | null = null;
    let result = createdPrescription;

    try {
        pdfBuffer = await generatePrescriptionPDF({
            doctorName: doctorData.name,
            doctorEmail: doctorData.email,
            customerName: appointmentData.customer.name,
            customerEmail: appointmentData.customer.email,
            appointmentDate: appointmentData.doctorSchedule.startDateTime,
            diagnosis: createdPrescription.diagnosis,
            instructions: createdPrescription.instructions,
            notes: createdPrescription.notes,
            followUpDate,
            prescriptionId: createdPrescription.id,
            createdAt: createdPrescription.createdAt,
            items: pdfItems,
        });

        const uploadedFile = await uploadFileToCloudinary(pdfBuffer, fileName);
        pdfUrl = uploadedFile.secure_url;

        result = await prisma.doctorPrescription.update({
            where: { id: createdPrescription.id },
            data: { pdfUrl },
            include: {
                customer: true,
                doctor: true,
                appointment: {
                    include: {
                        doctorSchedule: true,
                    },
                },
                items: true,
            },
        });
    } catch (error) {
        console.error(
            `Failed to generate/upload PDF for prescription ${createdPrescription.id}:`,
            error
        );
    }

    const specialization = appointmentData.doctor.specialties
        .map((s) => s.specialty.title)
        .join(", ");

    void sendEmail({
        to: appointmentData.customer.email,
        subject: `You have received a new prescription from Dr. ${appointmentData.doctor.name}`,
        templateName: "prescription",
        templateData: {
            doctorName: appointmentData.doctor.name,
            customerName: appointmentData.customer.name,
            specialization,
            appointmentDate: new Date(
                appointmentData.doctorSchedule.startDateTime
            ).toLocaleString(),
            issuedDate: new Date(createdPrescription.createdAt).toLocaleDateString(),
            prescriptionId: createdPrescription.id,
            diagnosis: createdPrescription.diagnosis,
            instructions: createdPrescription.instructions,
            followUpDate: followUpDate ? followUpDate.toLocaleDateString() : null,
            pdfUrl,
        },
        ...(pdfBuffer
            ? {
                  attachments: [
                      {
                          filename: fileName,
                          content: pdfBuffer,
                          contentType: "application/pdf",
                      },
                  ],
              }
            : {}),
    }).catch((error) => {
        console.error("Failed to send email notification for prescription:", error);
    });

    return result;
};

const myPrescriptions = async (user: IRequestUser) => {
    if (user.role === Role.DOCTOR) {
        const doctorData = await getDoctorByUser(user);
        return await prisma.doctorPrescription.findMany({
            where: { doctorId: doctorData.id },
            include: {
                customer: true,
                doctor: true,
                appointment: {
                    include: { doctorSchedule: true },
                },
                items: true,
            },
            orderBy: { createdAt: "desc" },
        });
    }

    if (user.role === Role.CUSTOMER) {
        const customerData = await getCustomerByUser(user);
        return await prisma.doctorPrescription.findMany({
            where: { customerId: customerData.id },
            include: {
                customer: true,
                doctor: true,
                appointment: {
                    include: { doctorSchedule: true },
                },
                items: true,
            },
            orderBy: { createdAt: "desc" },
        });
    }

    throw new AppError(
        StatusCodes.FORBIDDEN,
        "Only customers and doctors can view their prescriptions"
    );
};

const getAllPrescriptions = async () => {
    return await prisma.doctorPrescription.findMany({
        include: {
            customer: true,
            doctor: true,
            appointment: {
                include: { doctorSchedule: true },
            },
            items: true,
        },
        orderBy: { createdAt: "desc" },
    });
};

const updatePrescription = async (
    user: IRequestUser,
    prescriptionId: string,
    payload: IUpdatePrescriptionPayload
) => {
    const doctorData = await getDoctorByUser(user);

    const prescriptionData = await prisma.doctorPrescription.findUnique({
        where: { id: prescriptionId },
        include: {
            doctor: {
                include: {
                    specialties: {
                        include: { specialty: true },
                    },
                },
            },
            customer: true,
            appointment: {
                include: {
                    doctorSchedule: true,
                },
            },
            items: true,
        },
    });

    if (!prescriptionData) {
        throw new AppError(StatusCodes.NOT_FOUND, "Prescription not found");
    }

    if (prescriptionData.doctorId !== doctorData.id) {
        throw new AppError(StatusCodes.FORBIDDEN, "This is not your prescription!");
    }

    const updatedDiagnosis =
        payload.diagnosis !== undefined ? payload.diagnosis : prescriptionData.diagnosis;
    const updatedInstructions =
        payload.instructions !== undefined
            ? payload.instructions
            : prescriptionData.instructions;
    const updatedNotes =
        payload.notes !== undefined ? payload.notes : prescriptionData.notes;
    const updatedFollowUpDate =
        payload.followUpDate !== undefined
            ? new Date(payload.followUpDate)
            : prescriptionData.followUpDate;

    const pdfItems: IPrescriptionItemPayload[] =
        payload.items !== undefined
            ? payload.items
            : prescriptionData.items.map((item) => ({
                medicineName: item.medicineName,
                dosage: item.dosage,
                frequency: item.frequency,
                duration: item.duration,
                ...(item.medicineId ? { medicineId: item.medicineId } : {}),
                ...(item.instructions ? { instructions: item.instructions } : {}),
            }));

    const pdfBuffer = await generatePrescriptionPDF({
        doctorName: prescriptionData.doctor.name,
        doctorEmail: prescriptionData.doctor.email,
        customerName: prescriptionData.customer.name,
        customerEmail: prescriptionData.customer.email,
        appointmentDate: prescriptionData.appointment.doctorSchedule.startDateTime,
        diagnosis: updatedDiagnosis,
        instructions: updatedInstructions,
        notes: updatedNotes,
        followUpDate: updatedFollowUpDate,
        prescriptionId: prescriptionData.id,
        createdAt: prescriptionData.createdAt,
        items: pdfItems,
    });

    const fileName = `prescription-updated-${Date.now()}.pdf`;
    const uploadedFile = await uploadFileToCloudinary(pdfBuffer, fileName);
    const newPdfUrl = uploadedFile.secure_url;

    const oldPdfUrl = prescriptionData.pdfUrl;

    const result = await prisma.$transaction(async (tx) => {
        if (payload.items !== undefined) {
            await tx.doctorPrescriptionItem.deleteMany({
                where: { doctorPrescriptionId: prescriptionId },
            });
        }

        return await tx.doctorPrescription.update({
            where: { id: prescriptionId },
            data: {
                diagnosis: updatedDiagnosis,
                instructions: updatedInstructions,
                notes: updatedNotes,
                followUpDate: updatedFollowUpDate,
                pdfUrl: newPdfUrl,
                ...(payload.items !== undefined && payload.items.length > 0
                    ? { items: { create: formatItemsForPrisma(payload.items) } }
                    : {}),
            },
            include: {
                customer: true,
                doctor: true,
                appointment: {
                    include: {
                        doctorSchedule: true,
                    },
                },
                items: true,
            },
        });
    });

    if (oldPdfUrl) {
        try {
            await deleteFileFromCloudinary(oldPdfUrl);
        } catch (deleteError) {
            console.error("Failed to delete old PDF from Cloudinary:", deleteError);
        }
    }

    try {
        const specialization = prescriptionData.doctor.specialties
            .map((s) => s.specialty.title)
            .join(", ");

        await sendEmail({
            to: result.customer.email,
            subject: `Your Prescription has been Updated by Dr. ${result.doctor.name}`,
            templateName: "prescription",
            templateData: {
                customerName: result.customer.name,
                doctorName: result.doctor.name,
                specialization,
                prescriptionId: result.id,
                appointmentDate: new Date(
                    result.appointment.doctorSchedule.startDateTime
                ).toLocaleString(),
                issuedDate: new Date(result.createdAt).toLocaleDateString(),
                diagnosis: result.diagnosis,
                followUpDate: result.followUpDate
                    ? new Date(result.followUpDate).toLocaleDateString()
                    : null,
                instructions: result.instructions,
                pdfUrl: newPdfUrl,
            },
            attachments: [
                {
                    filename: `Prescription-${result.id}.pdf`,
                    content: pdfBuffer,
                    contentType: "application/pdf",
                },
            ],
        });
    } catch (emailError) {
        console.error("Failed to send updated prescription email:", emailError);
    }

    return result;
};

const deletePrescription = async (user: IRequestUser, prescriptionId: string): Promise<void> => {
    const doctorData = await getDoctorByUser(user);

    const prescriptionData = await prisma.doctorPrescription.findUnique({
        where: { id: prescriptionId },
    });

    if (!prescriptionData) {
        throw new AppError(StatusCodes.NOT_FOUND, "Prescription not found");
    }

    if (prescriptionData.doctorId !== doctorData.id) {
        throw new AppError(StatusCodes.FORBIDDEN, "This is not your prescription!");
    }

    await prisma.doctorPrescription.delete({
        where: { id: prescriptionId },
    });

    if (prescriptionData.pdfUrl) {
        try {
            await deleteFileFromCloudinary(prescriptionData.pdfUrl);
        } catch (deleteError) {
            console.error("Failed to delete PDF from Cloudinary:", deleteError);
        }
    }
};

export const PrescriptionService = {
    givePrescription,
    myPrescriptions,
    getAllPrescriptions,
    updatePrescription,
    deletePrescription,
};
