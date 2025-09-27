import type { Route } from "./+types/organization";
import { useLoaderData, Link } from "react-router";
import { Title, Card, Text, Group, Badge, Stack, Paper, Divider, Table, Button } from "@mantine/core";
import { getByUrl, getResources } from "~/services/fhir.service";
import { requireAuth, getCurrentUser, isSuperAdmin } from "~/lib/auth";

export async function loader({ request }: Route.LoaderArgs) {
  requireAuth(request);
  const currentUser = getCurrentUser(request);
  
  // For superadmin, show all organizations
  if (isSuperAdmin(request)) {
    const organizationsData = await getResources("Organization", { _count: 100 });
    
    // Get system-wide statistics for superadmin
    const [patientsData, practitionersData, encountersData, appointmentsData] = await Promise.all([
      getResources("Patient", { _count: 1 }),
      getResources("Practitioner", { _count: 1 }),
      getResources("Encounter", { _count: 1 }),
      getResources("Appointment", { _count: 1 })
    ]);

    return {
      isSuperAdmin: true,
      organizations: organizationsData.items,
      stats: {
        patients: patientsData.total || 0,
        practitioners: practitionersData.total || 0,
        encounters: encountersData.total || 0,
        appointments: appointmentsData.total || 0,
      },
      currentUser
    };
  }
  
  // For regular users, show single organization
  if (!currentUser?.organizationId) {
    throw new Error("No organization ID found");
  }

  // Fetch organization details
  const organizationData = await getByUrl(`Organization/${currentUser.organizationId}`);
  const organization = organizationData.items?.[0] || organizationData;
  
  // Get locations for the organization first (for admin statistics)
  const locationsData = await getResources("Location", {
    organization: currentUser.organizationId,
    _count: 100
  });
  
  const locationIds = locationsData.items.map((location: any) => location.id).filter(Boolean);
  
  // Fetch organization statistics with role-based filtering
  const [patientsData, practitionersData, encountersData, appointmentsData] = await Promise.all([
    // Patients: Always filtered by organization
    getResources("Patient", { 
      organization: currentUser.organizationId,
      _count: 1 
    }),
    // Practitioners: Always filtered by organization through PractitionerRole
    getResources("PractitionerRole", { 
      organization: currentUser.organizationId,
      _count: 1 
    }),
    // Encounters: Role-based filtering
    currentUser.role === "admin" && locationIds.length > 0 
      ? getResources("Encounter", { 
          location: locationIds.join(','),
          _count: 1 
        })
      : currentUser.role === "practitioner"
      ? getResources("Encounter", {
          participant: `Practitioner/${currentUser.userId}`,
          _count: 1
        })
      : { total: 0 },
    // Appointments: Role-based filtering
    currentUser.role === "admin" && locationIds.length > 0 
      ? getResources("Appointment", { 
          location: locationIds.join(','),
          _count: 1 
        })
      : currentUser.role === "practitioner"
      ? getResources("Appointment", {
          practitioner: `Practitioner/${currentUser.userId}`,
          _count: 1
        })
      : { total: 0 }
  ]);

  return {
    isSuperAdmin: false,
    organization,
    stats: {
      patients: patientsData.total || 0,
      practitioners: practitionersData.total || 0,
      encounters: encountersData.total || 0,
      appointments: appointmentsData.total || 0,
    },
    currentUser
  };
}

