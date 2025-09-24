import { Card, Text, Badge, Group, Stack } from "@mantine/core";

interface OrganizationCardProps {
  resource: any;
}

export function OrganizationCard({ resource }: OrganizationCardProps) {
  const name = resource.name || "Unknown Organization";
  const type = resource.type?.[0]?.text || resource.type?.[0]?.coding?.[0]?.display || "";
  const telecom = resource.telecom || [];
  const address = resource.address?.[0];
  const identifier = resource.identifier?.[0];
  const active = resource.active;

  return (
    <Card withBorder shadow="sm" padding="md" radius="md">
      <Group justify="space-between" mb="xs">
        <Text fw={600} size="sm">{name}</Text>
        <Badge color={active ? "green" : "gray"} size="sm">
          {active ? "Active" : "Inactive"}
        </Badge>
      </Group>
      
      <Stack gap="xs">
        {type && (
          <Text size="xs" c="dimmed">Type: {type}</Text>
        )}
        
        {identifier && (
          <Text size="xs" c="dimmed">
            ID: {identifier.value} ({identifier.system || "Unknown system"})
          </Text>
        )}
        
        {telecom.length > 0 && (
          <div>
            <Text size="xs" fw={500} mb="xs">Contact:</Text>
            {telecom.map((contact: any, idx: number) => (
              <Text key={idx} size="xs" c="dimmed" ml="8px">
                • {contact.system}: {contact.value}
              </Text>
            ))}
          </div>
        )}
        
        {address && (
          <div>
            <Text size="xs" fw={500} mb="xs">Address:</Text>
            <Text size="xs" c="dimmed" ml="8px">
              {address.line?.join(", ")}<br/>
              {address.city}, {address.state} {address.postalCode}<br/>
              {address.country}
            </Text>
          </div>
        )}
      </Stack>
    </Card>
  );
}
