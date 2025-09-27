import type { Route } from "./+types/patients";
import { Link, useLoaderData, Form } from "react-router";
import { Table, Title, Anchor, Group, Button, Text, TextInput, Select } from "@mantine/core";
import { SkeletonLoader } from "~/components/SkeletonLoader";
import { getResources, getByUrl } from "~/services/fhir.service";
import { requireAuth, getCurrentUser, isSuperAdmin } from "~/lib/auth";
import { useNavigationState } from "~/hooks/useNavigationState";

export async function loader({ request }: Route.LoaderArgs) {
  requireAuth(request);
  const currentUser = getCurrentUser(request);
  const url = new URL(request.url);
  const pageUrl = url.searchParams.get("pageUrl");
  const q = url.searchParams.get("q") ?? undefined;
  const searchBy = url.searchParams.get("searchBy") ?? "text";
  const organizationFilter = url.searchParams.get("organization");
  const params: Record<string, unknown> = { _count: 20 };
  
  // For superadmin, allow organization filtering via query param
  if (isSuperAdmin(request) && organizationFilter) {
    params.organization = organizationFilter;
  } else if (!isSuperAdmin(request) && currentUser?.organizationId) {
    // Regular users are filtered by their organization
    params.organization = currentUser.organizationId;
  }
  
  if (q) {
    if (searchBy === "id") params._id = q;
    else params._text = q;
  }
  const data = pageUrl ? await getByUrl(pageUrl) : await getResources("Patient", params);
  return { data, q, searchBy, currentUser, isSuperAdmin: isSuperAdmin(request) };
}

export default function PatientsPage() {
  const { data, q, searchBy, currentUser, isSuperAdmin } = useLoaderData<typeof loader>();
  const { isNavigating, isSearching } = useNavigationState();

  const rows = (data.items as any[]).map((patient: any) => (
    <Table.Tr key={patient.id}>
      <Table.Td>{patient.id}</Table.Td>
      <Table.Td>
        <Anchor component={Link} to={`/patients/${patient.id}`}>
          {`${patient.name?.[0]?.given?.join(" ") ?? ""} ${patient.name?.[0]?.family ?? ""}`.trim() || patient.id}
        </Anchor>
      </Table.Td>
      <Table.Td>{patient.gender}</Table.Td>
      <Table.Td>{patient.birthDate}</Table.Td>
    </Table.Tr>
  ));

  return (
    <>
      <Group justify="space-between" mb="md">
        <div>
          <Title order={2}>Patients</Title>
          {isSuperAdmin && (
            <Text size="sm" c="dimmed">Super Admin View - All Organizations</Text>
          )}
        </div>
        <Button component={Link} to="/patients/new">Create New Patient</Button>
      </Group>
      <Form method="get">
        <Group align="end" mb="sm" gap="sm">
          <TextInput name="q" label="Search" placeholder="Search patients" defaultValue={q ?? ""} />
          <Select
            name="searchBy"
            label="Search by"
            data={[
              { value: "text", label: "Text" },
              { value: "id", label: "ID" },
            ]}
            defaultValue={searchBy}
          />
          <Button type="submit" loading={isSearching} disabled={isSearching}>
            {isSearching ? "Searching..." : "Search"}
          </Button>
          <Button component={Link} to="/patients" variant="default" disabled={isSearching}>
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
              <Table.Th>ID</Table.Th>
              <Table.Th>Name</Table.Th>
              <Table.Th>Gender</Table.Th>
              <Table.Th>Date of Birth</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>{rows}</Table.Tbody>
        </Table>
      )}
      <Group justify="space-between" mt="md">
        <Button 
          component={Link} 
          to={data.prevUrl ? `/patients?pageUrl=${encodeURIComponent(data.prevUrl)}` : "#"} 
          disabled={!data.prevUrl || isNavigating} 
          variant="default"
          loading={isNavigating}
        >
          Previous
        </Button>
        <Button 
          component={Link} 
          to={data.nextUrl ? `/patients?pageUrl=${encodeURIComponent(data.nextUrl)}` : "#"} 
          disabled={!data.nextUrl || isNavigating}
          loading={isNavigating}
        >
          Next
        </Button>
      </Group>
    </>
  );
}


