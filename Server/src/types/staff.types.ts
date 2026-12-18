export type StaffRole = "receptionist" | "doctor";

export type StaffInput =
  | {
      name: string;
      email: string;
      password: string;
      role: "receptionist";
    }
  | {
      name: string;
      email: string;
      password: string;
      role: "doctor";
      specialization: string;
    };

export type UpdateClinicInput = {
  name: string;
  address: string;
  phone: string;
};

export type UpdateStaffInput = {
  name: string;
  specialization?: string;
};

export type ResetStaffPasswordInput = {
  newPassword: string;
};
