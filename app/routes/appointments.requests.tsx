import type { Route } from "./+types/appointments.requests";
import { Form, useLoaderData, useActionData } from "react-router";
import { Table, Title, Group, Button, Text, TextInput, Badge, Card, Stack } from "@mantine/core";
import { getResources, getByUrl, createResource } from "~/services/fhir.service";
import { requireAuth, getCurrentUser } from "~/lib/auth";

export async function action({ request }: Route.ActionArgs) {
  requireAuth(request);
  const currentUser = getCurrentUser(request);
  const formData = await request.formData();
  const action = String(formData.get("action") || "");
  const appointmentId = String(formData.get("appointmentId") || "");

  if (!action || !appointmentId) {
    return { error: "Missing required fields" };
  }

  try {
    // Get the current appointment
    const appointment = await getByUrl(`Appointment/${appointmentId}`);
    
    // Update the appointment status
    const updatedAppointment = {
      ...appointment,
      status: action === "approve" ? "confirmed" : "cancelled"
    };

    // Update the appointment
    await createResource("Appointment", updatedAppointment);
    
    return { success: true, action, appointmentId };
  } catch (error) {
    return { error: `Failed to ${action} appointment` };
  }
}

export async function loader({ request }: Route.LoaderArgs) {
  requireAuth(request);
  const currentUser = getCurrentUser(request);
  const url = new URL(request.url);
  const pageUrl = url.searchParams.get("pageUrl");
  const q = url.searchParams.get("q") ?? undefined;
  
  const params: Record<string, unknown> = { 
    _count: 20, 
    _sort: "-date",
    status: "proposed" // Only show pending requests
  };
  if (q) params._text = q;
  
  // Filter by practitioner if logged in as practitioner
  if (currentUser?.role === "practitioner") {
    params.practitioner = `Practitioner/${currentUser.userId}`;
  }
  
  const data = pageUrl
    ? await getByUrl(pageUrl)
    : await getResources("Appointment", params);
  return { data, q, currentUser };
}

export default function AppointmentRequestsPage() {
  const { data, q, currentUser } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const rows = (data.items as any[]).map((appointment: any) => (
    <Table.Tr key={appointment.id}>
      <Table.Td>
        {appointment.start ? formatDateTime(appointment.start) : ""}
      </Table.Td>
      <Table.Td>
        {appointment.participant?.find((p: any) => 
          p.actor?.reference?.startsWith('Patient/')
        )?.actor?.display || "Unknown Patient"}
      </Table.Td>
      <Table.Td>{appointment.description || ""}</Table.Td>
      <Table.Td>
        <Badge color="yellow">Pending</Badge>
      </Table.Td>
      <Table.Td>
        <Form method="post">
          <input type="hidden" name="appointmentId" value={appointment.id} />
          <Group gap="xs">
            <Button 
              size="xs" 
              color="green" 
              type="submit"
              name="action"
              value="approve"
            >
              Approve
            </Button>
            <Button 
              size="xs" 
              color="red" 
              variant="outline"
              type="submit"
              name="action"
              value="reject"
            >
              Reject
            </Button>
          </Group>
        </Form>
      </Table.Td>
    </Table.Tr>
  ));

  return (
    <>
      <Group justify="space-between" mb="md">
        <div>
          <Title order={2}>Appointment Requests</Title>
          {currentUser?.role === "practitioner" && (
            <Text size="sm" c="dimmed">Your appointment requests only</Text>
          )}
        </div>
        <Button component="a" href="/appointments" variant="outline">
          Back to Appointments
        </Button>
      </Group>

      {actionData?.success && (
        <Card withBorder p="md" mb="md" bg="green.0">
          <Text c="green" fw={500}>
            Appointment {actionData.action}d successfully!
          </Text>
        </Card>
      )}

      {actionData?.error && (
        <Card withBorder p="md" mb="md" bg="red.0">
          <Text c="red" fw={500}>
            {actionData.error}
          </Text>
        </Card>
      )}

      <Form method="get">
        <Group align="end" mb="sm" gap="sm">
          <TextInput name="q" label="Search" placeholder="Search appointment requests" defaultValue={q ?? ""} />
          <Button type="submit">Search</Button>
          <Button component="a" href="/appointments/requests" variant="default">Clear</Button>
        </Group>
      </Form>

      {typeof data.total === "number" && (
        <Text c="dimmed" size="sm" mb="xs">Total: {data.total}</Text>
      )}

      <Table>
        <Table.Thead>
          <Table.Tr>
            <Table.Th>Date & Time</Table.Th>
            <Table.Th>Patient</Table.Th>
            <Table.Th>Description</Table.Th>
            <Table.Th>Status</Table.Th>
            <Table.Th>Actions</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {rows}
        </Table.Tbody>
      </Table>

      <Group justify="center" mt="md">
        {data.prevUrl && (
          <Button component="a" href={`/appointments/requests?pageUrl=${encodeURIComponent(data.prevUrl)}`}>
            Previous
          </Button>
        )}
        {data.nextUrl && (
          <Button component="a" href={`/appointments/requests?pageUrl=${encodeURIComponent(data.nextUrl)}`}>
            Next
          </Button>
        )}
      </Group>
    </>
  );
}
