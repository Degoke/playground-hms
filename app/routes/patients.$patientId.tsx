import type { Route } from "./+types/patients.$patientId";
import { useLoaderData, Link } from "react-router";
import { Title, Text, Card, Paper, Badge, Accordion, Table, Grid, Stack, Button, Group, Divider } from "@mantine/core";
import { getResourceById, getPatientEncounters, getResources, getByUrl } from "~/services/fhir.service";
import { requireAuth } from "~/lib/auth";
import { ResourceCard } from "~/components/fhir-resources/ResourceCard";
import { IconPlus } from "@tabler/icons-react";

export async function loader({ request, params }: Route.LoaderArgs) {
  // Protect detail route for consistency
  requireAuth(request);
  const patientId = params.patientId as string;
  const [patient, encountersBundle, summaryBundle] = await Promise.all([
    getResourceById("Patient", patientId),
    // Include related resources in one round trip where possible
    getResources("Encounter", {
      patient: patientId,
      _sort: "-date",
      _count: 20,
      _include: [
        "*"
      ],
      _revinclude: [
        "*"
      ],
    }),
    // Get patient summary instead of separate vitals
    getByUrl(`Patient/${patientId}/$summary`),
  ]);

  if (!patient) {
    throw new Response("Not Found", { status: 404 });
  }

  const encounters = encountersBundle.items;
  const summary = summaryBundle.items;

  // Build included map from both bundles
  const refMap: Record<string, any> = {
    ...encountersBundle.included,
    ...summaryBundle.included,
  };
  
  return { patient, encounters, summary, refMap };
}

