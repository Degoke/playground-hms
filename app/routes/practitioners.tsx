import type { Route } from "./+types/practitioners";
import { Link, useLoaderData, Form } from "react-router";
import { Table, Title, Group, Button, Text, TextInput, Anchor } from "@mantine/core";
import { SkeletonLoader } from "~/components/SkeletonLoader";
import { getResources, getByUrl } from "~/services/fhir.service";
import { requireAuth, getCurrentUser, requireRole } from "~/lib/auth";
import { useNavigationState } from "~/hooks/useNavigationState";

export async function loader({ request }: Route.LoaderArgs) {
  requireAuth(request);
  requireRole(request, "admin"); // Only admins can view practitioners page
  const currentUser = getCurrentUser(request);
  const url = new URL(request.url);
  const pageUrl = url.searchParams.get("pageUrl");
  const q = url.searchParams.get("q") ?? undefined;
  
  const params: Record<string, unknown> = { _count: 20 };
  if (q) params._text = q;
  
  // Filter by organization if user has organization ID
  if (currentUser?.organizationId) {
    // Get practitioners through PractitionerRole
    const practitionerRoles = await getResources("PractitionerRole", {
      organization: currentUser.organizationId,
      _count: 100
    });
    
    const practitionerIds = practitionerRoles.items.map((role: any) => role.practitioner?.reference?.split('/')[1]).filter(Boolean);
    
    if (practitionerIds.length > 0) {
      params._id = practitionerIds.join(',');
    } else {
      // No practitioners in this organization
      params._id = 'nonexistent';
    }
  }
  
  const data = pageUrl ? await getByUrl(pageUrl) : await getResources("Practitioner", params);
  return { data, q, currentUser };
}

export default function PractitionersPage() {
  const { data, q, currentUser } = useLoaderData<typeof loader>();
  const { isNavigating, isSearching } = useNavigationState();

  const getPractitionerName = (practitioner: any) => {
    const name = practitioner.name?.[0];
    if (name?.text) return name.text;
    if (name?.given || name?.family) {
      return `${name.given?.join(" ") || ""} ${name.family || ""}`.trim();
    }
    return `Practitioner ${practitioner.id}`;
  };

  const rows = (data.items as any[]).map((p: any) => (
    <Table.Tr key={p.id}>
      <Table.Td>
        <Anchor component={Link} to={`/practitioners/${p.id}`}>
          {getPractitionerName(p)}
        </Anchor>
      </Table.Td>
      <Table.Td>{p.gender ?? ""}</Table.Td>
    </Table.Tr>
  ));

  return (
    <>
      <Group justify="space-between" mb="md">
        <div>
          <Title order={2}>Practitioners</Title>
          {currentUser?.organizationId && (
            <Text size="sm" c="dimmed">Filtered by organization: {currentUser.organizationId}</Text>
          )}
        </div>
        <Button component={Link} to="/practitioners/new">Create New Practitioner</Button>
      </Group>
      <Form method="get">
        <Group align="end" mb="sm" gap="sm">
          <TextInput name="q" label="Search" placeholder="Search practitioners" defaultValue={q ?? ""} />
          <Button type="submit" loading={isSearching} disabled={isSearching}>
            {isSearching ? "Searching..." : "Search"}
          </Button>
          <Button component={Link} to="/practitioners" variant="default" disabled={isSearching}>
            Clear
          </Button>
        </Group>
      </Form>
      {typeof data.total === "number" && (
        <Text c="dimmed" size="sm" mb="xs">Total: {data.total}</Text>
      )}
      {isNavigating ? (
        <SkeletonLoader rows={10} columns={2} type="table" />
      ) : (
        <Table>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Name</Table.Th>
              <Table.Th>Gender</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>{rows}</Table.Tbody>
        </Table>
      )}
      <Group justify="space-between" mt="md">
        <Button 
          component={Link} 
          to={data.prevUrl ? `/practitioners?pageUrl=${encodeURIComponent(data.prevUrl)}` : "#"} 
          disabled={!data.prevUrl || isNavigating} 
          variant="default"
          loading={isNavigating}
        >
          Previous
        </Button>
        <Button 
          component={Link} 
          to={data.nextUrl ? `/practitioners?pageUrl=${encodeURIComponent(data.nextUrl)}` : "#"} 
          disabled={!data.nextUrl || isNavigating}
          loading={isNavigating}
        >
          Next
        </Button>
      </Group>
    </>
  );
}


