import { Role, UserStatus } from "../../../generated/prisma/client";
import { auth } from "../../lib/auth";

interface IRegisterCustomerPayload {
    name: string;
    email: string;
    password: string;
}

interface ILoginUserPayload {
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
    return data
}

const loginUser = async (payload: ILoginUserPayload) => {
    const { email, password } = payload;

    const data = await auth.api.signInEmail({
        body: {
            email,
            password
        }
    })

    if (data.user.status === UserStatus.BLOCKED) {
        throw new Error("User is blocked");
    }

    if (data.user.isDeleted || data.user.status === UserStatus.DELETED) {
        throw new Error("User is deleted")
    }
    return data
}

export const AuthService = {
    registerCustomer,
    loginUser
}