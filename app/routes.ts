import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("/login", "routes/login.tsx"),
  route("/logout", "routes/logout.tsx"),
  route("/patients", "routes/patients.tsx"),
  route("/patients/new", "routes/patients.new.tsx"),
  route("/patients/:patientId", "routes/patients.$patientId.tsx"),
  route("/practitioners", "routes/practitioners.tsx"),
  route("/practitioners/new", "routes/practitioners.new.tsx"),
  route("/practitioners/:practitionerId", "routes/practitioners.$practitionerId.tsx"),
  route("/encounters", "routes/encounters.tsx"),
  route("/encounters/new", "routes/encounters.new.tsx"),
  route("/appointments", "routes/appointments.tsx"),
  route("/appointments/requests", "routes/appointments.requests.tsx"),
  route("/appointments/calendar", "routes/appointments.calendar.tsx"),
  route("/organization", "routes/organization.tsx"),
] satisfies RouteConfig;
