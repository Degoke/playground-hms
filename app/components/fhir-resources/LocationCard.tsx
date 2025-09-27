import { Card, Text, Group, Stack, Badge } from "@mantine/core";

interface LocationCardProps {
  resource: any;
}

export function LocationCard({ resource }: LocationCardProps) {
  const name = resource.name || "Location";
  const status = resource.status || "";
  const type = resource.type?.[0]?.text || resource.type?.[0]?.coding?.[0]?.display || "";
  const address = resource.address ? [
    resource.address.line?.join(" "),
    resource.address.city,
    resource.address.state,
    resource.address.postalCode,
    resource.address.country,
  ].filter(Boolean).join(", ") : "";

  return (
    <Card withBorder shadow="sm" padding="md" radius="md">
      <Group justify="space-between" mb="xs">
        <Text fw={600} size="sm">{name}</Text>
        {status && <Badge size="sm" color="gray">{status}</Badge>}
      </Group>
      <Stack gap="xs">
        {type && <Text size="xs" c="dimmed">Type: {type}</Text>}
        {address && <Text size="xs" c="dimmed">Address: {address}</Text>}
      </Stack>
    </Card>
  );
}


