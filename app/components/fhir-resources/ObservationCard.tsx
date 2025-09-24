import { Card, Text, Badge, Group, Stack } from "@mantine/core";

interface ObservationCardProps {
  resource: any;
}

export function ObservationCard({ resource }: ObservationCardProps) {
  const observation = resource.code?.text || resource.code?.coding?.[0]?.display || "Observation";
  const status = resource.status;
  const effectiveDate = resource.effectiveDateTime ? new Date(resource.effectiveDateTime).toLocaleString() : "";
  const issuedDate = resource.issued ? new Date(resource.issued).toLocaleString() : "";
  
  // Handle different value types
  const getValue = () => {
    if (resource.valueQuantity) {
      return `${resource.valueQuantity.value} ${resource.valueQuantity.unit || ""}`;
    }
    if (resource.valueString) {
      return resource.valueString;
    }
    if (resource.valueBoolean !== undefined) {
      return resource.valueBoolean ? "Yes" : "No";
    }
    if (resource.valueCodeableConcept) {
      return resource.valueCodeableConcept.text || resource.valueCodeableConcept.coding?.[0]?.display || "";
    }
    if (resource.component && resource.component.length > 0) {
      return resource.component.map((comp: any) => {
        const compName = comp.code?.text || comp.code?.coding?.[0]?.display || "";
        const compValue = comp.valueQuantity ? 
          `${comp.valueQuantity.value} ${comp.valueQuantity.unit || ""}` : 
          comp.valueString || "";
        return `${compName}: ${compValue}`;
      }).join(", ");
    }
    return "No value";
  };

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case "final": return "green";
      case "preliminary": return "yellow";
      case "amended": return "blue";
      case "cancelled": return "red";
      default: return "gray";
    }
  };

  return (
    <Card withBorder shadow="sm" padding="md" radius="md">
      <Group justify="space-between" mb="xs">
        <Text fw={600} size="sm">{observation}</Text>
        <Badge color={getStatusColor(status)} size="sm">
          {status || "Unknown"}
        </Badge>
      </Group>
      
      <Stack gap="xs">
        <Text size="sm" fw={500}>Value: {getValue()}</Text>
        
        {effectiveDate && (
          <Text size="xs" c="dimmed">Effective: {effectiveDate}</Text>
        )}
        
        {issuedDate && (
          <Text size="xs" c="dimmed">Issued: {issuedDate}</Text>
        )}
        
        {resource.interpretation && (
          <Text size="xs" c="dimmed">
            Interpretation: {resource.interpretation[0]?.text || resource.interpretation[0]?.coding?.[0]?.display || ""}
          </Text>
        )}
      </Stack>
    </Card>
  );
}
