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
