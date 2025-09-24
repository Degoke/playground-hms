import type { Route } from "./+types/appointments";
import { Table, Title, Group, Button, Text, TextInput } from "@mantine/core";
import { SkeletonLoader } from "~/components/SkeletonLoader";
import { Link, useLoaderData, Form } from "react-router";
import { getResources, getByUrl } from "~/services/fhir.service";
import { requireAuth, getCurrentUser } from "~/lib/auth";
import { useNavigationState } from "~/hooks/useNavigationState";

export async function loader({ request }: Route.LoaderArgs) {
  requireAuth(request);
  const currentUser = getCurrentUser(request);
  const url = new URL(request.url);
  const pageUrl = url.searchParams.get("pageUrl");
  const q = url.searchParams.get("q") ?? undefined;
  
  const params: Record<string, unknown> = { _count: 20, _sort: "-date" };
  if (q) params._text = q;
  
  // Role-based filtering
  if (currentUser?.role === "admin" && currentUser?.organizationId) {
    // Admin: Filter by organization locations
    const locationsData = await getResources("Location", {
      organization: currentUser.organizationId,
      _count: 100
    });
    
    const locationIds = locationsData.items.map((location: any) => location.id).filter(Boolean);
    
    if (locationIds.length > 0) {
      params.location = locationIds.join(',');
    } else {
      // No locations in this organization, so no appointments
      params.location = 'nonexistent';
    }
  } else if (currentUser?.role === "practitioner") {
    // Practitioner: Filter by practitioner
    params.practitioner = `Practitioner/${currentUser.userId}`;
  }
  
  const data = pageUrl
    ? await getByUrl(pageUrl)
    : await getResources("Appointment", params);
  return { data, q, currentUser };
}

export default function AppointmentsPage() {
  const { data, q, currentUser } = useLoaderData<typeof loader>();
  const { isNavigating, isSearching } = useNavigationState();

  const rows = (data.items as any[]).map((a: any) => (
    <Table.Tr key={a.id}>
      <Table.Td>{a.status}</Table.Td>
      <Table.Td>{a.description || ""}</Table.Td>
      <Table.Td>{a.start ? new Date(a.start).toLocaleString() : ""}</Table.Td>
    </Table.Tr>
  ));

  return (
    <>
      <Group justify="space-between" mb="md">
        <div>
          <Title order={2}>Appointments</Title>
          {currentUser?.role === "practitioner" && (
            <Text size="sm" c="dimmed">Your appointments only</Text>
          )}
          {currentUser?.role === "admin" && currentUser?.organizationId && (
            <Text size="sm" c="dimmed">Organization appointments (Org: {currentUser.organizationId})</Text>
          )}
        </div>
        <Group>
          <Button component={Link} to="/appointments/calendar" variant="outline">
            Calendar View
          </Button>
          <Button component={Link} to="/appointments/requests">
            Appointment Requests
          </Button>
        </Group>
      </Group>
      <Form method="get">
        <Group align="end" mb="sm" gap="sm">
          <TextInput name="q" label="Search" placeholder="Search appointments" defaultValue={q ?? ""} />
          <Button type="submit" loading={isSearching} disabled={isSearching}>
            {isSearching ? "Searching..." : "Search"}
          </Button>
          <Button component={Link} to="/appointments" variant="default" disabled={isSearching}>
            Clear
          </Button>
        </Group>
      </Form>
      {typeof data.total === "number" && (
        <Text c="dimmed" size="sm" mb="xs">Total: {data.total}</Text>
      )}
      {isNavigating ? (
        <SkeletonLoader rows={10} columns={3} type="table" />
      ) : (
        <Table>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Status</Table.Th>
              <Table.Th>Description</Table.Th>
              <Table.Th>Start</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>{rows}</Table.Tbody>
        </Table>
      )}
      <Group justify="space-between" mt="md">
        <Button 
          component={Link} 
          to={data.prevUrl ? `/appointments?pageUrl=${encodeURIComponent(data.prevUrl)}` : "#"} 
          disabled={!data.prevUrl || isNavigating} 
          variant="default"
          loading={isNavigating}
        >
          Previous
        </Button>
        <Button 
          component={Link} 
          to={data.nextUrl ? `/appointments?pageUrl=${encodeURIComponent(data.nextUrl)}` : "#"} 
          disabled={!data.nextUrl || isNavigating}
          loading={isNavigating}
        >
          Next
        </Button>
      </Group>
    </>
  );
}


