import PDFDocument from "pdfkit";
import { envVars } from "../../config/env";
import { PrescriptionData } from "./prescription.interface";

export const generatePrescriptionPDF = async (
    prescriptionData: PrescriptionData
): Promise<Buffer> => {
    return new Promise((resolve, reject) => {
        try {
            const doc = new PDFDocument({
                size: "A4",
                margin: 50,
            });

            const chunks: Buffer[] = [];

            doc.on("data", (chunk: Buffer) => {
                chunks.push(chunk);
            });

            doc.on("end", () => {
                resolve(Buffer.concat(chunks));
            });

            doc.on("error", (error: Error) => {
                reject(error);
            });

            // Title
            doc.fontSize(24).font("Helvetica-Bold").text("PRESCRIPTION", {
                align: "center",
            });

            doc.moveDown(0.5);
            doc.fontSize(11).font("Helvetica").text("MediGo Healthcare Services", {
                align: "center",
            });
            doc.fontSize(10).text("Your Health, Our Priority", { align: "center" });

            doc.moveDown(1);
            doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke();
            doc.moveDown(1);

            // Doctor Information
            doc.fontSize(11).font("Helvetica-Bold").text("Doctor Information");
            doc.fontSize(10)
                .font("Helvetica")
                .text(`Name: ${prescriptionData.doctorName}`)
                .text(`Email: ${prescriptionData.doctorEmail}`);

            doc.moveDown(0.8);

            // Customer Information
            doc.fontSize(11).font("Helvetica-Bold").text("Customer Information");
            doc.fontSize(10)
                .font("Helvetica")
                .text(`Name: ${prescriptionData.customerName}`)
                .text(`Email: ${prescriptionData.customerEmail}`);

            doc.moveDown(0.8);

            // Prescription Details
            doc.fontSize(11).font("Helvetica-Bold").text("Prescription Details");
            doc.fontSize(10)
                .font("Helvetica")
                .text(`Prescription ID: ${prescriptionData.prescriptionId}`)
                .text(`Appointment Date: ${new Date(prescriptionData.appointmentDate).toLocaleDateString()}`)
                .text(`Issued Date: ${new Date(prescriptionData.createdAt).toLocaleDateString()}`);

            if (prescriptionData.followUpDate) {
                doc.text(
                    `Follow-up Date: ${new Date(prescriptionData.followUpDate).toLocaleDateString()}`
                );
            }

            doc.moveDown(1);
            doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke();
            doc.moveDown(1);

            if (prescriptionData.diagnosis) {
                doc.fontSize(11).font("Helvetica-Bold").text("Diagnosis");
                doc.fontSize(10).font("Helvetica").text(prescriptionData.diagnosis, {
                    align: "left",
                    width: 495,
                });
                doc.moveDown(0.8);
            }

            if (prescriptionData.items && prescriptionData.items.length > 0) {
                doc.fontSize(11).font("Helvetica-Bold").text("Prescribed Medicines");
                doc.moveDown(0.3);
                prescriptionData.items.forEach((item, index) => {
                    doc.fontSize(10)
                        .font("Helvetica-Bold")
                        .text(`${index + 1}. ${item.medicineName}`);
                    doc.fontSize(9)
                        .font("Helvetica")
                        .text(
                            `   Dosage: ${item.dosage} | Frequency: ${item.frequency} | Duration: ${item.duration}`
                        );
                    if (item.instructions) {
                        doc.text(`   Instructions: ${item.instructions}`);
                    }
                    doc.moveDown(0.3);
                });
                doc.moveDown(0.5);
            }

            // Instructions
            doc.fontSize(11).font("Helvetica-Bold").text("Instructions");
            doc.fontSize(10).font("Helvetica").text(prescriptionData.instructions, {
                align: "left",
                width: 495,
            });

            if (prescriptionData.notes) {
                doc.moveDown(0.8);
                doc.fontSize(11).font("Helvetica-Bold").text("Notes");
                doc.fontSize(10).font("Helvetica").text(prescriptionData.notes, {
                    align: "left",
                    width: 495,
                });
            }

            doc.moveDown(1);
            doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke();
            doc.moveDown(1);

            // Footer
            doc.fontSize(9).font("Helvetica").text(
                "This is an electronically generated prescription. Please follow all instructions provided by your doctor.",
                { align: "center" }
            );
            doc.text(`For more information, visit: ${envVars.FRONTEND_URL}`, {
                align: "center",
            });

            doc.end();
        } catch (error) {
            reject(error);
        }
    });
};
