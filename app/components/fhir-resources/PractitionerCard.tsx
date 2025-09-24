import { Card, Text, Badge, Group, Stack } from "@mantine/core";

interface PractitionerCardProps {
  resource: any;
}

export function PractitionerCard({ resource }: PractitionerCardProps) {
  const name = resource.name?.[0];
  
  // Handle different name formats
  let fullName = "Unknown Practitioner";
  if (name) {
    if (name.text) {
      // Format: { text: "Mary Smith" }
      fullName = name.text;
    } else if (name.given || name.family) {
      // Format: { given: ["Mary"], family: "Smith" }
      fullName = `${name.given?.join(" ") || ""} ${name.family || ""}`.trim();
    }
  }
  
  const gender = resource.gender;
  const birthDate = resource.birthDate ? new Date(resource.birthDate).toLocaleDateString() : "";
  const telecom = resource.telecom || [];
  const address = resource.address?.[0];
  const qualification = resource.qualification?.[0];
  const identifier = resource.identifier?.[0];

  const getGenderColor = (gender: string) => {
    switch (gender?.toLowerCase()) {
      case "male": return "blue";
      case "female": return "pink";
      default: return "gray";
    }
  };

  return (
    <Card withBorder shadow="sm" padding="md" radius="md">
      <Group justify="space-between" mb="xs">
        <Text fw={600} size="sm">{fullName}</Text>
        {gender && (
          <Badge color={getGenderColor(gender)} size="sm">
            {gender}
          </Badge>
        )}
      </Group>
      
      <Stack gap="xs">
        <Text size="xs" c="dimmed">
          ID: {resource.id}
        </Text>
        
        {identifier && (
          <Text size="xs" c="dimmed">
            Identifier: {identifier.value} ({identifier.system || "Unknown system"})
          </Text>
        )}
        
        {birthDate && (
          <Text size="xs" c="dimmed">Birth Date: {birthDate}</Text>
        )}
        
        {qualification && (
          <Text size="xs" c="dimmed">
            Qualification: {qualification.code?.text || qualification.code?.coding?.[0]?.display || ""}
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
        
        {/* Show if no additional details are available */}
        {!identifier && !birthDate && !qualification && telecom.length === 0 && !address && (
          <Text size="xs" c="dimmed" style={{ fontStyle: 'italic' }}>
            Limited practitioner information available
          </Text>
        )}
      </Stack>
    </Card>
  );
}
