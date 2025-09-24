import type { Route } from "./+types/practitioners.$practitionerId";
import { Link, useLoaderData } from "react-router";
import { Title, Group, Button, Text, Card, Grid, Stack, Badge, Accordion, Table } from "@mantine/core";
import { getResources, getByUrl } from "~/services/fhir.service";
import { requireAuth, getCurrentUser } from "~/lib/auth";
import { PractitionerCard } from "~/components/fhir-resources/PractitionerCard";

export async function loader({ request, params }: Route.LoaderArgs) {
  requireAuth(request);
  const currentUser = getCurrentUser(request);
  const practitionerId = params.practitionerId!;

  // Fetch practitioner details
  const practitioner = await getByUrl(`Practitioner/${practitionerId}`);

  // Fetch practitioner's appointments
  const appointmentsData = await getResources("Appointment", {
    practitioner: `Practitioner/${practitionerId}`,
    _count: 50,
    _sort: "-date"
  });

  // Fetch practitioner's encounters
  const encountersData = await getResources("Encounter", {
    participant: `Practitioner/${practitionerId}`,
    _count: 50,
    _sort: "-date"
  });

  // Fetch practitioner roles (organizations)
  const practitionerRolesData = await getResources("PractitionerRole", {
    practitioner: `Practitioner/${practitionerId}`,
    _count: 50
  });

  // Fetch appointment requests (pending appointments)
  const appointmentRequestsData = await getResources("Appointment", {
    practitioner: `Practitioner/${practitionerId}`,
    status: "proposed",
    _count: 50,
    _sort: "-date"
  });

  // Get today's appointments
  const today = new Date().toISOString().split('T')[0];
  const todaysAppointmentsData = await getResources("Appointment", {
    practitioner: `Practitioner/${practitionerId}`,
    date: today,
    _count: 50
  });

  return {
    practitioner,
    appointments: appointmentsData.items,
    encounters: encountersData.items,
    practitionerRoles: practitionerRolesData.items,
    appointmentRequests: appointmentRequestsData.items,
    todaysAppointments: todaysAppointmentsData.items,
    currentUser
  };
}