export default function OrganizationPage() {
  const data = useLoaderData<typeof loader>();
  const { isSuperAdmin, stats, currentUser } = data;
  const organization = !isSuperAdmin ? data.organization : null;
  const organizations = isSuperAdmin ? data.organizations : [];

  const getOrganizationName = (org: any) => {
    return org.name || `Organization ${org.id}`;
  };

  const getOrganizationType = (org: any) => {
    return org.type?.[0]?.coding?.[0]?.display || "Healthcare Organization";
  };

  // Superadmin view - show all organizations
  if (isSuperAdmin) {
    return (
      <Stack>
        <Group justify="space-between" align="flex-end" mb="md">
          <Title order={2}>All Organizations</Title>
          <Badge color="red" variant="light">Super Admin View</Badge>
        </Group>

        <Title order={3} mb="md">System-Wide Statistics</Title>
        <Group grow>
          <Paper withBorder p="md" radius="md" bg="blue.0">
            <Group justify="space-between">
              <div>
                <Text size="sm" c="dimmed">Total Patients</Text>
                <Text size="xl" fw={700} c="blue">{stats.patients}</Text>
              </div>
              <Badge color="blue" variant="light" size="lg">Patients</Badge>
            </Group>
          </Paper>
          
          <Paper withBorder p="md" radius="md" bg="green.0">
            <Group justify="space-between">
              <div>
                <Text size="sm" c="dimmed">Total Practitioners</Text>
                <Text size="xl" fw={700} c="green">{stats.practitioners}</Text>
              </div>
              <Badge color="green" variant="light" size="lg">Practitioners</Badge>
            </Group>
          </Paper>
          
          <Paper withBorder p="md" radius="md" bg="orange.0">
            <Group justify="space-between">
              <div>
                <Text size="sm" c="dimmed">Total Encounters</Text>
                <Text size="xl" fw={700} c="orange">{stats.encounters}</Text>
              </div>
              <Badge color="orange" variant="light" size="lg">Encounters</Badge>
            </Group>
          </Paper>
          
          <Paper withBorder p="md" radius="md" bg="purple.0">
            <Group justify="space-between">
              <div>
                <Text size="sm" c="dimmed">Total Appointments</Text>
                <Text size="xl" fw={700} c="purple">{stats.appointments}</Text>
              </div>
              <Badge color="purple" variant="light" size="lg">Appointments</Badge>
            </Group>
          </Paper>
        </Group>

        <Title order={3} mt="lg" mb="md">Organizations ({organizations?.length || 0})</Title>
        <Table>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>ID</Table.Th>
              <Table.Th>Name</Table.Th>
              <Table.Th>Type</Table.Th>
              <Table.Th>Status</Table.Th>
              <Table.Th>Actions</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {organizations?.map((org: any) => (
              <Table.Tr key={org.id}>
                <Table.Td>{org.id}</Table.Td>
                <Table.Td>{getOrganizationName(org)}</Table.Td>
                <Table.Td>{getOrganizationType(org)}</Table.Td>
                <Table.Td>
                  <Badge color={org.status === 'active' ? 'green' : 'red'} variant="light">
                    {org.status || 'unknown'}
                  </Badge>
                </Table.Td>
                <Table.Td>
                  <Button 
                    component={Link} 
                    to={`/patients?organization=${org.id}`}
                    size="xs"
                    variant="outline"
                  >
                    View Patients
                  </Button>
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Stack>
    );
  }

  // Regular user view - show single organization
  if (!organization) {
    return <Title order={2}>Organization not found</Title>;
  }

  return (
    <Stack>
      <Group justify="space-between" align="flex-end" mb="md">
        <Title order={2}>{getOrganizationName(organization)}</Title>
        <Badge color="blue" variant="light">Organization ID: {organization?.id}</Badge>
      </Group>

      <Card withBorder shadow="sm" p="lg" radius="md">
        <Title order={4} mb="md">Organization Details</Title>
        <Stack gap="sm">
          <Group>
            <Text fw={500}>Name:</Text>
            <Text>{getOrganizationName(organization)}</Text>
          </Group>
          <Group>
            <Text fw={500}>Type:</Text>
            <Text>{getOrganizationType(organization)}</Text>
          </Group>
          {organization?.status && (
            <Group>
              <Text fw={500}>Status:</Text>
              <Badge color={organization.status === 'active' ? 'green' : 'red'} variant="light">
                {organization.status}
              </Badge>
            </Group>
          )}
          {organization?.address && (
            <Group>
              <Text fw={500}>Address:</Text>
              <Text>
                {organization.address[0]?.line?.join(', ')} {organization.address[0]?.city} {organization.address[0]?.state} {organization.address[0]?.postalCode}
              </Text>
            </Group>
          )}
          {organization?.telecom && (
            <Group>
              <Text fw={500}>Contact:</Text>
              <Text>
                {organization.telecom.map((telecom: any, idx: number) => (
                  <span key={idx}>
                    {telecom.system}: {telecom.value}
                    {idx < organization.telecom.length - 1 ? ', ' : ''}
                  </span>
                ))}
              </Text>
            </Group>
          )}
        </Stack>
      </Card>

      <Title order={3} mt="lg" mb="md">Organization Statistics</Title>
      <Group grow>
        <Paper withBorder p="md" radius="md" bg="blue.0">
          <Group justify="space-between">
            <div>
              <Text size="sm" c="dimmed">Total Patients</Text>
              <Text size="xl" fw={700} c="blue">{stats.patients}</Text>
            </div>
            <Badge color="blue" variant="light" size="lg">Patients</Badge>
          </Group>
        </Paper>
        
        <Paper withBorder p="md" radius="md" bg="green.0">
          <Group justify="space-between">
            <div>
              <Text size="sm" c="dimmed">Total Practitioners</Text>
              <Text size="xl" fw={700} c="green">{stats.practitioners}</Text>
            </div>
            <Badge color="green" variant="light" size="lg">Practitioners</Badge>
          </Group>
        </Paper>
        
        <Paper withBorder p="md" radius="md" bg="orange.0">
          <Group justify="space-between">
            <div>
              <Text size="sm" c="dimmed">Total Encounters</Text>
              <Text size="xl" fw={700} c="orange">{stats.encounters}</Text>
            </div>
            <Badge color="orange" variant="light" size="lg">Encounters</Badge>
          </Group>
        </Paper>
        
        <Paper withBorder p="md" radius="md" bg="purple.0">
          <Group justify="space-between">
            <div>
              <Text size="sm" c="dimmed">Total Appointments</Text>
              <Text size="xl" fw={700} c="purple">{stats.appointments}</Text>
            </div>
            <Badge color="purple" variant="light" size="lg">Appointments</Badge>
          </Group>
        </Paper>
      </Group>

      <Paper withBorder p="md" radius="md" bg="gray.0" mt="md">
        <Title order={4} mb="sm">Current User Context</Title>
        <Stack gap="xs">
          <Group>
            <Text fw={500}>Logged in as:</Text>
            <Badge color={currentUser?.role === "admin" ? "blue" : "green"} variant="light">
              {currentUser?.userName}
            </Badge>
            <Text size="sm" c="dimmed">({currentUser?.role})</Text>
          </Group>
          <Group>
            <Text fw={500}>Organization:</Text>
            <Text>{getOrganizationName(organization)}</Text>
          </Group>
          <Text size="sm" c="dimmed">
            {currentUser?.role === "admin" 
              ? "As an admin, you can view all patients, practitioners, encounters, and appointments for this organization."
              : "As a practitioner, you can view all patients for this organization and your own encounters and appointments."
            }
          </Text>
        </Stack>
      </Paper>
    </Stack>
  );
}
