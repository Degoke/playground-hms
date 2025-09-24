import type { Route } from "./+types/encounters.new";
import { useActionData, Form, redirect, useLoaderData, useNavigation } from "react-router";
import { TextInput, Button, Title, Paper, Select, Text, Grid, Stack, Textarea, Group } from "@mantine/core";
import { DateTimePicker } from "@mantine/dates";
import { useForm } from "@mantine/form";
import { createResource, getResources } from "~/services/fhir.service";
import { requireAuth } from "~/lib/auth";
import { useState, useEffect } from "react";
import { IconPlus } from "@tabler/icons-react";

export async function loader({ request }: Route.LoaderArgs) {
  requireAuth(request);
  const url = new URL(request.url);
  const patientId = url.searchParams.get("patientId");
  
  // Fetch practitioners, organizations, conditions, and all coded terminologies
  const [practitionersData, organizationsData, conditionsData, observationCodesData] = await Promise.all([
    getResources("Practitioner", { _count: 50 }),
    getResources("Organization", { _count: 50 }),
    getResources("Condition", { _count: 100 }),
    getResources("CodeSystem", { url: "http://loinc.org", _count: 100 })
  ]);
  
  // Fetch all the coded terminologies for encounter fields
  const [
    vitalSignsData,
    encounterStatusData,
    encounterClassData,
    encounterTypeData,
    encounterPriorityData
  ] = await Promise.all([
    getResources("ValueSet", { 
      url: "http://hl7.org/fhir/ValueSet/observation-vitalsignresult", 
      _count: 50 
    }).catch(() => ({ items: [] })),
    getResources("ValueSet", { 
      url: "http://hl7.org/fhir/ValueSet/encounter-status", 
      _count: 20 
    }).catch(() => ({ items: [] })),
    getResources("ValueSet", { 
      url: "http://terminology.hl7.org/ValueSet/v3-ActEncounterCode", 
      _count: 20 
    }).catch(() => ({ items: [] })),
    getResources("ValueSet", { 
      url: "http://terminology.hl7.org/ValueSet/v3-ActEncounterCode", 
      _count: 20 
    }).catch(() => ({ items: [] })),
    getResources("ValueSet", { 
      url: "http://terminology.hl7.org/ValueSet/v3-ActPriority", 
      _count: 20 
    }).catch(() => ({ items: [] }))
  ]);
  
  return { 
    patientId,
    practitioners: practitionersData.items,
    organizations: organizationsData.items,
    conditions: conditionsData.items,
    observationCodes: observationCodesData.items,
    vitalSigns: vitalSignsData.items,
    encounterStatus: encounterStatusData.items,
    encounterClass: encounterClassData.items,
    encounterType: encounterTypeData.items,
    encounterPriority: encounterPriorityData.items
  };
}