export default function PractitionerDetailPage() {
  const {
    practitioner,
    appointments,
    encounters,
    practitionerRoles,
    appointmentRequests,
    todaysAppointments,
    currentUser
  } = useLoaderData<typeof loader>();

  const getPractitionerName = (practitioner: any) => {
    const name = practitioner.name?.[0];
    if (name?.text) return name.text;
    if (name?.given || name?.family) {
      return `${name.given?.join(" ") || ""} ${name.family || ""}`.trim();
    }
    return `Practitioner ${practitioner.id}`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  return (
    <>
      <Group justify="space-between" mb="md">
        <div>
          <Title order={2}>{getPractitionerName(practitioner)}</Title>
          <Text c="dimmed">Practitioner Details</Text>
        </div>
        {currentUser?.role === "admin" && (
          <Button component={Link} to="/practitioners" variant="outline">
            Back to Practitioners
          </Button>
        )}
      </Group>

      <Grid>
        <Grid.Col span={4}>
          <Card withBorder>
            <Title order={3} mb="md">Practitioner Information</Title>
            <PractitionerCard resource={practitioner} />
          </Card>
        </Grid.Col>

        <Grid.Col span={8}>
          <Stack>
            <Card withBorder>
              <Title order={3} mb="md">Today's Appointments</Title>
              {todaysAppointments.length > 0 ? (
                <Table>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th>Time</Table.Th>
                      <Table.Th>Patient</Table.Th>
                      <Table.Th>Status</Table.Th>
                      <Table.Th>Description</Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {todaysAppointments.map((appointment: any) => (
                      <Table.Tr key={appointment.id}>
                        <Table.Td>
                          {appointment.start ? formatDateTime(appointment.start) : ""}
                        </Table.Td>
                        <Table.Td>
                          {appointment.participant?.find((p: any) => 
                            p.actor?.reference?.startsWith('Patient/')
                          )?.actor?.display || "Unknown Patient"}
                        </Table.Td>
                        <Table.Td>
                          <Badge color={
                            appointment.status === 'confirmed' ? 'green' :
                            appointment.status === 'proposed' ? 'yellow' :
                            appointment.status === 'cancelled' ? 'red' : 'gray'
                          }>
                            {appointment.status}
                          </Badge>
                        </Table.Td>
                        <Table.Td>{appointment.description || ""}</Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              ) : (
                <Text c="dimmed">No appointments scheduled for today</Text>
              )}
            </Card>

            <Accordion>
              <Accordion.Item value="appointment-requests">
                <Accordion.Control>
                  <Group>
                    <Text fw={500}>Appointment Requests</Text>
                    <Badge color="yellow">{appointmentRequests.length}</Badge>
                  </Group>
                </Accordion.Control>
                <Accordion.Panel>
                  {appointmentRequests.length > 0 ? (
                    <Table>
                      <Table.Thead>
                        <Table.Tr>
                          <Table.Th>Date</Table.Th>
                          <Table.Th>Patient</Table.Th>
                          <Table.Th>Description</Table.Th>
                          <Table.Th>Actions</Table.Th>
                        </Table.Tr>
                      </Table.Thead>
                      <Table.Tbody>
                        {appointmentRequests.map((appointment: any) => (
                          <Table.Tr key={appointment.id}>
                            <Table.Td>
                              {appointment.start ? formatDate(appointment.start) : ""}
                            </Table.Td>
                            <Table.Td>
                              {appointment.participant?.find((p: any) => 
                                p.actor?.reference?.startsWith('Patient/')
                              )?.actor?.display || "Unknown Patient"}
                            </Table.Td>
                            <Table.Td>{appointment.description || ""}</Table.Td>
                            <Table.Td>
                              <Group gap="xs">
                                <Button size="xs" color="green">Approve</Button>
                                <Button size="xs" color="red" variant="outline">Reject</Button>
                              </Group>
                            </Table.Td>
                          </Table.Tr>
                        ))}
                      </Table.Tbody>
                    </Table>
                  ) : (
                    <Text c="dimmed">No pending appointment requests</Text>
                  )}
                </Accordion.Panel>
              </Accordion.Item>

              <Accordion.Item value="all-appointments">
                <Accordion.Control>
                  <Group>
                    <Text fw={500}>All Appointments</Text>
                    <Badge color="blue">{appointments.length}</Badge>
                  </Group>
                </Accordion.Control>
                <Accordion.Panel>
                  {appointments.length > 0 ? (
                    <Table>
                      <Table.Thead>
                        <Table.Tr>
                          <Table.Th>Date</Table.Th>
                          <Table.Th>Patient</Table.Th>
                          <Table.Th>Status</Table.Th>
                          <Table.Th>Description</Table.Th>
                        </Table.Tr>
                      </Table.Thead>
                      <Table.Tbody>
                        {appointments.slice(0, 10).map((appointment: any) => (
                          <Table.Tr key={appointment.id}>
                            <Table.Td>
                              {appointment.start ? formatDate(appointment.start) : ""}
                            </Table.Td>
                            <Table.Td>
                              {appointment.participant?.find((p: any) => 
                                p.actor?.reference?.startsWith('Patient/')
                              )?.actor?.display || "Unknown Patient"}
                            </Table.Td>
                            <Table.Td>
                              <Badge color={
                                appointment.status === 'confirmed' ? 'green' :
                                appointment.status === 'proposed' ? 'yellow' :
                                appointment.status === 'cancelled' ? 'red' : 'gray'
                              }>
                                {appointment.status}
                              </Badge>
                            </Table.Td>
                            <Table.Td>{appointment.description || ""}</Table.Td>
                          </Table.Tr>
                        ))}
                      </Table.Tbody>
                    </Table>
                  ) : (
                    <Text c="dimmed">No appointments found</Text>
                  )}
                </Accordion.Panel>
              </Accordion.Item>

              <Accordion.Item value="encounters">
                <Accordion.Control>
                  <Group>
                    <Text fw={500}>Recent Encounters</Text>
                    <Badge color="purple">{encounters.length}</Badge>
                  </Group>
                </Accordion.Control>
                <Accordion.Panel>
                  {encounters.length > 0 ? (
                    <Table>
                      <Table.Thead>
                        <Table.Tr>
                          <Table.Th>Date</Table.Th>
                          <Table.Th>Patient</Table.Th>
                          <Table.Th>Type</Table.Th>
                          <Table.Th>Status</Table.Th>
                        </Table.Tr>
                      </Table.Thead>
                      <Table.Tbody>
                        {encounters.slice(0, 10).map((encounter: any) => (
                          <Table.Tr key={encounter.id}>
                            <Table.Td>
                              {encounter.period?.start ? formatDate(encounter.period.start) : ""}
                            </Table.Td>
                            <Table.Td>
                              {encounter.subject?.display || "Unknown Patient"}
                            </Table.Td>
                            <Table.Td>
                              {encounter.type?.[0]?.text || ""}
                            </Table.Td>
                            <Table.Td>
                              <Badge color={
                                encounter.status === 'finished' ? 'green' :
                                encounter.status === 'in-progress' ? 'blue' :
                                encounter.status === 'planned' ? 'yellow' : 'gray'
                              }>
                                {encounter.status}
                              </Badge>
                            </Table.Td>
                          </Table.Tr>
                        ))}
                      </Table.Tbody>
                    </Table>
                  ) : (
                    <Text c="dimmed">No encounters found</Text>
                  )}
                </Accordion.Panel>
              </Accordion.Item>

              <Accordion.Item value="organizations">
                <Accordion.Control>
                  <Group>
                    <Text fw={500}>Organizations (Practitioner Roles)</Text>
                    <Badge color="orange">{practitionerRoles.length}</Badge>
                  </Group>
                </Accordion.Control>
                <Accordion.Panel>
                  {practitionerRoles.length > 0 ? (
                    <Stack>
                      {practitionerRoles.map((role: any) => (
                        <Card key={role.id} withBorder p="sm">
                          <Text fw={500}>{role.organization?.display || "Unknown Organization"}</Text>
                          <Text size="sm" c="dimmed">
                            {role.code?.[0]?.text || "No role specified"}
                          </Text>
                          {role.period && (
                            <Text size="xs" c="dimmed">
                              {role.period.start ? formatDate(role.period.start) : ""} - 
                              {role.period.end ? formatDate(role.period.end) : "Present"}
                            </Text>
                          )}
                        </Card>
                      ))}
                    </Stack>
                  ) : (
                    <Text c="dimmed">No organizations found</Text>
                  )}
                </Accordion.Panel>
              </Accordion.Item>
            </Accordion>
          </Stack>
        </Grid.Col>
      </Grid>
    </>
  );
}
