import { Card, Text, Badge, Group, Stack, Table } from "@mantine/core";

interface EncounterCardProps {
  resource: any;
  getDisplayForRef: (ref?: string) => string;
}

export function EncounterCard({ resource, getDisplayForRef }: EncounterCardProps) {
  const status = resource.status;
  const type = resource.type?.[0]?.text || resource.type?.[0]?.coding?.[0]?.display || "Encounter";
  const classDisplay = resource.class?.display || resource.class?.code || "";
  const priority = resource.priority?.text || resource.priority?.coding?.[0]?.display || "";
  const startDate = resource.period?.start ? new Date(resource.period.start).toLocaleString() : "";
  const endDate = resource.period?.end ? new Date(resource.period.end).toLocaleString() : "";
  const subject = getDisplayForRef(resource.subject?.reference);
  const serviceProvider = getDisplayForRef(resource.serviceProvider?.reference);
  
  const reasonCodes = resource.reasonCode?.map((r: any) => 
    r.text || r.coding?.[0]?.display || r.coding?.[0]?.code
  ).filter(Boolean) || [];

  const diagnoses = resource.diagnosis?.map((d: any) => ({
    condition: getDisplayForRef(d.condition?.reference),
    use: d.use?.text || d.use?.coding?.[0]?.display || ""
  })) || [];

  const participants = resource.participant?.map((p: any) => ({
    individual: getDisplayForRef(p.individual?.reference),
    type: p.type?.[0]?.text || p.type?.[0]?.coding?.[0]?.display || "",
    period: p.period?.start ? new Date(p.period.start).toLocaleDateString() : ""
  })) || [];

  const locations = resource.location?.map((l: any) => ({
    location: getDisplayForRef(l.location?.reference),
    status: l.status || "",
    period: l.period?.start ? new Date(l.period.start).toLocaleDateString() : ""
  })) || [];

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case "finished": return "green";
      case "in-progress": return "blue";
      case "planned": return "yellow";
      case "cancelled": return "red";
      default: return "gray";
    }
  };

  return (
    <Card withBorder shadow="sm" padding="md" radius="md">
      <Group justify="space-between" mb="xs">
        <Text fw={600} size="sm">{type}</Text>
        <Badge color={getStatusColor(status)} size="sm">
          {status || "Unknown"}
        </Badge>
      </Group>
      
      <Stack gap="sm">
        <Table size="xs">
          <Table.Tbody>
            <Table.Tr>
              <Table.Td fw={500}>Class</Table.Td>
              <Table.Td>{classDisplay}</Table.Td>
            </Table.Tr>
            <Table.Tr>
              <Table.Td fw={500}>Subject</Table.Td>
              <Table.Td>{subject}</Table.Td>
            </Table.Tr>
            <Table.Tr>
              <Table.Td fw={500}>Period</Table.Td>
              <Table.Td>
                {startDate} {endDate ? `→ ${endDate}` : ""}
              </Table.Td>
            </Table.Tr>
            {priority && (
              <Table.Tr>
                <Table.Td fw={500}>Priority</Table.Td>
                <Table.Td>{priority}</Table.Td>
              </Table.Tr>
            )}
            {serviceProvider && (
              <Table.Tr>
                <Table.Td fw={500}>Service Provider</Table.Td>
                <Table.Td>{serviceProvider}</Table.Td>
              </Table.Tr>
            )}
          </Table.Tbody>
        </Table>

        {reasonCodes.length > 0 && (
          <div>
            <Text size="xs" fw={500} mb="xs">Reason:</Text>
            {reasonCodes.map((reason: string, idx: number) => (
              <Text key={idx} size="xs" c="dimmed" ml="8px">• {reason}</Text>
            ))}
          </div>
        )}

        {diagnoses.length > 0 && (
          <div>
            <Text size="xs" fw={500} mb="xs">Diagnoses:</Text>
            {diagnoses.map((diag: any, idx: number) => (
              <Text key={idx} size="xs" c="dimmed" ml="8px">
                • {diag.condition} {diag.use ? `(${diag.use})` : ""}
              </Text>
            ))}
          </div>
        )}

        {participants.length > 0 && (
          <div>
            <Text size="xs" fw={500} mb="xs">Participants:</Text>
            {participants.map((part: any, idx: number) => (
              <Text key={idx} size="xs" c="dimmed" ml="8px">
                • {part.individual} ({part.type}) {part.period ? `- ${part.period}` : ""}
              </Text>
            ))}
          </div>
        )}

        {locations.length > 0 && (
          <div>
            <Text size="xs" fw={500} mb="xs">Locations:</Text>
            {locations.map((loc: any, idx: number) => (
              <Text key={idx} size="xs" c="dimmed" ml="8px">
                • {loc.location} ({loc.status}) {loc.period ? `- ${loc.period}` : ""}
              </Text>
            ))}
          </div>
        )}
      </Stack>
    </Card>
  );
}
