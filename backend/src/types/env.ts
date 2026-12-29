export type AppRole =
  | "member"
  | "Super Admin"
  | "Admin"
  | "Support"
  | "Finance";

export interface AppVariables {
  userId: string;
  role: AppRole;
}

export type AppEnv = {
  Bindings: CloudflareBindings;
  Variables: AppVariables;
};