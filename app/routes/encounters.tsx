import type { Route } from "./+types/encounters";
import { Table, Title, Anchor, Button, Group, Text, TextInput } from "@mantine/core";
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
      // No locations in this organization, so no encounters
      params.location = 'nonexistent';
    }
  } else if (currentUser?.role === "practitioner") {
    // Practitioner: Filter by practitioner
    params.participant = `Practitioner/${currentUser.userId}`;
  }
  
  const data = pageUrl ? await getByUrl(pageUrl) : await getResources("Encounter", params);
  return { data, q, currentUser };
}

export default function EncountersPage() {
  const { data, q, currentUser } = useLoaderData<typeof loader>();
  const { isNavigating, isSearching } = useNavigationState();

  const rows = (data.items as any[]).map((e: any) => (
    <Table.Tr key={e.id}>
      <Table.Td>{e.type?.[0]?.text || ""}</Table.Td>
      <Table.Td>{e.status}</Table.Td>
      <Table.Td>{e.subject?.reference || ""}</Table.Td>
      <Table.Td>{e.period?.start ? new Date(e.period.start).toLocaleDateString() : ""}</Table.Td>
    </Table.Tr>
  ));

  return (
    <>
      <Group justify="space-between" mb="md">
        <div>
          <Title order={2}>Encounters</Title>
          {currentUser?.role === "practitioner" && (
            <Text size="sm" c="dimmed">Your encounters only</Text>
          )}
          {currentUser?.role === "admin" && currentUser?.organizationId && (
            <Text size="sm" c="dimmed">Organization encounters (Org: {currentUser.organizationId})</Text>
          )}
        </div>
        <Button component={Link} to="/encounters/new">Create New Encounter</Button>
      </Group>
      <Form method="get">
        <Group align="end" mb="sm" gap="sm">
          <TextInput name="q" label="Search" placeholder="Search encounters" defaultValue={q ?? ""} />
          <Button type="submit" loading={isSearching} disabled={isSearching}>
            {isSearching ? "Searching..." : "Search"}
          </Button>
          <Button component={Link} to="/encounters" variant="default" disabled={isSearching}>
            Clear
          </Button>
        </Group>
      </Form>
      {typeof data.total === "number" && (
        <Text c="dimmed" size="sm" mb="xs">Total: {data.total}</Text>
      )}
      {isNavigating ? (
        <SkeletonLoader rows={10} columns={4} type="table" />
      ) : (
        <Table>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Type</Table.Th>
              <Table.Th>Status</Table.Th>
              <Table.Th>Subject</Table.Th>
              <Table.Th>Date</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>{rows}</Table.Tbody>
        </Table>
      )}
      <Group justify="space-between" mt="md">
        <Button 
          component={Link} 
          to={data.prevUrl ? `/encounters?pageUrl=${encodeURIComponent(data.prevUrl)}` : "#"} 
          disabled={!data.prevUrl || isNavigating} 
          variant="default"
          loading={isNavigating}
        >
          Previous
        </Button>
        <Button 
          component={Link} 
          to={data.nextUrl ? `/encounters?pageUrl=${encodeURIComponent(data.nextUrl)}` : "#"} 
          disabled={!data.nextUrl || isNavigating}
          loading={isNavigating}
        >
          Next
        </Button>
      </Group>
    </>
  );
}