export default function PatientDetailPage() {
  const { patient, encounters, summary, refMap } = useLoaderData<typeof loader>();
  const name = `${patient.name?.[0]?.given?.join(" ") ?? ""} ${patient.name?.[0]?.family ?? ""}`.trim() || patient.id;

  const normalizeRef = (ref?: string): string | null => {
    if (!ref) return null;
    if (ref.startsWith("#")) return null; // contained resource, not fetched here
    // Absolute URL or relative
    try {
      const parts = ref.includes("://") ? new URL(ref).pathname.split("/") : ref.split("/");
      const filtered = parts.filter(Boolean);
      const type = filtered[filtered.length - 2];
      const id = filtered[filtered.length - 1];
      if (!type || !id) return null;
      return `${type}/${id}`;
    } catch {
      const parts = ref.split("/").filter(Boolean);
      const type = parts[parts.length - 2];
      const id = parts[parts.length - 1];
      return type && id ? `${type}/${id}` : null;
    }
  };

  const getDisplayForRef = (ref?: string): string => {
    if (!ref) return "";
    const key = normalizeRef(ref) ?? ref;
    const res = refMap?.[key] || refMap?.[ref];
    if (!res) return ref;
    switch (res.resourceType) {
      case "Practitioner":
      case "RelatedPerson":
      case "Patient": {
        const hn = res.name?.[0];
        if (hn) return `${hn.given?.join(" ") ?? ""} ${hn.family ?? ""}`.trim() || ref;
        return res.name || ref;
      }
      case "Organization":
      case "Location":
        return res.name || ref;
      case "Appointment":
        return res.description || (res.start ? new Date(res.start).toLocaleString() : ref);
      case "Condition": {
        return res.code?.text || res.code?.coding?.[0]?.display || ref;
      }
      case "PractitionerRole": {
        const prRef = res.practitioner?.reference;
        const pr = prRef ? refMap?.[normalizeRef(prRef) ?? ""] : undefined;
        if (pr) return getDisplayForRef(prRef);
        const orgRef = res.organization?.reference;
        const org = orgRef ? refMap?.[normalizeRef(orgRef) ?? ""] : undefined;
        if (org) return getDisplayForRef(orgRef);
        return ref;
      }
      default:
        return ref;
    }
  };


  return (
    <>
      <Group justify="space-between" align="center" mb="md">
        <Title order={2}>{name}</Title>
        <Button 
          component={Link} 
          to={`/encounters/new?patientId=${patient.id}`}
          leftSection={<IconPlus size="1rem" />}
          variant="filled"
        >
          Create New Encounter
        </Button>
      </Group>
      <Grid mt="md" align="start">
        <Grid.Col span={12}>
          <Card shadow="sm" padding="lg" radius="md" withBorder>
          <Text fw={500}>Patient Details</Text>
          <Text>
            <strong>ID:</strong> {patient.id}
          </Text>
          <Text>
            <strong>Gender:</strong> {patient.gender}
          </Text>
          <Text>
            <strong>Birth Date:</strong> {patient.birthDate}
          </Text>
          <Title order={5} mt="md" mb="lg">Patient Summary</Title>
          {summary.length > 0 ? (
            <Stack gap="lg">
              {summary.map((resource: any) => {
                if (resource.resourceType === "Composition") {
                  return (
                    <Card key={resource.id} withBorder shadow="sm" p="lg">
                      <Stack gap="md">
                        <Group justify="space-between" align="flex-start">
                          <div>
                            <Title order={4} mb="xs">{resource.title}</Title>
                            <Text size="sm" c="dimmed">
                              Generated on {new Date(resource.date).toLocaleDateString('en-US', {
                                year: 'numeric',
                                month: 'long',
                                day: 'numeric'
                              })}
                            </Text>
                          </div>
                          <Badge color="blue" variant="light">
                            Summary Document
                          </Badge>
                        </Group>
                        
                        <Divider />
                        
                        {/* Display each section's generated text as accordion items */}
                        <Accordion chevronPosition="right" variant="separated">
                          {resource.section?.map((section: any, sectionIdx: number) => (
                            <Accordion.Item key={`section-${sectionIdx}`} value={`section-${sectionIdx}`}>
                              <Accordion.Control>
                                <Group justify="space-between" w="100%">
                                  <Group>
                                    <Title order={5} c="blue">{section.title}</Title>
                                    <Badge size="sm" color="blue" variant="outline">
                                      {section.entry?.length || 0} items
                                    </Badge>
                                  </Group>
                                  <Text size="sm" c="dimmed">
                                    Click to expand
                                  </Text>
                                </Group>
                              </Accordion.Control>
                              <Accordion.Panel>
                                <Stack gap="md">
                                  {section.text?.div ? (
                                    <div 
                                      style={{ 
                                        padding: '16px', 
                                        background: 'white', 
                                        borderRadius: '8px',
                                        border: '1px solid #e9ecef',
                                        boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
                                      }}
                                      dangerouslySetInnerHTML={{ 
                                        __html: section.text.div.replace(
                                          /<table/g, 
                                          '<table style="width: 100%; border-collapse: collapse; margin: 8px 0; font-size: 14px;"'
                                        ).replace(
                                          /<th/g, 
                                          '<th style="background-color: #f8f9fa; border: 1px solid #dee2e6; padding: 12px 8px; text-align: left; font-weight: 600; color: #495057;"'
                                        ).replace(
                                          /<td/g, 
                                          '<td style="border: 1px solid #dee2e6; padding: 10px 8px; vertical-align: top;"'
                                        ).replace(
                                          /<tr/g, 
                                          '<tr style="border-bottom: 1px solid #dee2e6;"'
                                        ).replace(
                                          /<tbody/g, 
                                          '<tbody style="background-color: white;"'
                                        ).replace(
                                          /<thead/g, 
                                          '<thead style="background-color: #f8f9fa;"'
                                        )
                                      }}
                                    />
                                  ) : (
                                    <Paper p="md" bg="gray.1" style={{ border: '2px dashed #dee2e6' }}>
                                      <Text size="sm" c="dimmed" ta="center" style={{ fontStyle: 'italic' }}>
                                        No summary text available for this section.
                                      </Text>
                                    </Paper>
                                  )}
                                </Stack>
                              </Accordion.Panel>
                            </Accordion.Item>
                          ))}
                        </Accordion>
                      </Stack>
                    </Card>
                  );
                }
                return null;
              })}
            </Stack>
          ) : (
            <Card withBorder p="xl" style={{ textAlign: 'center' }}>
              <Stack gap="sm" align="center">
                <Text size="lg" c="dimmed" style={{ fontStyle: 'italic' }}>
                  No patient summary available
                </Text>
                <Text size="sm" c="dimmed">
                  Patient summary will be generated after encounters and assessments are completed.
                </Text>
              </Stack>
            </Card>
          )}
          </Card>
        </Grid.Col>
        <Grid.Col span={12}>
          <Paper shadow="sm" p="lg" radius="md" withBorder>
          <Title order={4} mb="sm">Recent Encounters</Title>
          {encounters.length > 0 ? (
            <Accordion chevronPosition="right" variant="separated">
              {encounters.map((enc: any) => (
                <Accordion.Item key={enc.id} value={enc.id}>
                  <Accordion.Control>
                    <Group justify="space-between" w="100%">
                      <Group>
                        <Text fw={500}>{enc.type?.[0]?.text || "Encounter"}</Text>
                        <Badge 
                          color={
                            enc.status === 'finished' ? 'green' :
                            enc.status === 'in-progress' ? 'blue' :
                            enc.status === 'planned' ? 'yellow' : 'gray'
                          }
                          variant="light"
                        >
                          {enc.status}
                        </Badge>
                      </Group>
                      <Group gap="sm">
                        <Text size="sm" c="dimmed">
                          {enc.period?.start ? new Date(enc.period.start).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric'
                          }) : ""}
                        </Text>
                        {enc.period?.start && enc.period?.end && (
                          <Text size="xs" c="dimmed">
                            ({Math.round((new Date(enc.period.end).getTime() - new Date(enc.period.start).getTime()) / (1000 * 60))} min)
                          </Text>
                        )}
                      </Group>
                    </Group>
                  </Accordion.Control>
                  <Accordion.Panel>
                    <Stack gap="md">
                      {/* Encounter Details */}
                      <Paper withBorder p="md" bg="blue.0">
                        <Stack gap="sm">
                          <Group>
                            <Title order={6} c="blue">Encounter Details</Title>
                            <Badge size="sm" color="blue" variant="outline">Details</Badge>
                          </Group>
                          <ResourceCard resource={enc} getDisplayForRef={getDisplayForRef} />
                        </Stack>
                      </Paper>
                      
                      {/* Practitioners - only those referenced in this encounter */}
                      <Paper withBorder p="md" bg="purple.0">
                        <Stack gap="sm">
                          <Group>
                            <Title order={6} c="purple">Practitioners</Title>
                            <Badge size="sm" color="purple" variant="outline">
                              {enc.participant?.length || 0} practitioner(s)
                            </Badge>
                          </Group>
                        <Stack gap="sm">
                          {enc.participant?.map((participant: any, idx: number) => {
                            const practitionerRef = participant.individual?.reference;
                            const normalizedRef = normalizeRef(practitionerRef);
                            const practitioner = normalizedRef ? refMap[normalizedRef] : null;
                            
                            if (practitioner && practitioner.resourceType === "Practitioner") {
                              return (
                                <ResourceCard 
                                  key={`encounter-${enc.id}-practitioner-${idx}`}
                                  resource={practitioner} 
                                  getDisplayForRef={getDisplayForRef}
                                />
                              );
                            }
                            return null;
                          }) || <Text c="dimmed" size="sm">No practitioners found for this encounter.</Text>}
                        </Stack>
                        </Stack>
                      </Paper>

                      {/* Organizations - only those referenced in this encounter */}
                      <Paper withBorder p="md" bg="teal.0">
                        <Stack gap="sm">
                          <Group>
                            <Title order={6} c="teal">Organizations</Title>
                            <Badge size="sm" color="teal" variant="outline">
                              {enc.serviceProvider?.reference ? '1 organization' : '0 organizations'}
                            </Badge>
                          </Group>
                        <Stack gap="sm">
                          {enc.serviceProvider?.reference && (() => {
                            const normalizedRef = normalizeRef(enc.serviceProvider.reference);
                            const org = normalizedRef ? refMap[normalizedRef] : null;
                            if (org && org.resourceType === "Organization") {
                              return (
                                <ResourceCard 
                                  key={`encounter-${enc.id}-organization-${enc.serviceProvider.reference}`}
                                  resource={org} 
                                  getDisplayForRef={getDisplayForRef}
                                />
                              );
                            }
                            return null;
                          })() || <Text c="dimmed" size="sm">No organization found for this encounter.</Text>}
                        </Stack>
                        </Stack>
                      </Paper>

                      {/* Conditions/Diagnoses - only those referenced in this encounter */}
                      <Paper withBorder p="md" bg="orange.0">
                        <Stack gap="sm">
                          <Group>
                            <Title order={6} c="orange">Diagnoses & Conditions</Title>
                            <Badge size="sm" color="orange" variant="outline">
                              {enc.diagnosis?.length || 0} diagnosis(es)
                            </Badge>
                          </Group>
                        <Stack gap="sm">
                          {enc.diagnosis?.map((diagnosis: any, idx: number) => {
                            const conditionRef = diagnosis.condition?.reference;
                            const normalizedRef = normalizeRef(conditionRef);
                            const condition = normalizedRef ? refMap[normalizedRef] : null;
                            if (condition && condition.resourceType === "Condition") {
                              return (
                                <ResourceCard 
                                  key={`encounter-${enc.id}-condition-${idx}`}
                                  resource={condition} 
                                  getDisplayForRef={getDisplayForRef}
                                />
                              );
                            }
                            return null;
                          }) || <Text c="dimmed" size="sm">No diagnoses found for this encounter.</Text>}
                        </Stack>
                        </Stack>
                      </Paper>

                      {/* Observations - only those with encounter reference */}
                      <Paper withBorder p="md" bg="green.0">
                        <Stack gap="sm">
                          <Group>
                            <Title order={6} c="green">Observations</Title>
                            <Badge size="sm" color="green" variant="outline">
                              {Object.entries(refMap).filter(([key, resource]) => 
                                resource && resource.resourceType === "Observation" && 
                                resource.encounter?.reference === `Encounter/${enc.id}`
                              ).length} observation(s)
                            </Badge>
                          </Group>
                        <Stack gap="sm">
                          {Object.entries(refMap).map(([key, resource]) => {
                            if (resource && resource.resourceType === "Observation" && 
                                resource.encounter?.reference === `Encounter/${enc.id}`) {
                              return (
                                <ResourceCard 
                                  key={`encounter-${enc.id}-observation-${key}`}
                                  resource={resource} 
                                  getDisplayForRef={getDisplayForRef}
                                />
                              );
                            }
                            return null;
                          })}
                        </Stack>
                        </Stack>
                      </Paper>

                      {/* Procedures - only those with encounter reference */}
                      <Paper withBorder p="md" bg="red.0">
                        <Stack gap="sm">
                          <Group>
                            <Title order={6} c="red">Procedures</Title>
                            <Badge size="sm" color="red" variant="outline">
                              {Object.entries(refMap).filter(([key, resource]) =>
                                resource && resource.resourceType === "Procedure" &&
                                resource.encounter?.reference === `Encounter/${enc.id}`
                              ).length} procedure(s)
                            </Badge>
                          </Group>
                          <Stack gap="sm">
                            {Object.entries(refMap).map(([key, resource]) => {
                              if (resource && resource.resourceType === "Procedure" &&
                                  resource.encounter?.reference === `Encounter/${enc.id}`) {
                                return (
                                  <ResourceCard
                                    key={`encounter-${enc.id}-procedure-${key}`}
                                    resource={resource}
                                    getDisplayForRef={getDisplayForRef}
                                  />
                                );
                              }
                              return null;
                            })}
                          </Stack>
                        </Stack>
                      </Paper>

                      {/* Locations - those referenced in this encounter */}
                      <Paper withBorder p="md" bg="yellow.0">
                        <Stack gap="sm">
                          <Group>
                            <Title order={6} c="yellow">Locations</Title>
                            <Badge size="sm" color="yellow" variant="outline">
                              {enc.location?.length || 0} location(s)
                            </Badge>
                          </Group>
                          <Stack gap="sm">
                            {enc.location?.map((loc: any, idx: number) => {
                              const locRef = loc.location?.reference;
                              const normalizedRef = normalizeRef(locRef);
                              const locationRes = normalizedRef ? refMap[normalizedRef] : null;
                              if (locationRes && locationRes.resourceType === "Location") {
                                return (
                                  <ResourceCard
                                    key={`encounter-${enc.id}-location-${idx}`}
                                    resource={locationRes}
                                    getDisplayForRef={getDisplayForRef}
                                  />
                                );
                              }
                              return null;
                            }) || <Text c="dimmed" size="sm">No locations found for this encounter.</Text>}
                          </Stack>
                        </Stack>
                      </Paper>

                      {/* Diagnostic Reports - only those with encounter reference */}
                      <Paper withBorder p="md" bg="indigo.0">
                        <Stack gap="sm">
                          <Group>
                            <Title order={6} c="indigo">Diagnostic Reports</Title>
                            <Badge size="sm" color="indigo" variant="outline">
                              {Object.entries(refMap).filter(([key, resource]) =>
                                resource && resource.resourceType === "DiagnosticReport" &&
                                resource.encounter?.reference === `Encounter/${enc.id}`
                              ).length} report(s)
                            </Badge>
                          </Group>
                          <Stack gap="sm">
                            {Object.entries(refMap).map(([key, resource]) => {
                              if (resource && resource.resourceType === "DiagnosticReport" &&
                                  resource.encounter?.reference === `Encounter/${enc.id}`) {
                                return (
                                  <ResourceCard
                                    key={`encounter-${enc.id}-diagnosticreport-${key}`}
                                    resource={resource}
                                    getDisplayForRef={getDisplayForRef}
                                  />
                                );
                              }
                              return null;
                            })}
                          </Stack>
                        </Stack>
                      </Paper>

                    </Stack>
                  </Accordion.Panel>
                </Accordion.Item>
              ))}
            </Accordion>
          ) : (
            <Text>No encounters found.</Text>
          )}
          </Paper>
        </Grid.Col>
      </Grid>

    </>
  );
}


