import { Card, Text, Badge, Group, Stack } from "@mantine/core";

interface ProcedureCardProps {
  resource: any;
}

export function ProcedureCard({ resource }: ProcedureCardProps) {
  const title = resource.code?.text || resource.code?.coding?.[0]?.display || "Procedure";
  const status = resource.status || "unknown";
  const performed = resource.performedDateTime
    ? new Date(resource.performedDateTime).toLocaleString()
    : resource.performedPeriod?.start
      ? `${new Date(resource.performedPeriod.start).toLocaleString()}${resource.performedPeriod.end ? ` - ${new Date(resource.performedPeriod.end).toLocaleString()}` : ""}`
      : "";

  const getStatusColor = (s: string) => {
    switch ((s || "").toLowerCase()) {
      case "completed": return "green";
      case "in-progress": return "blue";
      case "stopped": return "red";
      case "on-hold": return "yellow";
      default: return "gray";
    }
  };

  return (
    <Card withBorder shadow="sm" padding="md" radius="md">
      <Group justify="space-between" mb="xs">
        <Text fw={600} size="sm">{title}</Text>
        <Badge color={getStatusColor(status)} size="sm">{status}</Badge>
      </Group>
      <Stack gap="xs">
        {performed && <Text size="xs" c="dimmed">Performed: {performed}</Text>}
        {resource.outcome && (
          <Text size="xs" c="dimmed">
            Outcome: {resource.outcome.text || resource.outcome.coding?.[0]?.display}
          </Text>
        )}
      </Stack>
    </Card>
  );
}


