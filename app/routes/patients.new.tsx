import type { Route } from "./+types/patients.new";
import { Form, useActionData, useLoaderData, useNavigation } from "react-router";
import { TextInput, Button, Title, Paper, Text, Select, Stack, Group } from '@mantine/core';
import { requireAuth, getCurrentUser } from "~/lib/auth";
import { createResource, getResources } from "~/services/fhir.service";

export async function action({ request }: Route.ActionArgs) {
  requireAuth(request);
  const currentUser = getCurrentUser(request);
  
  const formData = await request.formData();
  const firstName = String(formData.get("firstName") || "");
  const lastName = String(formData.get("lastName") || "");
  const gender = String(formData.get("gender") || "");
  const birthDate = String(formData.get("birthDate") || "");
  const phone = String(formData.get("phone") || "");
  const email = String(formData.get("email") || "");
  const address = String(formData.get("address") || "");
  const city = String(formData.get("city") || "");
  const state = String(formData.get("state") || "");
  const postalCode = String(formData.get("postalCode") || "");
  const country = String(formData.get("country") || "");

  if (!firstName || !lastName || !gender || !birthDate) {
    return { error: "First name, last name, gender, and birth date are required" };
  }

  const patient = {
    resourceType: "Patient",
    name: [
      {
        use: "official",
        given: [firstName],
        family: lastName
      }
    ],
    gender,
    birthDate,
    telecom: [
      ...(phone ? [{ system: "phone", value: phone }] : []),
      ...(email ? [{ system: "email", value: email }] : [])
    ],
    address: [
      ...(address || city || state || postalCode || country ? [{
        use: "home",
        line: address ? [address] : undefined,
        city: city || undefined,
        state: state || undefined,
        postalCode: postalCode || undefined,
        country: country || undefined
      }] : [])
    ],
    // Add organization reference if user has organization ID
    ...(currentUser?.organizationId ? {
      managingOrganization: {
        reference: `Organization/${currentUser.organizationId}`
      }
    } : {})
  };

  try {
    const result = await createResource("Patient", patient);
    return { success: true, patientId: result.id };
  } catch (error) {
    return { error: "Failed to create patient" };
  }
}

export async function loader({ request }: Route.LoaderArgs) {
  requireAuth(request);
  return {};
}

export default function NewPatientPage() {
  const actionData = useActionData<typeof action>();
  const navigation = useNavigation();
  const isSubmitting = navigation.state === "submitting";

  if (actionData?.success) {
    return (
      <Paper withBorder shadow="md" p={30} mt={30} radius="md" maw={600} mx="auto">
        <Title order={2} mb="md" c="green">Patient Created Successfully!</Title>
        <Text mb="md">The patient has been created with ID: {actionData.patientId}</Text>
        <Group>
          <Button component="a" href="/patients">View All Patients</Button>
          <Button component="a" href="/patients/new" variant="outline">Create Another</Button>
        </Group>
      </Paper>
    );
  }

  return (
    <Paper withBorder shadow="md" p={30} mt={30} radius="md" maw={600} mx="auto">
      <Title order={2} mb="md">Create New Patient</Title>
      <Form method="post">
        <Stack gap="md">
          <Title order={4}>Basic Information</Title>
          <Group grow>
            <TextInput 
              name="firstName" 
              label="First Name" 
              placeholder="Enter first name" 
              required 
            />
            <TextInput 
              name="lastName" 
              label="Last Name" 
              placeholder="Enter last name" 
              required 
            />
          </Group>
          
          <Group grow>
            <Select
              name="gender"
              label="Gender"
              placeholder="Select gender"
              data={[
                { value: "male", label: "Male" },
                { value: "female", label: "Female" },
                { value: "other", label: "Other" },
                { value: "unknown", label: "Unknown" }
              ]}
              required
            />
            <TextInput 
              name="birthDate" 
              label="Birth Date" 
              placeholder="YYYY-MM-DD" 
              type="date"
              required 
            />
          </Group>

          <Title order={4}>Contact Information</Title>
          <Group grow>
            <TextInput 
              name="phone" 
              label="Phone" 
              placeholder="Enter phone number" 
            />
            <TextInput 
              name="email" 
              label="Email" 
              placeholder="Enter email address" 
              type="email"
            />
          </Group>

          <Title order={4}>Address Information</Title>
          <TextInput 
            name="address" 
            label="Address" 
            placeholder="Enter street address" 
          />
          <Group grow>
            <TextInput 
              name="city" 
              label="City" 
              placeholder="Enter city" 
            />
            <TextInput 
              name="state" 
              label="State/Province" 
              placeholder="Enter state or province" 
            />
          </Group>
          <Group grow>
            <TextInput 
              name="postalCode" 
              label="Postal Code" 
              placeholder="Enter postal code" 
            />
            <TextInput 
              name="country" 
              label="Country" 
              placeholder="Enter country" 
            />
          </Group>
        </Stack>
        
        {actionData?.error && (
          <Text c="red" size="sm" mt="sm">{actionData.error}</Text>
        )}
        
        <Group justify="flex-end" mt="xl">
          <Button type="submit" loading={isSubmitting} disabled={isSubmitting}>
            {isSubmitting ? "Creating Patient..." : "Create Patient"}
          </Button>
        </Group>
      </Form>
    </Paper>
  );
}
