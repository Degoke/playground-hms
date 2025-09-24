import type { Route } from "./+types/practitioners.new";
import { Form, useActionData, useLoaderData, useNavigation } from "react-router";
import { TextInput, Button, Title, Paper, Text, Select, Stack, Group } from '@mantine/core';
import { requireAuth, requireRole, getCurrentUser } from "~/lib/auth";
import { createResource } from "~/services/fhir.service";

export async function action({ request }: Route.ActionArgs) {
  requireAuth(request);
  requireRole(request, "admin");
  const currentUser = getCurrentUser(request);
  
  const formData = await request.formData();
  const firstName = String(formData.get("firstName") || "");
  const lastName = String(formData.get("lastName") || "");
  const gender = String(formData.get("gender") || "");
  const email = String(formData.get("email") || "");
  const phone = String(formData.get("phone") || "");

  if (!firstName || !lastName || !gender) {
    return { error: "First name, last name, and gender are required" };
  }

  const practitioner = {
    resourceType: "Practitioner",
    name: [
      {
        use: "official",
        given: [firstName],
        family: lastName
      }
    ],
    gender,
    telecom: [
      ...(email ? [{ system: "email", value: email }] : []),
      ...(phone ? [{ system: "phone", value: phone }] : [])
    ]
  };

  try {
    const result = await createResource("Practitioner", practitioner);
    
    // Create a PractitionerRole to associate the practitioner with the organization
    if (currentUser?.organizationId) {
      const practitionerRole = {
        resourceType: "PractitionerRole",
        practitioner: {
          reference: `Practitioner/${result.id}`
        },
        organization: {
          reference: `Organization/${currentUser.organizationId}`
        },
        code: [
          {
            coding: [
              {
                system: "http://terminology.hl7.org/CodeSystem/practitioner-role",
                code: "doctor",
                display: "Doctor"
              }
            ]
          }
        ],
        active: true
      };

      await createResource("PractitionerRole", practitionerRole);
    }
    
    return { success: true, practitionerId: result.id };
  } catch (error) {
    return { error: "Failed to create practitioner" };
  }
}

export async function loader({ request }: Route.LoaderArgs) {
  requireAuth(request);
  requireRole(request, "admin");
  return {};
}

export default function NewPractitionerPage() {
  const actionData = useActionData<typeof action>();
  const navigation = useNavigation();
  const isSubmitting = navigation.state === "submitting";

  if (actionData?.success) {
    return (
      <Paper withBorder shadow="md" p={30} mt={30} radius="md" maw={500} mx="auto">
        <Title order={2} mb="md" c="green">Practitioner Created Successfully!</Title>
        <Text mb="md">The practitioner has been created with ID: {actionData.practitionerId}</Text>
        <Group>
          <Button component="a" href="/practitioners">View All Practitioners</Button>
          <Button component="a" href="/practitioners/new" variant="outline">Create Another</Button>
        </Group>
      </Paper>
    );
  }

  return (
    <Paper withBorder shadow="md" p={30} mt={30} radius="md" maw={500} mx="auto">
      <Title order={2} mb="md">Create New Practitioner</Title>
      <Form method="post">
        <Stack gap="md">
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
            name="email" 
            label="Email" 
            placeholder="Enter email address" 
            type="email"
          />
          
          <TextInput 
            name="phone" 
            label="Phone" 
            placeholder="Enter phone number" 
          />
        </Stack>
        
        {actionData?.error && (
          <Text c="red" size="sm" mt="sm">{actionData.error}</Text>
        )}
        
            <Group justify="flex-end" mt="xl">
              <Button type="submit" loading={isSubmitting} disabled={isSubmitting}>
                {isSubmitting ? "Creating Practitioner..." : "Create Practitioner"}
              </Button>
            </Group>
      </Form>
    </Paper>
  );
}
