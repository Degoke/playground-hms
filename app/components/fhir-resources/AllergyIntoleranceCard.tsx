import { Card, Text, Badge, Group, Stack } from "@mantine/core";

interface AllergyIntoleranceCardProps {
  resource: any;
}

export function AllergyIntoleranceCard({ resource }: AllergyIntoleranceCardProps) {
  const status = resource.clinicalStatus?.coding?.[0]?.code;
  const allergen = resource.code?.text || resource.code?.coding?.[0]?.display || "Unknown Allergen";
  const category = resource.category?.[0] || "";
  const severity = resource.criticality;
  const onset = resource.onsetDateTime ? new Date(resource.onsetDateTime).toLocaleDateString() : "";
  
  const reactions = resource.reaction?.map((r: any, idx: number) => {
    const manifestation = r.manifestation?.[0]?.text || r.manifestation?.[0]?.coding?.[0]?.display || "Unknown reaction";
    const severity = r.severity || "";
    return { manifestation, severity, idx };
  }) || [];

  return (
    <Card withBorder shadow="sm" padding="md" radius="md">
      <Group justify="space-between" mb="xs">
        <Text fw={600} size="sm">{allergen}</Text>
        <Badge color={status === "active" ? "red" : "gray"} size="sm">
          {status || "Unknown"}
        </Badge>
      </Group>
      
      <Stack gap="xs">
        {category && (
          <Text size="xs" c="dimmed">Category: {category}</Text>
        )}
        
        {severity && (
          <Text size="xs" c="dimmed">Severity: {severity}</Text>
        )}
        
        {onset && (
          <Text size="xs" c="dimmed">Onset: {onset}</Text>
        )}
        
        {reactions.length > 0 && (
          <div>
            <Text size="xs" fw={500} mb="xs">Reactions:</Text>
            {reactions.map((reaction: any) => (
              <div key={reaction.idx} style={{ marginLeft: '8px' }}>
                <Text size="xs">• {reaction.manifestation}</Text>
                {reaction.severity && (
                  <Text size="xs" c="dimmed" ml="8px">Severity: {reaction.severity}</Text>
                )}
              </div>
            ))}
          </div>
        )}
      </Stack>
    </Card>
  );
}