export async function action({ request }: Route.ActionArgs) {
  requireAuth(request);
  const formData = await request.formData();
  
  // Fetch terminology data to get proper display values
  const [
    encounterStatusData,
    encounterClassData,
    encounterTypeData,
    encounterPriorityData
  ] = await Promise.all([
    getResources("ValueSet", { 
      url: "http://hl7.org/fhir/ValueSet/encounter-status", 
      _count: 20 
    }).catch(() => ({ items: [] })),
    getResources("ValueSet", { 
      url: "http://terminology.hl7.org/ValueSet/v3-ActEncounterCode", 
      _count: 20 
    }).catch(() => ({ items: [] })),
    getResources("ValueSet", { 
      url: "http://terminology.hl7.org/ValueSet/v3-ActEncounterCode", 
      _count: 20 
    }).catch(() => ({ items: [] })),
    getResources("ValueSet", { 
      url: "http://terminology.hl7.org/ValueSet/v3-ActPriority", 
      _count: 20 
    }).catch(() => ({ items: [] }))
  ]);

  // Helper function to find display value for a code
  const findDisplayValue = (code: string, valueSet: any[], fallback: string) => {
    for (const vs of valueSet) {
      if (vs.compose?.include) {
        for (const include of vs.compose.include) {
          if (include.concept) {
            for (const concept of include.concept) {
              if (concept.code === code) {
                return concept.display || code;
              }
            }
          }
        }
      }
    }
    return fallback;
  };
  
  const patientId = formData.get("patientId");
  const status = formData.get("status");
  const encounterClass = formData.get("encounterClass");
  const type = formData.get("type");
  const priority = formData.get("priority");
  const startDate = formData.get("startDate");
  const endDate = formData.get("endDate");
  const practitionerId = formData.get("practitionerId");
  const organizationId = formData.get("organizationId");
  const reason = formData.get("reason");
  const description = formData.get("description");
  
  // Get diagnosis, observation, and condition data
  const diagnosisIds = formData.getAll("diagnosisIds");
  const observationTexts = formData.getAll("observationTexts");
  const observationCodes = formData.getAll("observationCodes");
  const observationValues = formData.getAll("observationValues");
  const observationUnits = formData.getAll("observationUnits");
  const conditionIds = formData.getAll("conditionIds");

  if (!patientId || !status) {
    return { error: "Patient ID and Status are required." };
  }

  // Create observations first
  const createdObservations = [];
  for (let i = 0; i < observationTexts.length; i++) {
    const text = observationTexts[i];
    const code = observationCodes[i];
    const value = observationValues[i];
    const unit = observationUnits[i];
    
    if (text && value) {
      const observation: any = {
        resourceType: "Observation",
        status: "final",
        code: {
          text: text
        },
        subject: {
          reference: `Patient/${patientId}`
        },
        valueQuantity: {
          value: parseFloat(value as string),
          unit: unit || ""
        }
      };

      // Add LOINC code if available
      if (code) {
        observation.code.coding = [{
          system: "http://loinc.org",
          code: code,
          display: text
        }];
      }
      
      const createdObs = await createResource("Observation", observation);
      if (createdObs) {
        createdObservations.push(createdObs);
      }
    }
  }

  // Create conditions if specified
  const createdConditions = [];
  for (const conditionId of conditionIds) {
    if (conditionId) {
      // Reference existing condition
      createdConditions.push({ id: conditionId });
    }
  }

  // Get dynamic display values from terminology
  const statusDisplay = findDisplayValue(status as string, encounterStatusData.items, status as string);
  const classDisplay = findDisplayValue(encounterClass as string, encounterClassData.items, "ambulatory");
  const typeDisplay = findDisplayValue(type as string, encounterTypeData.items, type as string);
  const priorityDisplay = findDisplayValue(priority as string, encounterPriorityData.items, priority as string);

  const newEncounter: any = {
    resourceType: "Encounter",
    status,
    class: {
      system: "http://terminology.hl7.org/CodeSystem/v3-ActCode",
      code: encounterClass || "AMB",
      display: classDisplay,
    },
    subject: {
      reference: `Patient/${patientId}`,
    },
  };

  // Add type if provided
  if (type) {
    newEncounter.type = [{
      coding: [{
        system: "http://terminology.hl7.org/CodeSystem/encounter-type",
        code: type,
        display: typeDisplay
      }]
    }];
  }

  // Add priority if provided
  if (priority) {
    newEncounter.priority = {
      coding: [{
        system: "http://terminology.hl7.org/CodeSystem/v3-ActPriority",
        code: priority,
        display: priorityDisplay
      }]
    };
  }

  // Add period if dates provided
  if (startDate && typeof startDate === 'string') {
    newEncounter.period = {
      start: new Date(startDate).toISOString()
    };
    if (endDate && typeof endDate === 'string') {
      newEncounter.period.end = new Date(endDate).toISOString();
    }
  }

  // Add participants (practitioners)
  if (practitionerId) {
    newEncounter.participant = [{
      individual: {
        reference: `Practitioner/${practitionerId}`
      },
      type: [{
        coding: [{
          system: "http://terminology.hl7.org/CodeSystem/v3-ParticipationType",
          code: "ATND",
          display: "attending"
        }]
      }]
    }];
  }

  // Add service provider (organization)
  if (organizationId) {
    newEncounter.serviceProvider = {
      reference: `Organization/${organizationId}`
    };
  }

  // Add reason if provided
  if (reason) {
    newEncounter.reasonCode = [{
      text: reason
    }];
  }

  // Add description if provided
  if (description) {
    newEncounter.text = {
      status: "generated",
      div: `<div xmlns="http://www.w3.org/1999/xhtml">${description}</div>`
    };
  }

  // Add diagnoses if provided
  if (diagnosisIds.length > 0) {
    newEncounter.diagnosis = diagnosisIds.map((conditionId, index) => ({
      condition: {
        reference: `Condition/${conditionId}`
      },
      rank: index + 1
    }));
  }

  const result = await createResource("Encounter", newEncounter);

  // Update observations with encounter reference
  if (result && createdObservations.length > 0) {
    for (const observation of createdObservations) {
      const updatedObservation = {
        ...observation,
        encounter: {
          reference: `Encounter/${result.id}`
        }
      };
      await createResource("Observation", updatedObservation);
    }
  }

  if (result) {
    return redirect(`/patients/${patientId}`);
  } else {
    return { error: "Failed to create encounter." };
  }
}

