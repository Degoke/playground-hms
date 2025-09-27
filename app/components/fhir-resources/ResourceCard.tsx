import { AllergyIntoleranceCard } from "./AllergyIntoleranceCard";
import { MedicationStatementCard } from "./MedicationStatementCard";
import { ConditionCard } from "./ConditionCard";
import { ObservationCard } from "./ObservationCard";
import { PractitionerCard } from "./PractitionerCard";
import { OrganizationCard } from "./OrganizationCard";
import { EncounterCard } from "./EncounterCard";
import { ProcedureCard } from "./ProcedureCard";
import { LocationCard } from "./LocationCard";
import { DiagnosticReportCard } from "./DiagnosticReportCard";
import { Card, Text } from "@mantine/core";

interface ResourceCardProps {
  resource: any;
  getDisplayForRef?: (ref?: string) => string;
}

export function ResourceCard({ resource, getDisplayForRef }: ResourceCardProps) {
  if (!resource || !resource.resourceType) {
    return null;
  }

  switch (resource.resourceType) {
    case "AllergyIntolerance":
      return <AllergyIntoleranceCard resource={resource} />;
    
    case "MedicationStatement":
      return <MedicationStatementCard resource={resource} />;
    
    case "Condition":
      return <ConditionCard resource={resource} />;
    
    case "Observation":
      return <ObservationCard resource={resource} />;
    
    case "Procedure":
      return <ProcedureCard resource={resource} />;

    case "Location":
      return <LocationCard resource={resource} />;

    case "DiagnosticReport":
      return (
        <DiagnosticReportCard
          resource={resource}
          {...({ getDisplayForRef: getDisplayForRef || (() => "") } as any)}
        />
      );

    case "Practitioner":
      return <PractitionerCard resource={resource} />;
    
    case "Organization":
      return <OrganizationCard resource={resource} />;
    
    case "Encounter":
      return <EncounterCard resource={resource} getDisplayForRef={getDisplayForRef || (() => "")} />;
    
    default:
      return (
        <Card withBorder shadow="sm" padding="md" radius="md">
          <Text fw={600} size="sm">{resource.resourceType}</Text>
          <Text size="xs" c="dimmed">ID: {resource.id}</Text>
          <Text size="xs" c="dimmed">No specific display available for this resource type</Text>
        </Card>
      );
  }
}
