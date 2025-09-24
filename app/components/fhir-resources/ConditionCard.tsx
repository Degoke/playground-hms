import { Card, Text, Badge, Group, Stack } from "@mantine/core";

interface ConditionCardProps {
  resource: any;
}

export function ConditionCard({ resource }: ConditionCardProps) {
  const condition = resource.code?.text || resource.code?.coding?.[0]?.display || "Unknown Condition";
  const clinicalStatus = resource.clinicalStatus?.coding?.[0]?.code;
  const verificationStatus = resource.verificationStatus?.coding?.[0]?.code;
  const severity = resource.severity?.text || resource.severity?.coding?.[0]?.display || "";
  const category = resource.category?.[0]?.text || resource.category?.[0]?.coding?.[0]?.display || "";
  const onsetDate = resource.onsetDateTime ? new Date(resource.onsetDateTime).toLocaleDateString() : "";
  const onsetAge = resource.onsetAge?.value ? `${resource.onsetAge.value} ${resource.onsetAge.unit || "years"}` : "";
  const abatementDate = resource.abatementDateTime ? new Date(resource.abatementDateTime).toLocaleDateString() : "";

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case "active": return "red";
      case "inactive": return "gray";
      case "resolved": return "green";
      case "remission": return "blue";
      default: return "gray";
    }
  };

  return (
    <Card withBorder shadow="sm" padding="md" radius="md">
      <Group justify="space-between" mb="xs">
        <Text fw={600} size="sm">{condition}</Text>
        <Badge color={getStatusColor(clinicalStatus)} size="sm">
          {clinicalStatus || "Unknown"}
        </Badge>
      </Group>
      
      <Stack gap="xs">
        {verificationStatus && (
          <Text size="xs" c="dimmed">Verification: {verificationStatus}</Text>
        )}
        
        {category && (
          <Text size="xs" c="dimmed">Category: {category}</Text>
        )}
        
        {severity && (
          <Text size="xs" c="dimmed">Severity: {severity}</Text>
        )}
        
        {onsetDate && (
          <Text size="xs" c="dimmed">Onset Date: {onsetDate}</Text>
        )}
        
        {onsetAge && (
          <Text size="xs" c="dimmed">Onset Age: {onsetAge}</Text>
        )}
        
        {abatementDate && (
          <Text size="xs" c="dimmed">Resolved: {abatementDate}</Text>
        )}
      </Stack>
    </Card>
  );
}
