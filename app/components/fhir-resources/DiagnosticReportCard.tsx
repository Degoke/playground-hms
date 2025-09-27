import { Card, Text, Badge, Group, Stack, Anchor, List } from "@mantine/core";

export function DiagnosticReportCard({ resource, getDisplayForRef }: { resource: any; getDisplayForRef?: (ref?: string) => string }) {
  const title = resource.code?.text || resource.code?.coding?.[0]?.display || "Diagnostic Report";
  const status = resource.status || "unknown";
  const issued = resource.issued ? new Date(resource.issued).toLocaleString() : "";
  const effective = resource.effectiveDateTime
    ? new Date(resource.effectiveDateTime).toLocaleString()
    : resource.effectivePeriod?.start
      ? `${new Date(resource.effectivePeriod.start).toLocaleString()}${resource.effectivePeriod.end ? ` - ${new Date(resource.effectivePeriod.end).toLocaleString()}` : ""}`
      : "";

  const getStatusColor = (s: string) => {
    switch ((s || "").toLowerCase()) {
      case "final": return "green";
      case "amended": return "blue";
      case "preliminary": return "yellow";
      case "cancelled": return "red";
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
        {effective && <Text size="xs" c="dimmed">Effective: {effective}</Text>}
        {issued && <Text size="xs" c="dimmed">Issued: {issued}</Text>}
        {resource.conclusion && (
          <Text size="xs" c="dimmed">Conclusion: {resource.conclusion}</Text>
        )}

        {resource.performer?.length > 0 && (
          <Text size="xs" c="dimmed">
            Performer: {resource.performer.map((p: any) => getDisplayForRef?.(p.reference) || p.reference).join(", ")}
          </Text>
        )}

        {resource.resultsInterpreter?.length > 0 && (
          <Text size="xs" c="dimmed">
            Interpreter: {resource.resultsInterpreter.map((r: any) => getDisplayForRef?.(r.reference) || r.reference).join(", ")}
          </Text>
        )}

        {resource.result?.length > 0 && (
          <div>
            <Text size="xs" fw={600}>Results</Text>
            <List size="xs" spacing={2} withPadding>
              {resource.result.map((r: any, idx: number) => (
                <List.Item key={`dr-result-${idx}`}>
                  {getDisplayForRef?.(r.reference) || r.reference}
                </List.Item>
              ))}
            </List>
          </div>
        )}

        {resource.media?.length > 0 && (
          <div>
            <Text size="xs" fw={600}>Media</Text>
            <List size="xs" spacing={2} withPadding>
              {resource.media.map((m: any, idx: number) => (
                <List.Item key={`dr-media-${idx}`}>
                  {(m.comment ? `${m.comment} - ` : "")}
                  {getDisplayForRef?.(m.link?.reference) || m.link?.reference || ""}
                </List.Item>
              ))}
            </List>
          </div>
        )}

        {resource.presentedForm?.length > 0 && (
          <div>
            <Text size="xs" fw={600}>Presented Form</Text>
            <List size="xs" spacing={6} withPadding>
              {resource.presentedForm.map((pf: any, idx: number) => {
                const contentType: string = pf.contentType || "application/octet-stream";
                const isText = contentType.startsWith("text/") || contentType.includes("json");
                const hasUrl = Boolean(pf.url);
                const hasData = Boolean(pf.data);

                let textPreview: string | null = null;
                if (!hasUrl && hasData && isText) {
                  try {
                    // Decode base64 inline text safely; fallback on error
                    textPreview = typeof atob === "function" ? atob(pf.data) : pf.data;
                  } catch {
                    textPreview = null;
                  }
                }

                // Build data URL for non-text inline data to offer a download/open link
                const dataUrl = (!hasUrl && hasData && !isText)
                  ? `data:${contentType};base64,${pf.data}`
                  : null;

                return (
                  <List.Item key={`dr-presented-${idx}`}>
                    {pf.title && <Text size="xs" fw={500}>{pf.title}</Text>}
                    {hasUrl && (
                      <Anchor href={pf.url} target="_blank" rel="noopener noreferrer">
                        {contentType}
                      </Anchor>
                    )}
                    {!hasUrl && textPreview && (
                      <Text size="xs" c="dimmed" style={{ whiteSpace: 'pre-wrap' }}>{textPreview}</Text>
                    )}
                    {!hasUrl && !textPreview && dataUrl && (
                      <Anchor href={dataUrl} download>
                        Download ({contentType})
                      </Anchor>
                    )}
                    {!hasUrl && !hasData && (
                      <Text size="xs" c="dimmed">No data provided</Text>
                    )}
                  </List.Item>
                );
              })}
            </List>
          </div>
        )}
      </Stack>
    </Card>
  );
}


