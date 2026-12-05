import { Role } from "../../../generated/prisma/client";
import { auth } from "../../lib/auth";

interface IRegisterCustomerPayload {
    name: string;
    email: string;
    password: string;
}
const registerCustomer = async (payload: IRegisterCustomerPayload) => {
    const { name, email, password } = payload;

    const data = await auth.api.signUpEmail({
        body: {
            name,
            email,
            password,
            role: Role.CUSTOMER
        }
    })

    if (!data.user) {
        throw new Error("Failed to register customer")
    }
}

export const AuthService = {
    registerCustomer
}