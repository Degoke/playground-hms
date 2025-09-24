import { Card, Text, Badge, Group, Stack } from "@mantine/core";

interface MedicationStatementCardProps {
  resource: any;
}

export function MedicationStatementCard({ resource }: MedicationStatementCardProps) {
  const medication = resource.medicationCodeableConcept?.text || 
                    resource.medicationReference?.display || 
                    "Unknown Medication";
  const status = resource.status;
  const dosage = resource.dosage?.[0];
  const route = dosage?.route?.text || dosage?.route?.coding?.[0]?.display || "";
  const frequency = dosage?.timing?.repeat?.frequency || "";
  const period = dosage?.timing?.repeat?.period || "";
  const periodUnit = dosage?.timing?.repeat?.periodUnit || "";
  const dose = dosage?.doseAndRate?.[0]?.doseQuantity;
  const startDate = resource.effectivePeriod?.start ? new Date(resource.effectivePeriod.start).toLocaleDateString() : "";
  const endDate = resource.effectivePeriod?.end ? new Date(resource.effectivePeriod.end).toLocaleDateString() : "";

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case "active": return "green";
      case "completed": return "blue";
      case "stopped": return "red";
      case "on-hold": return "yellow";
      default: return "gray";
    }
  };

  return (
    <Card withBorder shadow="sm" padding="md" radius="md">
      <Group justify="space-between" mb="xs">
        <Text fw={600} size="sm">{medication}</Text>
        <Badge color={getStatusColor(status)} size="sm">
          {status || "Unknown"}
        </Badge>
      </Group>
      
      <Stack gap="xs">
        {dose && (
          <Text size="xs" c="dimmed">
            Dose: {dose.value} {dose.unit || ""}
          </Text>
        )}
        
        {route && (
          <Text size="xs" c="dimmed">Route: {route}</Text>
        )}
        
        {frequency && period && (
          <Text size="xs" c="dimmed">
            Frequency: {frequency} times per {period} {periodUnit}
          </Text>
        )}
        
        {dosage?.text && (
          <Text size="xs" c="dimmed">Instructions: {dosage.text}</Text>
        )}
        
        {startDate && (
          <Text size="xs" c="dimmed">
            Period: {startDate} {endDate ? `to ${endDate}` : "ongoing"}
          </Text>
        )}
      </Stack>
    </Card>
  );
}
