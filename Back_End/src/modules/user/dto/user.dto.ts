import {
    IsBoolean,
    IsEmail,
    IsNotEmpty,
    IsString,
    Matches,
    MaxLength,
    IsOptional,
    IsIn,
} from "class-validator";

export class CreateUserDto {

    @IsString()
    @IsNotEmpty({ message: "Name is mandatory" })
    @MaxLength(100)
    name!: string;

    @IsEmail()
    @IsNotEmpty()
    @MaxLength(150)
    email!: string;

    @IsString()
    @IsNotEmpty()
    @MaxLength(20)
    phone!: string;

    @IsString()
    @IsNotEmpty()
    @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/, {
        message: "Password must contain uppercase, lowercase, number and special characters"
    })
    password!: string;
}

export class CreateAdminDto {

    @IsString()
    @IsNotEmpty({ message: "Name is mandatory" })
    @MaxLength(100)
    name!: string;

    @IsEmail()
    @IsNotEmpty()
    @MaxLength(150)
    email!: string;

    @IsString()
    @IsNotEmpty()
    @MaxLength(20)
    phone!: string;

    @IsString()
    @IsNotEmpty()
    @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/, {
        message: "Password must contain uppercase, lowercase, number and special character"
    })
    password!: string;
}

export class UpdateUserDto {

    @IsOptional()
    @IsString()
    @IsNotEmpty()
    @MaxLength(100)
    name?: string;

    @IsOptional()
    @IsEmail()
    email?: string;

    @IsOptional()
    @IsString()
    @IsNotEmpty()
    @MaxLength(20)
    phone?: string;
}

export class ChangeRoleDto {

    @IsIn(["customer", "admin", "super_admin"], {
        message: "Role must be customer, admin, or super_admin",
    })
    @IsNotEmpty()
    role!: string;
}

export const BAN_REASONS = [
    "Fraudulent Activity",
    "Fake Account",
    "Abusive Behaviour",
    "Suspicious Activity",
    "Repeated Order Cancellation",
    "Violation of Terms and Conditions",
    "Other",
] as const;

export type BanReason = (typeof BAN_REASONS)[number];

export class ChangeStatusDto {

    @IsIn(["active", "inactive", "banned"], {
        message: "Account status must be active, inactive, or banned",
    })
    @IsNotEmpty()
    account_status!: string;

    @IsOptional()
    @IsString()
    @IsIn(BAN_REASONS, {
        message: "Please select a valid ban reason",
    })
    ban_reason?: BanReason;

    @IsOptional()
    @IsString()
    @MaxLength(500, {
        message: "Additional details cannot exceed 500 characters",
    })
    ban_details?: string;
}

export class UpdateVipStatusDto {

    @IsBoolean({
        message: "is_vip must be a boolean value",
    })
    @IsNotEmpty()
    is_vip!: boolean;
}

export class CreateVipCustomerDto {

    @IsString()
    @IsNotEmpty({ message: "Name is mandatory" })
    @MaxLength(100)
    name!: string;

    @IsEmail()
    @IsNotEmpty()
    @MaxLength(150)
    email!: string;

    @IsString()
    @IsNotEmpty({ message: "Phone number is mandatory" })
    @MaxLength(20)
    phone!: string;

    @IsString()
    @IsNotEmpty()
    @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/, {
        message: "Password must contain uppercase, lowercase, number and special character"
    })
    password!: string;
}
