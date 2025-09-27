import type { Route } from "./+types/login";
import { Form, useActionData, useLoaderData, useNavigation } from "react-router";
import { TextInput, PasswordInput, Button, Paper, Title, Text, Group, Select, Stack } from "@mantine/core";
import { useState, useEffect } from "react";
import { verifyCredentials, verifyPractitionerCredentials, createLoginCookie } from "~/lib/auth";
import { getResources } from "~/services/fhir.service";

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  const role = String(formData.get("role") || "");
  const username = String(formData.get("username") || "");
  const password = String(formData.get("password") || "");
  const practitionerId = String(formData.get("practitionerId") || "");
  const practitionerName = String(formData.get("practitionerName") || "");
  const organizationId = String(formData.get("organizationId") || "");
  const redirectTo = String(formData.get("redirectTo") || "/patients");

  // Organization is required for all roles except superadmin
  if (!organizationId && role !== "admin") {
    return { error: "Please select an organization." };
  }

  let userData: { userId: string; role: string; userName: string; organizationId: string } | null = null;

  if (role === "admin") {
    if (verifyCredentials(username, password)) {
      const actualRole = username === "superadmin" ? "superadmin" : "admin";
      const actualUserName = username === "superadmin" ? "Super Administrator" : "Administrator";
      // Superadmin doesn't need organizationId, use empty string
      const finalOrgId = actualRole === "superadmin" ? "" : organizationId;
      userData = { userId: username, role: actualRole, userName: actualUserName, organizationId: finalOrgId };
    }
  } else if (role === "practitioner") {
    if (practitionerId && verifyPractitionerCredentials(practitionerId, password)) {
      userData = { userId: practitionerId, role: "practitioner", userName: practitionerName || "Practitioner", organizationId };
    }
  }

  if (!userData) {
    return { error: "Invalid credentials. Please check your role selection and credentials." };
  }

  return new Response(null, {
    status: 302,
    headers: {
      Location: redirectTo,
      "Set-Cookie": createLoginCookie(userData),
    },
  });
}

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const redirectTo = url.searchParams.get("redirectTo") || "/patients";
  
  // Fetch organizations for organization selection
  const organizationsData = await getResources("Organization", { _count: 50 });
  
  return { redirectTo, organizations: organizationsData.items };
}

export default function LoginPage() {
  const actionData = useActionData<typeof action>();
  const { redirectTo, organizations } = useLoaderData<typeof loader>();
  const navigation = useNavigation();
  const [selectedRole, setSelectedRole] = useState<string>("");
  const [selectedPractitioner, setSelectedPractitioner] = useState<string>("");
  const [selectedOrganization, setSelectedOrganization] = useState<string>("");
  const [practitioners, setPractitioners] = useState<any[]>([]);
  const [loadingPractitioners, setLoadingPractitioners] = useState(false);
  
  const isSubmitting = navigation.state === "submitting";

  const getPractitionerName = (practitioner: any) => {
    const name = practitioner.name?.[0];
    if (name?.text) return name.text;
    if (name?.given || name?.family) {
      return `${name.given?.join(" ") || ""} ${name.family || ""}`.trim();
    }
    return `Practitioner ${practitioner.id}`;
  };

  const getSelectedPractitionerName = () => {
    const practitioner = practitioners.find((p: any) => p.id === selectedPractitioner);
    return practitioner ? getPractitionerName(practitioner) : "";
  };

  // Fetch practitioners when organization changes
  useEffect(() => {
    if (selectedOrganization && selectedRole === "practitioner") {
      setLoadingPractitioners(true);
      setSelectedPractitioner(""); // Reset practitioner selection
      
      // Get practitioners through PractitionerRole for the selected organization
      getResources("PractitionerRole", {
        organization: selectedOrganization,
        _count: 100
      }).then((practitionerRolesData) => {
        const practitionerIds = practitionerRolesData.items
          .map((role: any) => role.practitioner?.reference?.split('/')[1])
          .filter(Boolean);
        
        if (practitionerIds.length > 0) {
          // Fetch the actual practitioner resources
          getResources("Practitioner", {
            _id: practitionerIds.join(',')
          }).then((practitionersData) => {
            setPractitioners(practitionersData.items);
            setLoadingPractitioners(false);
          }).catch(() => {
            setPractitioners([]);
            setLoadingPractitioners(false);
          });
        } else {
          setPractitioners([]);
          setLoadingPractitioners(false);
        }
      }).catch(() => {
        setPractitioners([]);
        setLoadingPractitioners(false);
      });
    } else {
      setPractitioners([]);
      setSelectedPractitioner("");
    }
  }, [selectedOrganization, selectedRole]);

  return (
    <Paper withBorder shadow="md" p={30} mt={30} radius="md" maw={500} mx="auto">
      <Title order={2} mb="md">Login</Title>
      <Form method="post">
        <input type="hidden" name="redirectTo" value={redirectTo} />
        
        <Select
          name="role"
          label="Login As"
          placeholder="Select your role"
          data={[
            { value: "admin", label: "Administrator" },
            { value: "practitioner", label: "Practitioner" }
          ]}
          value={selectedRole}
          onChange={(value) => setSelectedRole(value || "")}
          required
        />

        <Select
          name="organizationId"
          label="Organization"
          placeholder="Select your organization"
          data={organizations.map((org: any) => ({
            value: org.id,
            label: org.name || `Organization ${org.id}`
          }))}
          value={selectedOrganization}
          onChange={(value) => setSelectedOrganization(value || "")}
          searchable
          required={selectedRole !== "admin"}
        />
        
        <Stack gap="md" mt="md">
          {selectedRole === "admin" && (
            <TextInput 
              name="username" 
              label="Username" 
              placeholder="admin or superadmin" 
              required 
              defaultValue="admin" 
            />
          )}
          
              {selectedRole === "practitioner" && (
                <>
                  <Select
                    name="practitionerId"
                    label="Select Practitioner"
                    placeholder={loadingPractitioners ? "Loading practitioners..." : "Choose your practitioner profile"}
                    data={practitioners.map((p: any) => ({
                      value: p.id,
                      label: getPractitionerName(p)
                    }))}
                    value={selectedPractitioner}
                    onChange={(value) => setSelectedPractitioner(value || "")}
                    searchable
                    required
                    disabled={loadingPractitioners}
                  />
                  <input type="hidden" name="practitionerName" value={getSelectedPractitionerName()} />
                </>
              )}
          
          <PasswordInput 
            name="password" 
            label="Password" 
            placeholder="Enter password" 
            required 
          />
        </Stack>
        
        {actionData?.error && (
          <Text c="red" size="sm" mt="sm">{actionData.error}</Text>
        )}
        
            <Group justify="flex-end" mt="xl">
              <Button type="submit" loading={isSubmitting} disabled={isSubmitting}>
                {isSubmitting ? "Logging in..." : "Login"}
              </Button>
            </Group>
      </Form>
    </Paper>
  );
}