export default function NewEncounterPage() {
  const actionData = useActionData<typeof action>();
  const navigation = useNavigation();
  const isSubmitting = navigation.state === "submitting";
  const { 
    patientId, 
    practitioners, 
    organizations, 
    conditions, 
    observationCodes, 
    vitalSigns,
    encounterStatus,
    encounterClass,
    encounterType,
    encounterPriority
  } = useLoaderData<typeof loader>();
  
  const [observations, setObservations] = useState([{ code: "", display: "", value: "", unit: "" }]);
  const [diagnoses, setDiagnoses] = useState<string[]>([]);
  const [selectedConditions, setSelectedConditions] = useState<string[]>([]);

  const form = useForm({
    initialValues: {
      patientId: patientId || "",
      status: "planned",
      encounterClass: "AMB",
      type: "AMB",
      priority: "R",
      startDate: new Date().toISOString().slice(0, 16), // Current date/time
      endDate: "",
      practitionerId: "",
      organizationId: "",
      reason: "",
      description: "",
    },
  });

  // Helper function to get practitioner display name
  const getPractitionerName = (practitioner: any) => {
    const name = practitioner.name?.[0];
    if (name?.text) return name.text;
    if (name?.given || name?.family) {
      return `${name.given?.join(" ") || ""} ${name.family || ""}`.trim();
    }
    return `Practitioner ${practitioner.id}`;
  };

  // Helper function to get organization name
  const getOrganizationName = (organization: any) => {
    return organization.name || `Organization ${organization.id}`;
  };

  // Helper function to get condition display name
  const getConditionName = (condition: any) => {
    return condition.code?.text || 
           condition.code?.coding?.[0]?.display || 
           `Condition ${condition.id}`;
  };

  // Helper function to process ValueSet data into dropdown options
  const processValueSet = (valueSet: any[], fallbackOptions: Array<{value: string, label: string}>) => {
    const optionsMap = new Map<string, string>();
    
    valueSet.forEach((vs: any) => {
      if (vs.compose?.include) {
        vs.compose.include.forEach((include: any) => {
          if (include.concept) {
            include.concept.forEach((concept: any) => {
              if (concept.code && concept.display) {
                optionsMap.set(concept.code, concept.display);
              }
            });
          }
        });
      }
    });
    
    const options = Array.from(optionsMap.entries()).map(([value, label]) => ({
      value,
      label
    }));
    
    return options.length > 0 ? options : fallbackOptions;
  };

  // Process coded values from server
  const statusOptions = processValueSet(encounterStatus, [
    { value: "planned", label: "Planned" },
    { value: "arrived", label: "Arrived" },
    { value: "triaged", label: "Triaged" },
    { value: "in-progress", label: "In Progress" },
    { value: "finished", label: "Finished" },
    { value: "cancelled", label: "Cancelled" }
  ]);

  const classOptions = processValueSet(encounterClass, [
    { value: "AMB", label: "Ambulatory" },
    { value: "EMER", label: "Emergency" },
    { value: "IMP", label: "Inpatient" },
    { value: "PRENC", label: "Pre-admission" },
    { value: "SS", label: "Short Stay" }
  ]);

  const typeOptions = processValueSet(encounterType, [
    { value: "AMB", label: "Ambulatory" },
    { value: "EMER", label: "Emergency" },
    { value: "IMP", label: "Inpatient" },
    { value: "ACUTE", label: "Acute" },
    { value: "NONAC", label: "Non-acute" }
  ]);

  const priorityOptions = processValueSet(encounterPriority, [
    { value: "ASAP", label: "ASAP" },
    { value: "EL", label: "Elective" },
    { value: "R", label: "Routine" },
    { value: "URG", label: "Urgent" }
  ]);

  // Process observation codes from server
  const getAvailableObservations = () => {
    const observationsMap = new Map<string, {code: string, display: string, unit: string}>();
    
    // Process CodeSystem entries
    observationCodes.forEach((codeSystem: any) => {
      if (codeSystem.concept) {
        codeSystem.concept.forEach((concept: any) => {
          if (concept.code && concept.display) {
            observationsMap.set(concept.code, {
              code: concept.code,
              display: concept.display,
              unit: concept.property?.find((p: any) => p.code === "units")?.valueString || ""
            });
          }
        });
      }
    });
    
    // Process ValueSet entries (vital signs)
    vitalSigns.forEach((valueSet: any) => {
      if (valueSet.compose?.include) {
        valueSet.compose.include.forEach((include: any) => {
          if (include.concept) {
            include.concept.forEach((concept: any) => {
              if (concept.code && concept.display) {
                // Only add if not already present (CodeSystem takes precedence)
                if (!observationsMap.has(concept.code)) {
                  observationsMap.set(concept.code, {
                    code: concept.code,
                    display: concept.display,
                    unit: "" // ValueSets typically don't include units
                  });
                }
              }
            });
          }
        });
      }
    });
    
    const observations = Array.from(observationsMap.values());
    
    // If no server data available, fallback to common observations
    if (observations.length === 0) {
      return [
        { code: "8480-6", display: "Systolic blood pressure", unit: "mmHg" },
        { code: "8462-4", display: "Diastolic blood pressure", unit: "mmHg" },
        { code: "8310-5", display: "Body temperature", unit: "°C" },
        { code: "8867-4", display: "Heart rate", unit: "/min" },
        { code: "9279-1", display: "Respiratory rate", unit: "/min" },
        { code: "8302-2", display: "Body height", unit: "cm" },
        { code: "29463-7", display: "Body weight", unit: "kg" },
        { code: "39156-5", display: "Body mass index (BMI)", unit: "kg/m²" },
        { code: "33747-0", display: "Oxygen saturation", unit: "%" }
      ];
    }
    
    return observations;
  };

  const availableObservations = getAvailableObservations();
  
  // Debug: Log what we got from the server
  console.log('Observation codes from server:', observationCodes.length);
  console.log('Vital signs from server:', vitalSigns.length);
  console.log('Encounter status options:', statusOptions.length);
  console.log('Encounter class options:', classOptions.length);
  console.log('Encounter type options:', typeOptions.length);
  console.log('Encounter priority options:', priorityOptions.length);
  console.log('Available observations:', availableObservations.length);

  // Helper functions for observations
  const addObservation = () => {
    setObservations([...observations, { code: "", display: "", value: "", unit: "" }]);
  };

  const removeObservation = (index: number) => {
    setObservations(observations.filter((_, i) => i !== index));
  };

  const updateObservation = (index: number, field: string, value: string) => {
    const updated = [...observations];
    updated[index] = { ...updated[index], [field]: value };
    setObservations(updated);
  };

  return (
    <Paper withBorder shadow="md" p={30} mt={30} radius="md">
      <Title order={2} mb="md">Create New Encounter</Title>
      <Form method="post">
        <Grid>
          {/* Basic Information */}
          <Grid.Col span={12}>
            <Title order={4} mb="sm" c="blue">Basic Information</Title>
          </Grid.Col>
          
          <Grid.Col span={6}>
            <TextInput
              label="Patient ID"
              placeholder="Enter the patient's resource ID"
              required
              readOnly={!!patientId}
              {...form.getInputProps("patientId")}
              name="patientId"
            />
          </Grid.Col>
          
          <Grid.Col span={6}>
            <Select
              label="Status"
              placeholder="Select encounter status"
              data={statusOptions}
              searchable
              required
              {...form.getInputProps("status")}
              name="status"
            />
          </Grid.Col>

          <Grid.Col span={6}>
            <Select
              label="Encounter Class"
              placeholder="Select encounter class"
              data={classOptions}
              searchable
              required
              {...form.getInputProps("encounterClass")}
              name="encounterClass"
            />
          </Grid.Col>

          <Grid.Col span={6}>
            <Select
              label="Type"
              placeholder="Select encounter type"
              data={typeOptions}
              searchable
              {...form.getInputProps("type")}
              name="type"
            />
          </Grid.Col>

          <Grid.Col span={6}>
            <Select
              label="Priority"
              placeholder="Select priority"
              data={priorityOptions}
              searchable
              {...form.getInputProps("priority")}
              name="priority"
            />
          </Grid.Col>

          {/* Date and Time */}
          <Grid.Col span={12}>
            <Title order={4} mb="sm" c="green" mt="md">Date and Time</Title>
          </Grid.Col>

          <Grid.Col span={6}>
            <DateTimePicker
              label="Start Date & Time"
              placeholder="Select start date and time"
              required
              {...form.getInputProps("startDate")}
              name="startDate"
            />
          </Grid.Col>

          <Grid.Col span={6}>
            <DateTimePicker
              label="End Date & Time"
              placeholder="Select end date and time (optional)"
              {...form.getInputProps("endDate")}
              name="endDate"
            />
          </Grid.Col>

          {/* Participants */}
          <Grid.Col span={12}>
            <Title order={4} mb="sm" c="purple" mt="md">Participants</Title>
          </Grid.Col>

          <Grid.Col span={6}>
            <Select
              label="Attending Practitioner"
              placeholder="Select practitioner"
              data={practitioners.map((p: any) => ({
                value: p.id,
                label: getPractitionerName(p)
              }))}
              searchable
              limit={50}
              clearable
              {...form.getInputProps("practitionerId")}
              name="practitionerId"
            />
          </Grid.Col>

          <Grid.Col span={6}>
            <Select
              label="Service Provider Organization"
              placeholder="Select organization"
              data={organizations.map((o: any) => ({
                value: o.id,
                label: getOrganizationName(o)
              }))}
              searchable
              limit={50}
              clearable
              {...form.getInputProps("organizationId")}
              name="organizationId"
            />
          </Grid.Col>

          {/* Additional Information */}
          <Grid.Col span={12}>
            <Title order={4} mb="sm" c="orange" mt="md">Additional Information</Title>
          </Grid.Col>

          <Grid.Col span={12}>
            <TextInput
              label="Reason for Encounter"
              placeholder="Enter the reason for this encounter"
              {...form.getInputProps("reason")}
              name="reason"
            />
          </Grid.Col>

          <Grid.Col span={12}>
            <Textarea
              label="Description"
              placeholder="Enter additional details about the encounter"
              rows={4}
              {...form.getInputProps("description")}
              name="description"
            />
          </Grid.Col>

          {/* Diagnoses */}
          <Grid.Col span={12}>
            <Title order={4} mb="sm" c="red" mt="md">Diagnoses</Title>
          </Grid.Col>

          <Grid.Col span={12}>
            <Select
              label="Select Diagnoses (Conditions)"
              placeholder="Select existing conditions as diagnoses"
              data={conditions.map((c: any) => ({
                value: c.id,
                label: getConditionName(c)
              }))}
              searchable
              clearable
              multiple
              value={diagnoses as any}
              onChange={(value) => setDiagnoses(Array.isArray(value) ? value : [])}
            />
            {diagnoses.map((diagnosisId, index) => (
              <input key={index} type="hidden" name="diagnosisIds" value={diagnosisId} />
            ))}
          </Grid.Col>

          {/* Observations */}
          <Grid.Col span={12}>
            <Title order={4} mb="sm" c="green" mt="md">Observations</Title>
          </Grid.Col>

          {observations.map((obs, index) => (
            <Grid.Col span={12} key={index}>
              <Paper withBorder p="md" radius="md">
                <Group justify="space-between" mb="sm">
                  <Text fw={500}>Observation {index + 1}</Text>
                  {observations.length > 1 && (
                    <Button
                      size="xs"
                      color="red"
                      variant="outline"
                      onClick={() => removeObservation(index)}
                    >
                      Remove
                    </Button>
                  )}
                </Group>
                <Grid>
                  <Grid.Col span={6}>
                    <Select
                      label="Observation Type"
                      placeholder="Select observation type"
                      data={availableObservations.map(obs => ({
                        value: obs.code,
                        label: `${obs.display} (${obs.code})`
                      }))}
                      searchable
                      limit={50}
                      value={obs.code}
                      onChange={(value) => {
                        const selectedObs = availableObservations.find(o => o.code === value);
                        if (selectedObs) {
                          updateObservation(index, "code", selectedObs.code);
                          updateObservation(index, "display", selectedObs.display);
                          updateObservation(index, "unit", selectedObs.unit);
                        }
                      }}
                    />
                  </Grid.Col>
                  <Grid.Col span={3}>
                    <TextInput
                      label="Value"
                      placeholder="e.g., 120"
                      value={obs.value}
                      onChange={(e) => updateObservation(index, "value", e.target.value)}
                    />
                  </Grid.Col>
                  <Grid.Col span={3}>
                    <TextInput
                      label="Unit"
                      placeholder="e.g., mmHg, °C"
                      value={obs.unit}
                      onChange={(e) => updateObservation(index, "unit", e.target.value)}
                    />
                  </Grid.Col>
                </Grid>
                <input type="hidden" name="observationTexts" value={obs.display} />
                <input type="hidden" name="observationCodes" value={obs.code} />
                <input type="hidden" name="observationValues" value={obs.value} />
                <input type="hidden" name="observationUnits" value={obs.unit} />
              </Paper>
            </Grid.Col>
          ))}

          <Grid.Col span={12}>
            <Button
              variant="outline"
              onClick={addObservation}
              leftSection={<IconPlus size="1rem" />}
            >
              Add Observation
            </Button>
          </Grid.Col>

          {/* Related Conditions */}
          <Grid.Col span={12}>
            <Title order={4} mb="sm" c="orange" mt="md">Related Conditions</Title>
          </Grid.Col>

          <Grid.Col span={12}>
            <Select
              label="Select Related Conditions"
              placeholder="Select conditions related to this encounter"
              data={conditions.map((c: any) => ({
                value: c.id,
                label: getConditionName(c)
              }))}
              searchable
              clearable
              multiple
              value={selectedConditions as any}
              onChange={(value) => setSelectedConditions(Array.isArray(value) ? value : [])}
            />
            {selectedConditions.map((conditionId, index) => (
              <input key={index} type="hidden" name="conditionIds" value={conditionId} />
            ))}
          </Grid.Col>
        </Grid>

        {actionData?.error && (
          <Text c="red" size="sm" mt="md">
            {actionData.error}
          </Text>
        )}

        <Group justify="flex-end" mt="xl">
          <Button type="submit" size="md" loading={isSubmitting} disabled={isSubmitting}>
            {isSubmitting ? "Creating Encounter..." : "Create Encounter"}
          </Button>
        </Group>
      </Form>
    </Paper>
  );
}


