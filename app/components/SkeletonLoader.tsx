import { Skeleton, Table, Group, Stack } from "@mantine/core";

interface SkeletonLoaderProps {
  rows?: number;
  columns?: number;
  type?: "table" | "card" | "list";
}

export function SkeletonLoader({ rows = 5, columns = 4, type = "table" }: SkeletonLoaderProps) {
  if (type === "table") {
    return (
      <Table>
        <Table.Thead>
          <Table.Tr>
            {Array.from({ length: columns }).map((_, index) => (
              <Table.Th key={index}>
                <Skeleton height={20} width="80%" />
              </Table.Th>
            ))}
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {Array.from({ length: rows }).map((_, rowIndex) => (
            <Table.Tr key={rowIndex}>
              {Array.from({ length: columns }).map((_, colIndex) => (
                <Table.Td key={colIndex}>
                  <Skeleton height={16} width={colIndex === 0 ? "60%" : "90%"} />
                </Table.Td>
              ))}
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    );
  }

  if (type === "card") {
    return (
      <Stack gap="md">
        {Array.from({ length: rows }).map((_, index) => (
          <Group key={index} p="md" style={{ border: "1px solid #e9ecef", borderRadius: "8px" }}>
            <Skeleton height={40} width={40} radius="50%" />
            <Stack gap="xs" style={{ flex: 1 }}>
              <Skeleton height={16} width="70%" />
              <Skeleton height={14} width="50%" />
            </Stack>
          </Group>
        ))}
      </Stack>
    );
  }

  if (type === "list") {
    return (
      <Stack gap="sm">
        {Array.from({ length: rows }).map((_, index) => (
          <Group key={index} p="sm">
            <Skeleton height={16} width="30%" />
            <Skeleton height={16} width="60%" />
            <Skeleton height={16} width="20%" />
          </Group>
        ))}
      </Stack>
    );
  }

  return null;
}
